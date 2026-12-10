<?php

use App\Models\ActivityLog;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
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
});

test('super admin can access admin routes', function () {
    $response = $this->actingAs($this->superAdmin)->get('/admin/dashboard');
    $response->assertStatus(200);
});

test('participant cannot access admin routes', function () {
    $response = $this->actingAs($this->participant)->get('/admin/dashboard');
    $response->assertRedirect('/participant/dashboard');
});

test('admin can access permitted user functions', function () {
    $this->admin->givePermissionTo('manage users');
    $response = $this->actingAs($this->admin)->get('/admin/users');
    $response->assertStatus(200);
});

test('super admin account creation enforces strong passwords and confirmation', function () {
    $this->actingAs($this->superAdmin)
        ->post('/admin/users', [
            'name' => 'New Admin',
            'email' => 'new-admin@example.com',
            'password' => 'validpass1!',
            'password_confirmation' => 'validpass1!',
            'role' => 'admin',
            'status' => 'active',
        ])
        ->assertSessionHasErrors('password');

    $this->assertDatabaseMissing('users', [
        'email' => 'new-admin@example.com',
    ]);

    $this->actingAs($this->superAdmin)
        ->post('/admin/users', [
            'name' => 'New Admin',
            'email' => 'new-admin@example.com',
            'password' => 'ValidPass1!',
            'password_confirmation' => 'DifferentPass1!',
            'role' => 'admin',
            'status' => 'active',
        ])
        ->assertSessionHasErrors('password');

    $this->assertDatabaseMissing('users', [
        'email' => 'new-admin@example.com',
    ]);
});

test('super admin can create a user with a valid confirmed password', function () {
    $this->actingAs($this->superAdmin)
        ->post('/admin/users', [
            'name' => 'New Admin',
            'email' => 'new-admin@example.com',
            'password' => 'Valid Pass1!',
            'password_confirmation' => 'Valid Pass1!',
            'role' => 'admin',
            'status' => 'active',
        ])
        ->assertSessionHasNoErrors();

    $newUser = User::where('email', 'new-admin@example.com')->firstOrFail();

    expect(Hash::check('Valid Pass1!', $newUser->password))->toBeTrue();
});

test('admin with user permission can approve a pending participant and record the reviewer', function () {
    $this->admin->givePermissionTo('manage users');
    $participant = User::factory()->unverified()->create([
        'role' => 'participant',
        'status' => 'pending',
    ]);
    $participant->assignRole('participant');

    $this->actingAs($this->admin)
        ->post(route('admin.users.approve', $participant))
        ->assertRedirect()
        ->assertSessionHas('success', 'Participant approved. They can now sign in.');

    expect($participant->fresh()->status)->toBe('active')
        ->and($participant->fresh()->getRoleNames()->all())->toBe(['participant']);

    $this->assertDatabaseHas('activity_logs', [
        'user_id' => $this->admin->id,
        'user_name' => $this->admin->name,
        'subject_type' => User::class,
        'subject_id' => $participant->id,
        'action' => 'Participant Approved',
    ]);
    expect(ActivityLog::where('action', 'Participant Approved')
        ->where('subject_id', $participant->id)
        ->value('created_at'))->not->toBeNull();
});

test('administrator with user permission can reject a pending participant', function () {
    $this->admin->givePermissionTo('manage users');
    $participant = User::factory()->create([
        'role' => 'participant',
        'status' => 'pending',
    ]);
    $participant->assignRole('participant');

    $this->actingAs($this->admin)
        ->post(route('admin.users.reject', $participant))
        ->assertRedirect()
        ->assertSessionHas('success', 'Participant registration rejected.');

    expect($participant->fresh()->status)->toBe('rejected');
    $this->assertDatabaseHas('activity_logs', [
        'user_id' => $this->admin->id,
        'subject_type' => User::class,
        'subject_id' => $participant->id,
        'action' => 'Participant Rejected',
    ]);
});

test('super admin can approve a pending participant', function () {
    $participant = User::factory()->create([
        'role' => 'participant',
        'status' => 'pending',
    ]);
    $participant->assignRole('participant');

    $this->actingAs($this->superAdmin)
        ->post(route('admin.users.approve', $participant))
        ->assertRedirect();

    expect($participant->fresh()->status)->toBe('active');
});

