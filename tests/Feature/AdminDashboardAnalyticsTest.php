<?php

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

function createAnalyticsRegistration(
    Event $event,
    User $participant,
    string $status,
    string $createdAt,
    string $ticketCode
): EventRegistration {
    return EventRegistration::factory()
        ->for($event)
        ->for($participant)
        ->create([
            'status' => $status,
            'ticket_code' => $ticketCode,
            'registered_at' => $createdAt,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ]);
}

test('admin dashboard analytics aggregate valid registrations and attendance by event and month', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $participantOne = User::factory()->create(['role' => 'participant']);
    $participantTwo = User::factory()->create(['role' => 'participant']);
    $eventOne = Event::factory()->create([
        'title' => 'Galaxy Summit',
        'status' => 'published',
        'event_date' => '2026-11-10 09:00:00',
    ]);
    $eventTwo = Event::factory()->create([
        'title' => 'Design Meetup',
        'status' => 'published',
        'event_date' => '2026-12-10 09:00:00',
    ]);
    Event::factory()->create([
        'status' => 'draft',
        'event_date' => '2026-11-15 09:00:00',
    ]);

    createAnalyticsRegistration($eventOne, $participantOne, 'attended', '2026-10-05 10:00:00', 'EVT-2026-A00001');
    createAnalyticsRegistration($eventOne, $participantTwo, 'registered', '2026-10-06 10:00:00', 'EVT-2026-A00002');
    createAnalyticsRegistration($eventOne, User::factory()->create(['role' => 'participant']), 'cancelled', '2026-10-07 10:00:00', 'EVT-2026-A00003');
    createAnalyticsRegistration($eventTwo, $participantOne, 'attended', '2026-09-11 10:00:00', 'EVT-2026-B00001');
    createAnalyticsRegistration($eventTwo, $participantTwo, 'registered', '2026-08-12 10:00:00', 'EVT-2026-B00002');

    $this->actingAs($admin)
        ->get(route('admin.dashboard', [
            'start_date' => '2026-09-01',
            'end_date' => '2026-10-31',
        ]))
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/dashboard')
            ->where('analytics.metrics.totalRegistrations', 3)
            ->where('analytics.metrics.attendanceRecords', 2)
            ->where('analytics.metrics.uniqueAttendees', 1)
            ->where('analytics.metrics.attendanceRate', 66.7)
            ->where('analytics.metrics.publishedUpcomingEvents', 2)
            ->where('analytics.eventPerformance.0.name', 'Galaxy Summit')
            ->where('analytics.eventPerformance.0.registrations', 2)
            ->where('analytics.eventPerformance.0.attendees', 1)
            ->where('analytics.eventPerformance.0.attendanceRate', 50)
            ->where('analytics.trendPoints.0.month', '2026-09')
            ->where('analytics.trendPoints.0.count', 1)
            ->where('analytics.trendPoints.1.month', '2026-10')
            ->where('analytics.trendPoints.1.count', 2));
});

test('admin dashboard analytics apply date and event filters to totals and attendance trends', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $participant = User::factory()->create(['role' => 'participant']);
    $event = Event::factory()->create([
        'title' => 'Filtered Event',
        'status' => 'published',
        'event_date' => '2026-11-10 09:00:00',
    ]);
    $otherEvent = Event::factory()->create([
        'title' => 'Other Event',
        'status' => 'published',
        'event_date' => '2026-11-11 09:00:00',
    ]);

    createAnalyticsRegistration($event, $participant, 'attended', '2026-10-05 10:00:00', 'EVT-2026-C00001');
    createAnalyticsRegistration($otherEvent, User::factory()->create(['role' => 'participant']), 'attended', '2026-10-06 10:00:00', 'EVT-2026-D00001');

    $this->actingAs($admin)
        ->get(route('admin.dashboard', [
            'start_date' => '2026-10-01',
            'end_date' => '2026-10-31',
            'event_id' => $event->id,
            'trend' => 'attendance',
        ]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('analytics.filters.eventId', $event->id)
            ->where('analytics.filters.trend', 'attendance')
            ->where('analytics.metrics.totalRegistrations', 1)
            ->where('analytics.metrics.uniqueAttendees', 1)
            ->where('analytics.metrics.attendanceRate', 100)
            ->where('analytics.metrics.publishedUpcomingEvents', 1)
            ->has('analytics.eventPerformance', 1)
            ->where('analytics.trendPoints.0.count', 1));
});

test('admin dashboard analytics return zero values and empty rankings when filters have no valid registrations', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $event = Event::factory()->create([
        'status' => 'published',
        'event_date' => '2026-11-10 09:00:00',
    ]);

    $this->actingAs($admin)
        ->get(route('admin.dashboard', [
            'start_date' => '2026-10-01',
            'end_date' => '2026-10-31',
            'event_id' => $event->id,
        ]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('analytics.metrics.totalRegistrations', 0)
            ->where('analytics.metrics.uniqueAttendees', 0)
            ->where('analytics.metrics.attendanceRate', 0)
            ->has('analytics.eventPerformance', 0)
            ->where('analytics.trendPoints.0.count', 0));
});

test('participants and guests cannot access admin dashboard analytics', function () {
    $this->get(route('admin.dashboard'))->assertRedirect(route('login'));

    $participant = User::factory()->create(['role' => 'participant']);

    $this->actingAs($participant)
        ->get(route('admin.dashboard'))
        ->assertRedirect(route('participant.dashboard'));
});

test('admin dashboard analytics reject invalid date and trend filters', function (array $filters, string $errorKey) {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get(route('admin.dashboard', $filters))
        ->assertSessionHasErrors($errorKey);
})->with([
    'reversed date range' => [
        ['start_date' => '2026-10-02', 'end_date' => '2026-10-01'],
        'end_date',
    ],
    'unsupported trend' => [
        ['trend' => 'revenue'],
        'trend',
    ],
]);
