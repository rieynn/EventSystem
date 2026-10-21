<?php

use App\Models\Event;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(RolePermissionSeeder::class);

    $this->superAdmin = User::factory()->create([
        'name' => 'Super Admin Test',
        'email' => 'superadmintest@example.com',
        'role' => 'super-admin',
        'status' => 'active',
    ]);
    $this->superAdmin->assignRole('super-admin');

    $this->admin = User::factory()->create([
        'name' => 'Admin Test',
        'email' => 'admintest@example.com',
        'role' => 'admin',
        'status' => 'active',
    ]);
    $this->admin->assignRole('admin');

    $this->participant = User::factory()->create([
        'name' => 'Participant Test',
        'email' => 'participanttest@example.com',
        'password' => bcrypt('OriginalPassword123!'),
        'role' => 'participant',
        'status' => 'active',
    ]);
    $this->participant->assignRole('participant');

    $this->event = Event::factory()->create([
        'title' => 'Galactic Keynote 2026',
        'category' => 'Technology',
        'location' => 'Starlight Auditorium',
        'event_date' => now()->addDays(10),
        'capacity' => 50,
        'status' => 'published',
        'created_by' => $this->admin->id,
    ]);
});

test('admin cannot change or reset another user password via admin user update', function () {
    $this->actingAs($this->superAdmin)->put("/admin/users/{$this->participant->id}", [
        'name' => 'Participant Modified',
        'email' => $this->participant->email,
        'password' => 'HackedNewPassword999!',
        'role' => 'participant',
        'status' => 'active',
    ]);

    $this->participant->refresh();

    // Password must remain the original user-owned password
    expect(Hash::check('OriginalPassword123!', $this->participant->password))->toBeTrue();
    expect(Hash::check('HackedNewPassword999!', $this->participant->password))->toBeFalse();
});

test('event update records structured history and can be queried via history endpoint', function () {
    $this->actingAs($this->admin)->put("/admin/events/{$this->event->id}", [
        'title' => 'Galactic Keynote 2026 - Extended',
        'description' => $this->event->description,
        'category' => 'Technology',
        'location' => 'Cosmic Hall B',
        'event_date' => $this->event->event_date->format('Y-m-d H:i:s'),
        'capacity' => 75,
        'status' => 'published',
    ]);

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Event Updated',
        'subject_type' => Event::class,
        'subject_id' => $this->event->id,
    ]);

    $response = $this->actingAs($this->admin)->getJson("/admin/events/{$this->event->id}/history");
    $response->assertStatus(200);
    $response->assertJsonStructure([
        'event' => ['id', 'title', 'status', 'capacity'],
        'history' => [
            '*' => ['id', 'action', 'description', 'actor', 'properties', 'created_at'],
        ],
    ]);
});

test('user update records structured history and can be queried via user history endpoint', function () {
    $this->actingAs($this->superAdmin)->put("/admin/users/{$this->participant->id}", [
        'name' => 'Participant Updated Name',
        'email' => $this->participant->email,
        'role' => 'participant',
        'status' => 'active',
    ]);

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'User Updated',
        'subject_type' => User::class,
        'subject_id' => $this->participant->id,
    ]);

    $response = $this->actingAs($this->superAdmin)->getJson("/admin/users/{$this->participant->id}/history");
    $response->assertStatus(200);
    $response->assertJsonStructure([
        'user' => ['id', 'name', 'email', 'role', 'status'],
        'history' => [
            '*' => ['id', 'action', 'description', 'actor', 'properties', 'created_at'],
        ],
    ]);
});

test('authorized admin can toggle user status', function () {
    $this->actingAs($this->superAdmin)->post("/admin/users/{$this->participant->id}/status", [
        'status' => 'suspended',
    ]);

    expect($this->participant->fresh()->status)->toBe('suspended');

    $this->actingAs($this->superAdmin)->post("/admin/users/{$this->participant->id}/status", [
        'status' => 'active',
    ]);

    expect($this->participant->fresh()->status)->toBe('active');
});

test('cannot suspend or deactivate the last active super admin via status toggle', function () {
    $response = $this->actingAs($this->superAdmin)->post("/admin/users/{$this->superAdmin->id}/status", [
        'status' => 'suspended',
    ]);

    $response->assertSessionHasErrors(['error' => 'Cannot suspend the last active Super Admin account.']);
    expect($this->superAdmin->fresh()->status)->toBe('active');
});
