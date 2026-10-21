<?php

use App\Models\ActivityLog;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(RolePermissionSeeder::class);

    $this->superAdmin = User::factory()->create(['role' => 'super-admin']);
    $this->superAdmin->assignRole('super-admin');

    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->admin->assignRole('admin');

    $this->participant = User::factory()->create(['role' => 'participant']);
    $this->participant->assignRole('participant');

    $this->event = Event::factory()->create([
        'title' => 'Laravel Conference 2026',
        'capacity' => 10,
        'status' => 'published',
        'created_by' => $this->admin->id,
    ]);

    $this->registration = EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
        'ticket_code' => EventRegistration::generateTicketCode(),
        'registered_at' => now(),
    ]);
});

// --- Task 1 & 6: Registration Status Update & Transitions ---

test('authorized admin can update registration status to attended', function () {
    $response = $this->actingAs($this->admin)->put("/admin/registrations/{$this->registration->id}", [
        'status' => 'attended',
    ]);

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('event_registrations', [
        'id' => $this->registration->id,
        'status' => 'attended',
    ]);

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Registration Status Updated',
    ]);

    $this->actingAs($this->admin)
        ->get('/admin/registrations')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/registrations/index')
            ->where('registrations.data.0.status', 'attended')
            ->where('registrations.data.0.user.name', $this->participant->name));
});

test('updating registration validates invalid status', function () {
    $response = $this->actingAs($this->admin)->put("/admin/registrations/{$this->registration->id}", [
        'status' => 'invalid-status',
    ]);

    $response->assertSessionHasErrors(['status']);
});

test('cannot reactivate cancelled registration when event is full', function () {
    $this->registration->update(['status' => 'cancelled']);
    $this->event->update(['capacity' => 1]);

    $otherUser = User::factory()->create(['role' => 'participant']);
    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $otherUser->id,
        'status' => 'registered',
        'ticket_code' => EventRegistration::generateTicketCode(),
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->put("/admin/registrations/{$this->registration->id}", [
        'status' => 'registered',
    ]);

    $response->assertSessionHasErrors(['status']);
    expect($this->registration->fresh()->status)->toBe('cancelled');
});

test('unauthorized participant cannot update registration status', function () {
    $response = $this->actingAs($this->participant)->put("/admin/registrations/{$this->registration->id}", [
        'status' => 'attended',
    ]);

    $response->assertRedirect('/participant/dashboard');
});

// --- Task 2 & 6: Attendance Marking & Duplicate Prevention ---

test('authorized admin can mark participant attendance', function () {
    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$this->registration->id}", [
        'status' => 'attended',
    ]);

    $response->assertSessionHasNoErrors();
    expect($this->registration->fresh()->status)->toBe('attended');

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Attendance Marked',
    ]);

    $this->actingAs($this->admin)
        ->get('/admin/attendance')
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/attendance/index')
            ->where('events.data.0.registrations.0.status', 'attended')
            ->where('events.data.0.registrations.0.user.name', $this->participant->name));
});

test('participant cannot change another users attendance', function () {
    $response = $this->actingAs($this->participant)->put("/admin/attendance/{$this->registration->id}", [
        'status' => 'attended',
    ]);

    $response->assertRedirect('/participant/dashboard');
    $this->assertDatabaseHas('event_registrations', [
        'id' => $this->registration->id,
        'status' => 'registered',
    ]);
});

test('authorized admin can mark participant absent and persist cancelled status', function () {
    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$this->registration->id}", [
        'status' => 'cancelled',
    ]);

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('event_registrations', [
        'id' => $this->registration->id,
        'status' => 'cancelled',
    ]);
});

test('attendance update returns not found for a missing registration', function () {
    $this->actingAs($this->admin)
        ->put('/admin/attendance/999999', ['status' => 'attended'])
        ->assertNotFound();
});

