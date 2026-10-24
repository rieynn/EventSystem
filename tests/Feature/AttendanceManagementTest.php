<?php

use App\Models\ActivityLog;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(RolePermissionSeeder::class);

    $this->admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $this->admin->assignRole('admin');

    $this->participant = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $this->participant->assignRole('participant');

    $this->event = Event::factory()->create([
        'title' => 'Cosmic Tech Expo',
        'location' => 'Sector 7 Hall',
        'event_date' => '2026-11-20 10:00:00',
        'status' => 'published',
        'capacity' => 50,
        'created_by' => $this->admin->id,
    ]);
});

test('attendance metrics correctly calculate registered, present, absent, and not-marked without double counting', function () {
    $user1 = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $user2 = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $user3 = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $user4 = User::factory()->create(['role' => 'participant', 'status' => 'active']);

    // Present (attended)
    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user1->id,
        'status' => 'attended',
        'ticket_code' => 'EVT-2026-TEST01',
        'registered_at' => now(),
    ]);

    // Present (attended)
    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user2->id,
        'status' => 'attended',
        'ticket_code' => 'EVT-2026-TEST02',
        'registered_at' => now(),
    ]);

    // Absent (cancelled)
    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user3->id,
        'status' => 'cancelled',
        'ticket_code' => 'EVT-2026-TEST03',
        'registered_at' => now(),
    ]);

    // Not Marked (registered)
    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user4->id,
        'status' => 'registered',
        'ticket_code' => 'EVT-2026-TEST04',
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->get('/admin/attendance');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/attendance/index')
        ->where('events.data.0.id', $this->event->id)
        ->where('events.data.0.present_count', 2)
        ->where('events.data.0.absent_count', 1)
        ->where('events.data.0.not_marked_count', 1)
        ->where('events.data.0.registered_participants_count', 4)
        ->where('events.data.0.attendance_rate', 50)
        ->where('summary.total_registered', 4)
        ->where('summary.total_present', 2)
        ->where('summary.total_absent', 1)
        ->where('summary.total_not_marked', 1)
        ->where('summary.overall_attendance_rate', 50)
    );
});

test('unmarked participants are never counted as absent', function () {
    $user1 = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $user2 = User::factory()->create(['role' => 'participant', 'status' => 'active']);

    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user1->id,
        'status' => 'registered',
        'ticket_code' => 'EVT-2026-UNMARK1',
        'registered_at' => now(),
    ]);

    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user2->id,
        'status' => 'registered',
        'ticket_code' => 'EVT-2026-UNMARK2',
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->get('/admin/attendance');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/attendance/index')
        ->where('events.data.0.present_count', 0)
        ->where('events.data.0.absent_count', 0)
        ->where('events.data.0.not_marked_count', 2)
        ->where('events.data.0.registered_participants_count', 2)
        ->where('events.data.0.attendance_rate', 0)
    );
});

test('event with duplicate user registrations deduplicates and does not double count', function () {
    // Drop unique index to simulate legacy/duplicate records
    DB::statement('DROP INDEX IF EXISTS event_registrations_event_id_user_id_unique');

    $user = User::factory()->create(['role' => 'participant', 'status' => 'active']);

    // First record: registered
    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user->id,
        'status' => 'registered',
        'ticket_code' => 'EVT-2026-DUP01',
        'registered_at' => now(),
    ]);

    // Duplicate record for same user: attended
    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $user->id,
        'status' => 'attended',
        'ticket_code' => 'EVT-2026-DUP02',
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->get('/admin/attendance');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/attendance/index')
        ->where('events.data.0.registered_participants_count', 1)
        ->where('events.data.0.present_count', 1)
        ->where('events.data.0.absent_count', 0)
        ->where('events.data.0.not_marked_count', 0)
        ->where('events.data.0.attendance_rate', 100)
    );
});

test('event with zero registrations handles attendance rate safely without divide by zero', function () {
    $response = $this->actingAs($this->admin)->get('/admin/attendance');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/attendance/index')
        ->where('events.data.0.registered_participants_count', 0)
        ->where('events.data.0.present_count', 0)
        ->where('events.data.0.absent_count', 0)
        ->where('events.data.0.not_marked_count', 0)
        ->where('events.data.0.attendance_rate', 0)
        ->where('summary.overall_attendance_rate', 0)
    );
});

