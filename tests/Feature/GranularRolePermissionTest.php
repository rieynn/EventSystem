<?php

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(RolePermissionSeeder::class);

    $this->superAdmin = User::factory()->create(['role' => 'super-admin', 'status' => 'active']);
    $this->superAdmin->assignRole('super-admin');

    $this->admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $this->admin->assignRole('admin');

    $this->participant = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $this->participant->assignRole('participant');

    $this->otherParticipant = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $this->otherParticipant->assignRole('participant');

    $this->publishedEvent = Event::factory()->create([
        'title' => 'Global AI Summit 2026',
        'status' => 'published',
        'capacity' => 100,
        'created_by' => $this->admin->id,
    ]);

    $this->draftEvent = Event::factory()->create([
        'title' => 'Secret Internal Workshop',
        'status' => 'draft',
        'capacity' => 20,
        'created_by' => $this->admin->id,
    ]);
});

// --- Category 1: User Management Permissions ---

test('super admin can create, view, edit, and delete regular users', function () {
    $this->actingAs($this->superAdmin)
        ->get('/admin/users')
        ->assertOk();

    $this->actingAs($this->superAdmin)
        ->post('/admin/users', [
            'name' => 'Charlie Regular',
            'email' => 'charlie@example.com',
            'password' => 'ValidPass1!',
            'password_confirmation' => 'ValidPass1!',
            'role' => 'participant',
            'status' => 'active',
        ])
        ->assertSessionHasNoErrors();

    $createdUser = User::where('email', 'charlie@example.com')->firstOrFail();

    $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$createdUser->id}", [
            'name' => 'Charlie Renamed',
            'email' => 'charlie@example.com',
            'role' => 'participant',
            'status' => 'active',
        ])
        ->assertSessionHasNoErrors();

    expect($createdUser->fresh()->name)->toBe('Charlie Renamed');

    $this->actingAs($this->superAdmin)
        ->delete("/admin/users/{$createdUser->id}")
        ->assertSessionHasNoErrors();

    $this->assertSoftDeleted('users', ['id' => $createdUser->id]);
});

test('admin with operational permissions can view users and approve pending participants but cannot create or delete users', function () {
    // Admin can view users
    $this->actingAs($this->admin)
        ->get('/admin/users')
        ->assertOk();

    // Admin cannot create user (lacks 'create users')
    $this->actingAs($this->admin)
        ->post('/admin/users', [
            'name' => 'Unauthorized User',
            'email' => 'unauth@example.com',
            'password' => 'ValidPass1!',
            'password_confirmation' => 'ValidPass1!',
            'role' => 'participant',
            'status' => 'active',
        ])
        ->assertForbidden();

    // Admin cannot delete regular user (lacks 'delete users')
    $this->actingAs($this->admin)
        ->delete("/admin/users/{$this->participant->id}")
        ->assertForbidden();

    // Admin can approve pending participant
    $pending = User::factory()->create(['role' => 'participant', 'status' => 'pending']);
    $pending->assignRole('participant');

    $this->actingAs($this->admin)
        ->post(route('admin.users.approve', $pending))
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($pending->fresh()->status)->toBe('active');

    // Admin can suspend active participant
    $this->actingAs($this->admin)
        ->post(route('admin.users.status', $pending), ['status' => 'suspended'])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($pending->fresh()->status)->toBe('suspended');
});

test('participant cannot access any administrative user management', function () {
    $this->actingAs($this->participant)
        ->get('/admin/users')
        ->assertRedirect('/participant/dashboard');

    $this->actingAs($this->participant)
        ->post('/admin/users', [
            'name' => 'Hacker',
            'email' => 'hacker@example.com',
            'password' => 'ValidPass1!',
            'password_confirmation' => 'ValidPass1!',
            'role' => 'super-admin',
            'status' => 'active',
        ])
        ->assertRedirect('/participant/dashboard');
});

// --- Category 2: Role and Permission Management & Protection ---

test('super admin can access role permissions interface with categorized groups', function () {
    $this->actingAs($this->superAdmin)
        ->get('/admin/roles/permissions')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/roles/permissions')
            ->has('roles')
            ->has('permissions')
            ->has('permissionGroups')
            ->where('permissionGroups.User Management', [
                'view users',
                'create users',
                'edit users',
                'delete users',
                'approve users',
                'suspend users',
                'manage users',
            ])
        );
});