test('authorized administrators can filter and count pending participant registrations', function () {
    $this->admin->givePermissionTo('manage users');
    $pendingParticipant = User::factory()->create([
        'role' => 'participant',
        'status' => 'pending',
    ]);
    $pendingParticipant->assignRole('participant');

    $this->actingAs($this->admin)
        ->get(route('admin.users.index', ['role' => 'participant', 'status' => 'pending']))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/users/index')
            ->where('pendingParticipants', 1)
            ->where('users.data.0.id', $pendingParticipant->id)
            ->where('users.data.0.status', 'pending'));
});

test('administrator without user permission cannot approve or reject a participant', function () {
    $adminWithoutPerm = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $participant = User::factory()->create([
        'role' => 'participant',
        'status' => 'pending',
    ]);
    $participant->assignRole('participant');

    $this->actingAs($adminWithoutPerm)
        ->post(route('admin.users.approve', $participant))
        ->assertForbidden();
    $this->actingAs($adminWithoutPerm)
        ->post(route('admin.users.reject', $participant))
        ->assertForbidden();

    expect($participant->fresh()->status)->toBe('pending');
});

test('participants and guests cannot call participant approval actions', function () {
    $participantAccount = User::factory()->create([
        'role' => 'participant',
        'status' => 'pending',
    ]);
    $participantAccount->assignRole('participant');

    $this->post(route('admin.users.approve', $participantAccount))
        ->assertRedirect('/login');

    $this->actingAs($this->participant)
        ->post(route('admin.users.reject', $participantAccount))
        ->assertRedirect('/participant/dashboard');

    expect($participantAccount->fresh()->status)->toBe('pending');
});

test('pending and rejected accounts cannot be activated through general user endpoints', function (string $status) {
    $this->admin->givePermissionTo('manage users');
    $participant = User::factory()->create([
        'role' => 'participant',
        'status' => $status,
    ]);
    $participant->assignRole('participant');

    $this->actingAs($this->admin)
        ->post(route('admin.users.status', $participant), ['status' => 'active'])
        ->assertRedirect()
        ->assertSessionHasErrors('error');

    $this->put(route('admin.users.update', $participant), [
        'name' => $participant->name,
        'email' => $participant->email,
        'role' => 'participant',
        'status' => 'active',
    ])->assertRedirect()->assertSessionHasErrors('error');

    expect($participant->fresh()->status)->toBe($status);
})->with(['pending', 'rejected']);

test('approval cannot activate an account with a privileged role', function () {
    $participant = User::factory()->create([
        'role' => 'super-admin',
        'status' => 'pending',
    ]);
    $participant->assignRole('super-admin');

    $this->actingAs($this->superAdmin)
        ->post(route('admin.users.approve', $participant))
        ->assertNotFound();

    expect($participant->fresh()->status)->toBe('pending');
});

test('admin cannot modify a super admin', function () {
    $response = $this->actingAs($this->admin)->put("/admin/users/{$this->superAdmin->id}", [
        'name' => 'Hacked',
        'email' => $this->superAdmin->email,
        'role' => 'super-admin',
        'status' => 'active',
    ]);
    $response->assertStatus(403);
});

test('admin cannot assign super admin role', function () {
    $newUser = User::factory()->create(['role' => 'participant']);
    $newUser->assignRole('participant');

    $response = $this->actingAs($this->admin)->put("/admin/users/{$newUser->id}", [
        'name' => 'New Name',
        'email' => $newUser->email,
        'role' => 'super-admin',
        'status' => 'active',
    ]);
    $response->assertStatus(403);
});

test('admin cannot access role endpoints', function () {
    $response = $this->actingAs($this->admin)->get('/admin/roles');
    $response->assertStatus(403);
});

test('super admin can access role endpoints', function () {
    $response = $this->actingAs($this->superAdmin)->get('/admin/roles');
    $response->assertStatus(200);
});

test('cannot delete protected roles', function () {
    $response = $this->actingAs($this->superAdmin)->delete('/admin/roles/super-admin');
    $response->assertStatus(403);
});