test('authorized admin can mark participant present, absent, and reset to not marked', function () {
    $registration = EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
        'ticket_code' => 'EVT-2026-STATUS1',
        'registered_at' => now(),
    ]);

    // Mark Present
    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$registration->id}", [
        'status' => 'attended',
        'event_id' => $this->event->id,
    ]);

    $response->assertSessionHasNoErrors();
    expect($registration->fresh()->status)->toBe('attended');

    $this->assertDatabaseHas('activity_logs', [
        'action' => 'Attendance Marked',
        'user_id' => $this->admin->id,
    ]);

    // Mark Absent
    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$registration->id}", [
        'status' => 'cancelled',
        'event_id' => $this->event->id,
    ]);

    $response->assertSessionHasNoErrors();
    expect($registration->fresh()->status)->toBe('cancelled');

    // Reset to Not Marked
    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$registration->id}", [
        'status' => 'registered',
        'event_id' => $this->event->id,
    ]);

    $response->assertSessionHasNoErrors();
    expect($registration->fresh()->status)->toBe('registered');
});

test('marking same attendance status returns informative message and does not create duplicate logs', function () {
    $registration = EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $this->participant->id,
        'status' => 'attended',
        'ticket_code' => 'EVT-2026-INFO1',
        'registered_at' => now(),
    ]);

    $initialLogCount = ActivityLog::count();

    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$registration->id}", [
        'status' => 'attended',
        'event_id' => $this->event->id,
    ]);

    $response->assertSessionHas('info');
    expect(ActivityLog::count())->toBe($initialLogCount);
});

test('cannot mark attendance for a registration belonging to a different event', function () {
    $otherEvent = Event::factory()->create([
        'title' => 'Other Summit',
        'status' => 'published',
        'created_by' => $this->admin->id,
    ]);

    $registration = EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
        'ticket_code' => 'EVT-2026-MISMATCH',
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$registration->id}", [
        'status' => 'attended',
        'event_id' => $otherEvent->id,
    ]);

    $response->assertSessionHasErrors(['event_id']);
    expect($registration->fresh()->status)->toBe('registered');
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
        'ticket_code' => 'EVT-2026-DRAFT',
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->put("/admin/attendance/{$draftReg->id}", [
        'status' => 'attended',
    ]);

    $response->assertSessionHasErrors(['status']);
    expect($draftReg->fresh()->status)->toBe('registered');
});

test('unauthorized participant cannot view attendance or update attendance', function () {
    $registration = EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $this->participant->id,
        'status' => 'registered',
        'ticket_code' => 'EVT-2026-UNAUTH',
        'registered_at' => now(),
    ]);

    // Cannot view attendance page
    $this->actingAs($this->participant)
        ->get('/admin/attendance')
        ->assertRedirect('/participant/dashboard');

    // Cannot update attendance
    $this->actingAs($this->participant)
        ->put("/admin/attendance/{$registration->id}", ['status' => 'attended'])
        ->assertRedirect('/participant/dashboard');

    // Cannot export attendance
    $this->actingAs($this->participant)
        ->get('/admin/attendance/export')
        ->assertRedirect('/participant/dashboard');

    expect($registration->fresh()->status)->toBe('registered');
});

test('attendance filters by event and date where supported by schema', function () {
    $eventTomorrow = Event::factory()->create([
        'title' => 'Nebula Hackathon',
        'location' => 'Lab B',
        'event_date' => '2026-11-25 10:00:00',
        'status' => 'published',
        'created_by' => $this->admin->id,
    ]);

    // Filter by search
    $this->actingAs($this->admin)
        ->get('/admin/attendance?search=Hackathon')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/attendance/index')
            ->where('events.data.0.title', 'Nebula Hackathon')
            ->has('events.data', 1)
        );

    // Filter by event_id
    $this->actingAs($this->admin)
        ->get("/admin/attendance?event_id={$this->event->id}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/attendance/index')
            ->where('events.data.0.id', $this->event->id)
            ->has('events.data', 1)
        );

    // Filter by date
    $this->actingAs($this->admin)
        ->get('/admin/attendance?date=2026-11-20')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/attendance/index')
            ->where('events.data.0.id', $this->event->id)
            ->has('events.data', 1)
        );
});

test('authorized admin can export attendance CSV with formula injection prevention', function () {
    $dangerousUser = User::factory()->create([
        'name' => '=HYPERLINK("http://evil.com")',
        'email' => 'victim@example.com',
        'role' => 'participant',
        'status' => 'active',
    ]);

    EventRegistration::create([
        'event_id' => $this->event->id,
        'user_id' => $dangerousUser->id,
        'status' => 'attended',
        'ticket_code' => '+EVT-FORMULA-CODE',
        'registered_at' => now(),
    ]);

    $response = $this->actingAs($this->admin)->get('/admin/attendance/export');

    $response->assertOk();
    $response->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

    $content = $response->streamedContent();

    expect($content)->toContain('Event ID')
        ->and($content)->toContain('Event Title')
        ->and($content)->toContain('Cosmic Tech Expo')
        ->and($content)->toContain('\'=HYPERLINK') // Sanitized formula with prepended single quote
        ->and($content)->toContain('\'+EVT-FORMULA-CODE') // Sanitized formula with prepended single quote
        ->and($content)->toContain('Present');
});