test('admin and participants are forbidden from role management', function () {
    $this->actingAs($this->admin)
        ->get('/admin/roles')
        ->assertForbidden();

    $this->actingAs($this->admin)
        ->get('/admin/roles/permissions')
        ->assertForbidden();

    $this->actingAs($this->participant)
        ->get('/admin/roles')
        ->assertRedirect('/participant/dashboard');
});

test('super admin privileges cannot be revoked via normal permission assignment', function () {
    // Attempt to strip all permissions from super-admin role
    $this->actingAs($this->superAdmin)
        ->put('/admin/roles/super-admin/permissions', [
            'permissions' => [],
        ])
        ->assertSessionHas('info');

    $superAdminRole = Role::findByName('super-admin');
    $allPermCount = Permission::count();

    expect($superAdminRole->permissions()->count())->toBe($allPermCount);
});

test('custom roles can receive granular permission updates', function () {
    $customRole = Role::create(['name' => 'event-coordinator', 'guard_name' => 'web']);

    $this->actingAs($this->superAdmin)
        ->put('/admin/roles/event-coordinator/permissions', [
            'permissions' => ['view events', 'view attendance', 'mark attendance'],
        ])
        ->assertSessionHas('success');

    expect($customRole->fresh()->hasPermissionTo('view events'))->toBeTrue()
        ->and($customRole->fresh()->hasPermissionTo('mark attendance'))->toBeTrue()
        ->and($customRole->fresh()->hasPermissionTo('manage roles'))->toBeFalse();
});

// --- Category 3: Event Management Permissions ---

test('admin can manage events according to assigned permissions', function () {
    $this->actingAs($this->admin)
        ->get('/admin/events')
        ->assertOk();

    $this->actingAs($this->admin)
        ->post('/admin/events', [
            'title' => 'New Tech Meetup',
            'description' => 'A gathering for tech enthusiasts.',
            'category' => 'Technology',
            'location' => 'Room 402',
            'event_date' => now()->addDays(5)->toDateTimeString(),
            'capacity' => 50,
            'status' => 'published',
        ])
        ->assertSessionHasNoErrors();

    $this->assertDatabaseHas('events', ['title' => 'New Tech Meetup']);
});

test('admin can view categories if permitted', function () {
    $this->actingAs($this->admin)
        ->getJson('/admin/categories')
        ->assertOk();
});

test('participant can view published events but cannot modify events', function () {
    $this->actingAs($this->participant)
        ->get('/participant/events')
        ->assertOk();

    $this->actingAs($this->participant)
        ->get("/participant/events/{$this->publishedEvent->id}")
        ->assertOk();

    // Draft event should return 403 for participant
    $this->actingAs($this->participant)
        ->get("/participant/events/{$this->draftEvent->id}")
        ->assertForbidden();

    // Participant cannot post new events
    $this->actingAs($this->participant)
        ->post('/admin/events', [
            'title' => 'Participant Event',
            'description' => 'Unauthorized event',
            'category' => 'General',
            'location' => 'Main Hall',
            'event_date' => now()->addDays(2)->toDateTimeString(),
            'capacity' => 10,
            'status' => 'draft',
        ])
        ->assertRedirect('/participant/dashboard');
});

// --- Category 4: Registration & Ownership Validation ---

test('participant can register for published event and view own registrations', function () {
    $this->actingAs($this->participant)
        ->post("/participant/events/{$this->publishedEvent->id}/register")
        ->assertRedirect()
        ->assertSessionHas('success');

    $registration = EventRegistration::where('event_id', $this->publishedEvent->id)
        ->where('user_id', $this->participant->id)
        ->firstOrFail();

    expect($registration->status)->toBe('registered');

    // Participant can access my-events
    $this->actingAs($this->participant)
        ->get('/participant/my-events')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('participant/my-events/index')
            ->has('registrations.data', 1)
        );

    // Participant can access my-events with tickets tab
    $this->actingAs($this->participant)
        ->get('/participant/my-events?tab=tickets')
        ->assertOk();

    // Participant can access my-events with attendance tab
    $this->actingAs($this->participant)
        ->get('/participant/my-events?tab=attendance')
        ->assertOk();
});

