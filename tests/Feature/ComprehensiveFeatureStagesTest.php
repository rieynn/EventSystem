<?php

use App\Models\ActivityLog;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(RolePermissionSeeder::class);

    $this->superAdmin = User::factory()->create(['role' => 'super-admin']);
    $this->superAdmin->assignRole('super-admin');

    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->admin->assignRole('admin');

    $this->participant = User::factory()->create(['role' => 'participant']);
    $this->participant->assignRole('participant');

    $this->otherParticipant = User::factory()->create(['role' => 'participant']);
    $this->otherParticipant->assignRole('participant');

    $this->event = Event::factory()->create([
        'title' => 'Global AI Summit 2026',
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

// ==========================================
// STAGE 1: BACKEND FUNCTIONALITY TESTS
// ==========================================

test('authorized admin can reset attendance status to registered', function () {
    $this->registration->update(['status' => 'attended']);

    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$this->registration->id}", [
        'status' => 'registered',
    ]);

    $response->assertSessionHasNoErrors();
    expect($this->registration->fresh()->status)->toBe('registered');
    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Attendance Marked',
    ]);
});

test('admin can reactivate a cancelled registration within available capacity', function () {
    $this->registration->update(['status' => 'cancelled']);

    $response = $this->actingAs($this->admin)->put("/admin/registrations/{$this->registration->id}", [
        'status' => 'registered',
    ]);

    $response->assertSessionHasNoErrors();
    expect($this->registration->fresh()->status)->toBe('registered');
    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Registration Status Updated',
    ]);
});

test('activity logs record administrative user actions', function () {
    $initialCount = ActivityLog::count();

    // Create user
    $createResponse = $this->actingAs($this->superAdmin)->post('/admin/users', [
        'name' => 'Audited Admin',
        'email' => 'audited@eventsphere.com',
        'password' => 'SecurePass123!',
        'password_confirmation' => 'SecurePass123!',
        'role' => 'admin',
        'status' => 'active',
    ]);
    $createResponse->assertSessionHasNoErrors();

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'User Created',
    ]);

    $newUser = User::where('email', 'audited@eventsphere.com')->first();

    // Update user
    $updateResponse = $this->actingAs($this->superAdmin)->put("/admin/users/{$newUser->id}", [
        'name' => 'Audited Admin Updated',
        'email' => 'audited@eventsphere.com',
        'role' => 'admin',
        'status' => 'active',
    ]);
    $updateResponse->assertSessionHasNoErrors();

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'User Updated',
    ]);

    // Delete user
    $deleteResponse = $this->actingAs($this->superAdmin)->delete("/admin/users/{$newUser->id}");
    $deleteResponse->assertSessionHasNoErrors();

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'User Deleted',
    ]);

    expect(ActivityLog::count())->toBeGreaterThan($initialCount);
});

test('activity logs record role management actions', function () {
    // Create custom role
    $this->actingAs($this->superAdmin)->post('/admin/roles', [
        'name' => 'Reviewer',
        'permissions' => ['manage reports'],
    ]);

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Role Created',
    ]);

    // Update permissions
    $this->actingAs($this->superAdmin)->put('/admin/roles/reviewer/permissions', [
        'permissions' => ['manage reports', 'manage events'],
    ]);

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Role Permissions Updated',
    ]);

    // Delete role
    $this->actingAs($this->superAdmin)->delete('/admin/roles/reviewer');

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Role Deleted',
    ]);
});

// ==========================================
// STAGE 2 & 3: AUTHORIZATION & SETTINGS ENFORCEMENT
// ==========================================

test('system settings allow_registrations=0 blocks participant from registering', function () {
    Setting::set('allow_registrations', '0');

    $anotherEvent = Event::factory()->create([
        'title' => 'Closed Registration Event',
        'capacity' => 50,
        'status' => 'published',
        'created_by' => $this->admin->id,
    ]);

    $response = $this->actingAs($this->otherParticipant)->post("/participant/events/{$anotherEvent->id}/register");

    $response->assertSessionHasErrors(['error']);
    $this->assertDatabaseMissing('event_registrations', [
        'event_id' => $anotherEvent->id,
        'user_id' => $this->otherParticipant->id,
    ]);
});

test('participant is blocked from registering when exceeding max_tickets_per_user limit', function () {
    Setting::set('max_tickets_per_user', '1');

    // Participant already has 1 active registration from beforeEach
    $anotherEvent = Event::factory()->create([
        'title' => 'Second Event',
        'capacity' => 50,
        'status' => 'published',
        'created_by' => $this->admin->id,
    ]);

    $response = $this->actingAs($this->participant)->post("/participant/events/{$anotherEvent->id}/register");

    $response->assertSessionHasErrors(['error']);
    $this->assertDatabaseMissing('event_registrations', [
        'event_id' => $anotherEvent->id,
        'user_id' => $this->participant->id,
    ]);
});

test('suspended participant cannot register for events', function () {
    $this->otherParticipant->update(['status' => 'suspended']);

    $response = $this->actingAs($this->otherParticipant)->post("/participant/events/{$this->event->id}/register");

    $response->assertRedirect(route('login'))
        ->assertSessionHas('accountNotice', 'This account is suspended. Contact an administrator for assistance.');
    $this->assertGuest();
    $this->assertDatabaseMissing('event_registrations', [
        'event_id' => $this->event->id,
        'user_id' => $this->otherParticipant->id,
    ]);
});

test('participant cannot cancel an event registration they do not own', function () {
    // otherParticipant attempts to cancel participant's registration for this->event
    // ParticipantEventController looks up registration for authenticated user (returns not found if not owned)
    $response = $this->actingAs($this->otherParticipant)->delete("/participant/events/{$this->event->id}/register");

    $response->assertSessionHasErrors(['error']);

    // Participant's registration still exists intact
    $this->assertDatabaseHas('event_registrations', [
        'id' => $this->registration->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
    ]);
});

test('regular admin cannot manage or modify roles via RolePolicy', function () {
    $response = $this->actingAs($this->admin)->post('/admin/roles', [
        'name' => 'Illegal Role',
    ]);
    $response->assertStatus(403);

    $response = $this->actingAs($this->admin)->put('/admin/roles/admin', [
        'name' => 'renamed-admin',
    ]);
    $response->assertStatus(403);

    $response = $this->actingAs($this->admin)->delete('/admin/roles/participant');
    $response->assertStatus(403);
});

test('participant cannot view draft event via participant show route', function () {
    $draftEvent = Event::factory()->create([
        'title' => 'Unpublished Internal Meeting',
        'status' => 'draft',
        'created_by' => $this->admin->id,
    ]);

    $response = $this->actingAs($this->participant)->get("/participant/events/{$draftEvent->id}");

    $response->assertStatus(403);
});
