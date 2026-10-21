<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $filters = $request->validate([
            'start_date' => ['nullable', 'date_format:Y-m-d'],
            'end_date' => ['nullable', 'date_format:Y-m-d'],
            'event_id' => ['nullable', 'integer', Rule::exists('events', 'id')],
            'trend' => ['nullable', Rule::in(['registrations', 'attendance'])],
        ]);

        $startDate = CarbonImmutable::parse(
            $filters['start_date'] ?? now()->subMonths(11)->startOfMonth()->toDateString()
        )->startOfDay();
        $endDate = CarbonImmutable::parse($filters['end_date'] ?? now()->toDateString())->endOfDay();
        $eventId = isset($filters['event_id']) ? (int) $filters['event_id'] : null;
        $trend = $filters['trend'] ?? 'registrations';

        if ($startDate->greaterThan($endDate)) {
            throw ValidationException::withMessages([
                'end_date' => 'The end date must be the same as or later than the start date.',
            ]);
        }

        if ($startDate->addYears(5)->startOfDay()->lessThan($endDate->startOfDay())) {
            throw ValidationException::withMessages([
                'end_date' => 'Choose a date range no longer than five years.',
            ]);
        }

        $validRegistrationStatuses = ['registered', 'attended'];
        $registrationQuery = EventRegistration::query()
            ->whereIn('status', $validRegistrationStatuses)
            ->whereBetween('created_at', [$startDate, $endDate]);

        if ($eventId !== null) {
            $registrationQuery->where('event_id', $eventId);
        }

        $totalRegistrations = (clone $registrationQuery)->count();
        $attendanceRecords = (clone $registrationQuery)->where('status', 'attended')->count();
        $uniqueAttendees = (clone $registrationQuery)
            ->where('status', 'attended')
            ->distinct()
            ->count('user_id');

        $publishedUpcomingEventsQuery = Event::query()
            ->where('status', 'published')
            ->where('event_date', '>=', now()->startOfDay());

        if ($eventId !== null) {
            $publishedUpcomingEventsQuery->whereKey($eventId);
        }

        $eventPerformance = Event::query()
            ->select(['id', 'title'])
            ->whereHas('registrations', function (Builder $query) use ($validRegistrationStatuses, $startDate, $endDate): void {
                $query->whereIn('status', $validRegistrationStatuses)
                    ->whereBetween('event_registrations.created_at', [$startDate, $endDate]);
            })
            ->withCount([
                'registrations as valid_registrations_count' => function (Builder $query) use ($validRegistrationStatuses, $startDate, $endDate): void {
                    $query->whereIn('status', $validRegistrationStatuses)
                        ->whereBetween('event_registrations.created_at', [$startDate, $endDate]);
                },
                'registrations as attended_registrations_count' => function (Builder $query) use ($startDate, $endDate): void {
                    $query->where('status', 'attended')
                        ->whereBetween('event_registrations.created_at', [$startDate, $endDate]);
                },
            ])
            ->when($eventId !== null, fn (Builder $query) => $query->whereKey($eventId))
            ->orderByDesc('valid_registrations_count')
            ->orderBy('title')
            ->limit(10)
            ->get()
            ->map(function (Event $event): array {
                $registrations = (int) $event->valid_registrations_count;
                $attendees = (int) $event->attended_registrations_count;

                return [
                    'id' => $event->id,
                    'name' => $event->title,
                    'registrations' => $registrations,
                    'attendees' => $attendees,
                    'attendanceRate' => $registrations === 0
                        ? 0
                        : round(($attendees / $registrations) * 100, 1),
                ];
            })
            ->values();

        $monthExpression = match (DB::connection()->getDriverName()) {
            'sqlite' => "strftime('%Y-%m', event_registrations.created_at)",
            'mysql', 'mariadb' => "DATE_FORMAT(event_registrations.created_at, '%Y-%m')",
            'pgsql' => "TO_CHAR(event_registrations.created_at, 'YYYY-MM')",
            'sqlsrv' => "FORMAT(event_registrations.created_at, 'yyyy-MM')",
            default => throw new \RuntimeException('Unsupported database driver for dashboard analytics.'),
        };

        $trendQuery = EventRegistration::query()
            ->selectRaw("{$monthExpression} as month")
            ->selectRaw('COUNT(*) as total')
            ->whereBetween('event_registrations.created_at', [$startDate, $endDate])
            ->whereIn(
                'status',
                $trend === 'attendance' ? ['attended'] : $validRegistrationStatuses
            )
            ->when($eventId !== null, fn (Builder $query) => $query->where('event_id', $eventId))
            ->groupBy('month')
            ->orderBy('month')
            ->get()
            ->keyBy('month');

        $trendPoints = collect();

        for ($month = $startDate->startOfMonth(); $month->lessThanOrEqualTo($endDate->startOfMonth()); $month = $month->addMonth()) {
            $monthKey = $month->format('Y-m');

            $trendPoints->push([
                'month' => $monthKey,
                'label' => $month->format('M Y'),
                'count' => (int) ($trendQuery->get($monthKey)?->total ?? 0),
            ]);
        }

        $eventsForFilter = Event::query()
            ->select(['id', 'title'])
            ->orderBy('title')
            ->get()
            ->map(fn (Event $event): array => ['id' => $event->id, 'name' => $event->title]);

        $user = $request->user();
        $isSuperAdmin = $user && ($user->hasRole('super-admin') || $user->role === 'super-admin');

        $totalSuperAdmins = User::where('role', 'super-admin')
            ->orWhereHas('roles', fn ($q) => $q->where('name', 'super-admin'))
            ->distinct()
            ->count();

        $totalAdmins = User::where('role', 'admin')
            ->orWhereHas('roles', fn ($q) => $q->where('name', 'admin'))
            ->distinct()
            ->count();

        $totalParticipants = User::where('role', 'participant')
            ->orWhereHas('roles', fn ($q) => $q->where('name', 'participant'))
            ->distinct()
            ->count();

        $metrics = [
            'totalUsers' => User::count(),
            'totalAdminUsers' => $totalAdmins,
            'totalSuperAdminUsers' => $totalSuperAdmins,
            'totalParticipantUsers' => $totalParticipants,
            'totalEvents' => Event::count(),
            'publishedEvents' => Event::where('status', 'published')->count(),
            'completedEvents' => Event::where('status', 'completed')->count(),
            'totalRegistrations' => EventRegistration::where('status', '!=', 'cancelled')->count(),
            'totalAttended' => EventRegistration::where('status', 'attended')->count(),
            'pendingActions' => Event::where('status', 'draft')->count(),
            'isSuperAdmin' => $isSuperAdmin,
        ];

        $recentEvents = Event::with('creator')
            ->latest()
            ->take(5)
            ->get();

        $recentRegistrations = EventRegistration::with(['user', 'event'])
            ->latest()
            ->take(5)
            ->get();

        return Inertia::render('admin/dashboard', [
            'metrics' => $metrics,
            'recentEvents' => $recentEvents,
            'recentRegistrations' => $recentRegistrations,
            'analytics' => [
                'filters' => [
                    'startDate' => $startDate->toDateString(),
                    'endDate' => $endDate->toDateString(),
                    'eventId' => $eventId,
                    'trend' => $trend,
                ],
                'events' => $eventsForFilter,
                'metrics' => [
                    'totalRegistrations' => $totalRegistrations,
                    'uniqueAttendees' => $uniqueAttendees,
                    'attendanceRecords' => $attendanceRecords,
                    'publishedUpcomingEvents' => $publishedUpcomingEventsQuery->count(),
                    'attendanceRate' => $totalRegistrations === 0
                        ? 0
                        : round(($attendanceRecords / $totalRegistrations) * 100, 1),
                ],
                'eventPerformance' => $eventPerformance,
                'trendPoints' => $trendPoints,
            ],
        ]);
    }
}