test('participant cannot cancel or modify another participants registration', function () {
    $targetRegistration = EventRegistration::create([
        'event_id' => $this->publishedEvent->id,
        'user_id' => $this->otherParticipant->id,
        'status' => 'registered',
        'ticket_code' => 'TICKET-OTHER-01',
        'registered_at' => now(),
    ]);

    // Participant attempts to cancel another user's registration
    // Through participant cancellation endpoint (scoped to current user's registration for that event)
    $this->actingAs($this->participant)
        ->delete("/participant/events/{$this->publishedEvent->id}/register")
        ->assertSessionHasErrors('error');

    // Attempting direct administrative status change is forbidden
    $this->actingAs($this->participant)
        ->put("/admin/registrations/{$targetRegistration->id}", [
            'status' => 'cancelled',
        ])
        ->assertRedirect('/participant/dashboard');

    expect($targetRegistration->fresh()->status)->toBe('registered');
});

test('participant can cancel only their own registration', function () {
    $myRegistration = EventRegistration::create([
        'event_id' => $this->publishedEvent->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
        'ticket_code' => 'TICKET-MINE-01',
        'registered_at' => now(),
    ]);

    $this->actingAs($this->participant)
        ->delete("/participant/events/{$this->publishedEvent->id}/register")
        ->assertRedirect()
        ->assertSessionHas('success');

    $this->assertDatabaseMissing('event_registrations', [
        'id' => $myRegistration->id,
    ]);
});

// --- Category 5: Attendance Permissions ---

test('admin can mark attendance for registered participants', function () {
    $reg = EventRegistration::create([
        'event_id' => $this->publishedEvent->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
        'ticket_code' => 'TICKET-ATTEND-01',
        'registered_at' => now(),
    ]);

    $this->actingAs($this->admin)
        ->put("/admin/attendance/{$reg->id}", [
            'status' => 'attended',
        ])
        ->assertRedirect()
        ->assertSessionHas('success');

    expect($reg->fresh()->status)->toBe('attended');
});

test('participant cannot mark attendance but can view own attendance in portal', function () {
    $reg = EventRegistration::create([
        'event_id' => $this->publishedEvent->id,
        'user_id' => $this->participant->id,
        'status' => 'attended',
        'ticket_code' => 'TICKET-ATTEND-02',
        'registered_at' => now(),
    ]);

    // Participant cannot call admin attendance endpoint
    $this->actingAs($this->participant)
        ->put("/admin/attendance/{$reg->id}", [
            'status' => 'attended',
        ])
        ->assertRedirect('/participant/dashboard');

    // Participant views own attendance tab
    $this->actingAs($this->participant)
        ->get('/participant/my-events?tab=attendance')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('participant/my-events/index')
            ->where('registrations.data.0.status', 'attended')
        );
});

// --- Category 6: Reports & Settings Permissions ---

test('admin can view reports and export reports', function () {
    $this->actingAs($this->admin)
        ->get('/admin/reports')
        ->assertOk();

    $response = $this->actingAs($this->admin)
        ->get('/admin/reports?export=events');

    $response->assertOk();
    $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');
});

test('admin cannot view or modify system settings', function () {
    $this->actingAs($this->admin)
        ->get('/admin/settings')
        ->assertForbidden();

    $this->actingAs($this->admin)
        ->put('/admin/settings', [
            'app_name' => 'Hacked App',
            'support_email' => 'hacked@example.com',
            'allow_registrations' => '1',
            'max_tickets_per_user' => 10,
            'default_event_capacity' => 100,
        ])
        ->assertForbidden();
});

test('super admin can view and update system settings', function () {
    $this->actingAs($this->superAdmin)
        ->get('/admin/settings')
        ->assertOk();

    $this->actingAs($this->superAdmin)
        ->put('/admin/settings', [
            'app_name' => 'EventSphere Master',
            'support_email' => 'master@eventsphere.com',
            'allow_registrations' => '1',
            'max_tickets_per_user' => 10,
            'default_event_capacity' => 200,
        ])
        ->assertSessionHasNoErrors()
        ->assertRedirect();
});