test('cannot delete last super admin', function () {
    $response = $this->actingAs($this->superAdmin)->delete("/admin/users/{$this->superAdmin->id}");
    // The policy blocks this action before the controller check, returning 403.
    $response->assertStatus(403);

    // Create another super admin to test deleting them
    $superAdmin2 = User::factory()->create(['role' => 'super-admin']);
    $superAdmin2->assignRole('super-admin');

    // Now there are 2 super admins. The first one can delete themselves? No, policy allows it, but controller blocks self-deletion.
    $response = $this->actingAs($this->superAdmin)->delete("/admin/users/{$this->superAdmin->id}");
    $response->assertSessionHasErrors(['error' => 'You cannot delete your own account.']);

    // What if the first super admin deletes the second? It should be allowed.
    $response = $this->actingAs($this->superAdmin)->delete("/admin/users/{$superAdmin2->id}");
    $response->assertRedirect();
});

test('unauthorized direct requests are blocked', function () {
    $response = $this->put("/admin/users/{$this->superAdmin->id}", [
        'name' => 'Hacked',
        'email' => 'hacked@example.com',
        'role' => 'super-admin',
        'status' => 'active',
    ]);
    $response->assertRedirect('/login');
});

test('super admin can create edit and assign permissions to custom roles', function () {
    // Create Role
    $response = $this->actingAs($this->superAdmin)->post('/admin/roles', [
        'name' => 'Event Manager',
        'permissions' => ['manage events', 'manage registrations'],
    ]);
    $response->assertRedirect('/admin/roles');
    $this->assertDatabaseHas('roles', ['name' => 'event-manager']);

    // Edit Role
    $response = $this->actingAs($this->superAdmin)->put('/admin/roles/event-manager', [
        'name' => 'senior-event-manager',
    ]);
    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('roles', ['name' => 'senior-event-manager']);

    // Assign Permissions
    $response = $this->actingAs($this->superAdmin)->put('/admin/roles/senior-event-manager/permissions', [
        'permissions' => ['manage events', 'manage attendance', 'manage reports'],
    ]);
    $response->assertSessionHasNoErrors();

    // Delete Role
    $response = $this->actingAs($this->superAdmin)->delete('/admin/roles/senior-event-manager');
    $response->assertSessionHasNoErrors();
    $this->assertDatabaseMissing('roles', ['name' => 'senior-event-manager']);
});

test('cannot demote the last super admin', function () {
    $response = $this->actingAs($this->superAdmin)->put("/admin/users/{$this->superAdmin->id}", [
        'name' => $this->superAdmin->name,
        'email' => $this->superAdmin->email,
        'role' => 'admin',
        'status' => 'active',
    ]);
    $response->assertSessionHasErrors(['error' => 'Cannot demote the last Super Admin account.']);
});

test('cannot suspend the last active super admin', function () {
    $response = $this->actingAs($this->superAdmin)->put("/admin/users/{$this->superAdmin->id}", [
        'name' => $this->superAdmin->name,
        'email' => $this->superAdmin->email,
        'role' => 'super-admin',
        'status' => 'suspended',
    ]);
    $response->assertSessionHasErrors(['error' => 'Cannot suspend the last active Super Admin account.']);
});

test('admin without manage activity logs cannot view activity logs', function () {
    $adminWithoutLogs = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $response = $this->actingAs($adminWithoutLogs)->get('/admin/activity-logs');
    $response->assertStatus(403);
});

test('admin with manage activity logs can view activity logs', function () {
    $this->admin->givePermissionTo('manage activity logs');

    $response = $this->actingAs($this->admin)->get('/admin/activity-logs');
    $response->assertStatus(200);
});

test('super admin can always view activity logs', function () {
    $response = $this->actingAs($this->superAdmin)->get('/admin/activity-logs');
    $response->assertStatus(200);
});

test('admin without manage system settings cannot view settings', function () {
    $response = $this->actingAs($this->admin)->get('/admin/settings');
    $response->assertStatus(403);
});

test('super admin can view and update system settings', function () {
    $response = $this->actingAs($this->superAdmin)->get('/admin/settings');
    $response->assertStatus(200);

    $response = $this->actingAs($this->superAdmin)->put('/admin/settings', [
        'app_name' => 'EventSphere Pro',
        'support_email' => 'support@eventsphere.com',
        'allow_registrations' => '1',
        'max_tickets_per_user' => '10',
        'default_event_capacity' => '500',
        'notification_email' => 'admin@eventsphere.com',
    ]);
    $response->assertSessionHasNoErrors();
    $response->assertRedirect();
});
