<?php

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('admin can view admin dashboard', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($admin)->get('/admin/dashboard');

    $response->assertStatus(200);
});

test('admin and super admin can open each event operations page', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $superAdmin = User::factory()->create(['role' => 'super-admin']);
    $pages = [
        '/admin/events' => 'admin/events/index',
        '/admin/registrations' => 'admin/registrations/index',
        '/admin/attendance' => 'admin/attendance/index',
    ];

    foreach ([$admin, $superAdmin] as $user) {
        foreach ($pages as $url => $component) {
            $this->actingAs($user)
                ->get($url)
                ->assertInertia(fn (Assert $page) => $page->component($component));
        }
    }
});

test('participant cannot open event operations pages', function () {
    $participant = User::factory()->create(['role' => 'participant']);
    $pages = [
        '/admin/events',
        '/admin/registrations',
        '/admin/attendance',
    ];

    foreach ($pages as $url) {
        $this->actingAs($participant)
            ->get($url)
            ->assertRedirect('/participant/dashboard');
    }
});

test('participant is redirected from admin dashboard', function () {
    $participant = User::factory()->create(['role' => 'participant']);

    $response = $this->actingAs($participant)->get('/admin/dashboard');

    $response->assertRedirect('/participant/dashboard');
});

test('admin can create a new event', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($admin)->post('/admin/events', [
        'title' => 'Test Summit 2026',
        'description' => 'A test summit for developers.',
        'category' => 'Technology',
        'location' => 'Tech Center',
        'event_date' => now()->addDays(5)->toDateTimeString(),
        'capacity' => 50,
        'status' => 'published',
    ]);

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('events', [
        'title' => 'Test Summit 2026',
        'created_by' => $admin->id,
    ]);
});

test('super admin can create a new event', function () {
    $superAdmin = User::factory()->create(['role' => 'super-admin']);

    $response = $this->actingAs($superAdmin)->post('/admin/events', [
        'title' => 'Super Admin Test Event',
        'description' => 'An event created by the super admin.',
        'category' => 'Technology',
        'location' => 'Test Hall',
        'event_date' => now()->addDays(5)->toDateTimeString(),
        'capacity' => 50,
        'status' => 'published',
    ]);

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('events', [
        'title' => 'Super Admin Test Event',
        'created_by' => $superAdmin->id,
    ]);
});

test('participant cannot create an administrative event', function () {
    $participant = User::factory()->create(['role' => 'participant']);

    $response = $this->actingAs($participant)->post('/admin/events', [
        'title' => 'Unauthorized Participant Event',
        'description' => 'This event must not be created.',
        'category' => 'Technology',
        'location' => 'Test Hall',
        'event_date' => now()->addDays(5)->toDateTimeString(),
        'capacity' => 50,
        'status' => 'published',
    ]);

    $response->assertRedirect('/participant/dashboard');
    $this->assertDatabaseMissing('events', [
        'title' => 'Unauthorized Participant Event',
    ]);
});

test('admin must provide required fields when creating an event', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($admin)->post('/admin/events', []);

    $response->assertSessionHasErrors([
        'title',
        'description',
        'category',
        'location',
        'event_date',
        'capacity',
        'status',
    ]);
    $this->assertDatabaseCount('events', 0);
});

test('admin cannot create an event with an unsupported status', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $response = $this->actingAs($admin)->post('/admin/events', [
        'title' => 'Invalid Status Event',
        'description' => 'This event should not be persisted.',
        'category' => 'Technology',
        'location' => 'Test Hall',
        'event_date' => now()->addDays(5)->toDateTimeString(),
        'capacity' => 50,
        'status' => 'archived',
    ]);

    $response->assertSessionHasErrors(['status']);
    $this->assertDatabaseMissing('events', [
        'title' => 'Invalid Status Event',
    ]);
});

test('participant can register for a published event', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $participant = User::factory()->create(['role' => 'participant']);

    $event = Event::factory()->create([
        'title' => 'Open Workshop',
        'capacity' => 10,
        'status' => 'published',
        'created_by' => $admin->id,
    ]);

    $response = $this->actingAs($participant)->post("/participant/events/{$event->id}/register");

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('event_registrations', [
        'event_id' => $event->id,
        'user_id' => $participant->id,
        'status' => 'registered',
    ]);
});

test('participant cannot register twice for the same event', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $participant = User::factory()->create(['role' => 'participant']);

    $event = Event::factory()->create([
        'capacity' => 10,
        'status' => 'published',
        'created_by' => $admin->id,
    ]);

    EventRegistration::create([
        'event_id' => $event->id,
        'user_id' => $participant->id,
        'status' => 'registered',
        'ticket_code' => EventRegistration::generateTicketCode(),
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($participant)->post("/participant/events/{$event->id}/register");

    $response->assertSessionHasErrors(['error']);
});

test('participant cannot register for a full event', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $participant1 = User::factory()->create(['role' => 'participant']);
    $participant2 = User::factory()->create(['role' => 'participant']);

    $event = Event::factory()->create([
        'capacity' => 1,
        'status' => 'published',
        'created_by' => $admin->id,
    ]);

    EventRegistration::create([
        'event_id' => $event->id,
        'user_id' => $participant1->id,
        'status' => 'registered',
        'ticket_code' => EventRegistration::generateTicketCode(),
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($participant2)->post("/participant/events/{$event->id}/register");

    $response->assertSessionHasErrors(['error']);
});

test('participant can cancel their registration', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $participant = User::factory()->create(['role' => 'participant']);

    $event = Event::factory()->create([
        'capacity' => 10,
        'status' => 'published',
        'created_by' => $admin->id,
    ]);

    EventRegistration::create([
        'event_id' => $event->id,
        'user_id' => $participant->id,
        'status' => 'registered',
        'ticket_code' => EventRegistration::generateTicketCode(),
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($participant)->delete("/participant/events/{$event->id}/register");

    $response->assertSessionHasNoErrors();
    $this->assertDatabaseMissing('event_registrations', [
        'event_id' => $event->id,
        'user_id' => $participant->id,
    ]);
});