test('marking same attendance status returns informative message and does not duplicate log', function () {
    $this->registration->update(['status' => 'attended']);

    $initialLogCount = ActivityLog::count();

    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$this->registration->id}", [
        'status' => 'attended',
    ]);

    $response->assertSessionHas('info');
    expect(ActivityLog::count())->toBe($initialLogCount);
});

test('cannot mark attendance for draft event', function () {
    $draftEvent = Event::factory()->create([
        'status' => 'draft',
        'created_by' => $this->admin->id,
    ]);

    $draftReg = EventRegistration::create([
        'event_id' => $draftEvent->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
        'ticket_code' => EventRegistration::generateTicketCode(),
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$draftReg->id}", [
        'status' => 'attended',
    ]);

    $response->assertSessionHasErrors(['status']);
});

// --- Task 3: Persisted Activity Logs ---

test('authorized admin can view persisted activity logs', function () {
    $this->admin->givePermissionTo('manage activity logs');
    ActivityLog::record('Custom Action', 'Administrative action performed.', $this->admin);

    $response = $this->actingAs($this->admin)->get('/admin/activity-logs');

    $response->assertStatus(200);
});

test('activity logs do not expose sensitive data', function () {
    $log = ActivityLog::record('User Created', 'New user account created.', $this->superAdmin);

    expect($log->getAttributes())->not->toHaveKeys(['password', 'two_factor_secret', 'remember_token']);
});

// --- Task 4: Persistent System Settings ---

test('super admin can view and update system settings', function () {
    $response = $this->actingAs($this->superAdmin)->get('/admin/settings');
    $response->assertStatus(200);

    $updateResponse = $this->actingAs($this->superAdmin)->put('/admin/settings', [
        'app_name' => 'EventSphere Pro',
        'support_email' => 'help@eventsphere.com',
        'allow_registrations' => '1',
        'max_tickets_per_user' => 10,
        'default_event_capacity' => 250,
        'notification_email' => 'alerts@eventsphere.com',
    ]);

    $updateResponse->assertSessionHasNoErrors();
    expect(Setting::get('app_name'))->toBe('EventSphere Pro');
    expect(Setting::get('max_tickets_per_user'))->toBe('10');

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'System Settings Updated',
    ]);
});

test('admin without settings permission cannot access system settings', function () {
    // Regular admin does not have 'manage system settings' permission
    $response = $this->actingAs($this->admin)->get('/admin/settings');
    $response->assertStatus(403);

    $updateResponse = $this->actingAs($this->admin)->put('/admin/settings', [
        'app_name' => 'Hacked Name',
        'support_email' => 'hack@example.com',
        'allow_registrations' => '1',
        'max_tickets_per_user' => 10,
        'default_event_capacity' => 250,
    ]);
    $updateResponse->assertStatus(403);
});

// --- Task 5: EventPolicy Authorization ---

test('admin with manage events permission can create and update events', function () {
    $response = $this->actingAs($this->admin)->post('/admin/events', [
        'title' => 'Policy Test Event',
        'description' => 'Test event created via authorized policy.',
        'category' => 'Technology',
        'location' => 'Main Hall',
        'event_date' => now()->addDays(10)->toDateTimeString(),
        'capacity' => 100,
        'status' => 'published',
    ]);

    $response->assertSessionHasNoErrors();
    $event = Event::where('title', 'Policy Test Event')->first();
    expect($event)->not->toBeNull();

    // Update
    $updateResponse = $this->actingAs($this->admin)->put("/admin/events/{$event->id}", [
        'title' => 'Policy Test Event Updated',
        'description' => 'Updated description.',
        'category' => 'Technology',
        'location' => 'Room 101',
        'event_date' => now()->addDays(10)->toDateTimeString(),
        'capacity' => 120,
        'status' => 'published',
    ]);

    $updateResponse->assertSessionHasNoErrors();
    expect($event->fresh()->title)->toBe('Policy Test Event Updated');
});
