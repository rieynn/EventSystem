<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Event;
use App\Models\EventRegistration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AttendanceController extends Controller
{
    protected function authorizeManageAttendance(Request $request): void
    {
        $user = $request->user();
        $isAuthorized = $user && (
            $user->isSuperAdmin() ||
            $user->can('view attendance') ||
            $user->can('mark attendance') ||
            $user->can('edit attendance') ||
            $user->can('manage attendance')
        );

        abort_unless($isAuthorized, 403, 'Unauthorized to access event attendance.');
    }

    public function index(Request $request): Response|StreamedResponse
    {
        $user = $request->user();
        $permissionsSeeded = Permission::where('name', 'view attendance')->exists();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('view attendance') || $user->can('manage attendance') || ($user->isAdmin() && ! $permissionsSeeded)),
            403,
            'Unauthorized to view event attendance.'
        );

        if ($request->query('export') === 'csv') {
            return $this->export($request);
        }

        $query = Event::with(['registrations.user']);

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            });
        }

        if ($request->filled('event_id') && $request->input('event_id') !== 'all') {
            $query->whereKey($request->input('event_id'));
        }

        if ($request->filled('date')) {
            $query->whereDate('event_date', $request->input('date'));
        }

        if ($request->filled('date_from')) {
            $query->whereDate('event_date', '>=', $request->input('date_from'));
        }

        if ($request->filled('date_to')) {
            $query->whereDate('event_date', '<=', $request->input('date_to'));
        }

        $events = $query->latest('event_date')->paginate(10)->withQueryString();

        $eventIds = $events->pluck('id')->filter()->values();

        // Calculate attendance metrics from the database without double-counting duplicate user registrations
        $statsByEvent = EventRegistration::query()
            ->whereIn('event_id', $eventIds)
            ->whereNotNull('user_id')
            ->select('event_id')
            ->selectRaw("
                COUNT(DISTINCT user_id) as registered_count,
                COUNT(DISTINCT CASE WHEN status = 'attended' THEN user_id END) as present_count,
                COUNT(DISTINCT CASE WHEN status = 'cancelled' AND user_id NOT IN (
                    SELECT er_sub.user_id FROM event_registrations er_sub WHERE er_sub.event_id = event_registrations.event_id AND er_sub.status = 'attended'
                ) THEN user_id END) as absent_count,
                COUNT(DISTINCT CASE WHEN status NOT IN ('attended', 'cancelled') AND user_id NOT IN (
                    SELECT er_sub.user_id FROM event_registrations er_sub WHERE er_sub.event_id = event_registrations.event_id AND er_sub.status IN ('attended', 'cancelled')
                ) THEN user_id END) as not_marked_count
            ")
            ->groupBy('event_id')
            ->get()
            ->keyBy('event_id');

        $events->getCollection()->transform(function (Event $event) use ($statsByEvent) {
            $stats = $statsByEvent->get($event->id);
            $registered = (int) ($stats->registered_count ?? 0);
            $present = (int) ($stats->present_count ?? 0);
            $absent = (int) ($stats->absent_count ?? 0);
            $notMarked = (int) ($stats->not_marked_count ?? 0);
            $rate = $registered > 0 ? round(($present / $registered) * 100, 1) : 0.0;

            $event->registered_participants_count = $registered;
            $event->present_count = $present;
            $event->absent_count = $absent;
            $event->not_marked_count = $notMarked;
            $event->attendance_rate = $rate;

            return $event;
        });

        // Compute overall summary stats across filtered events
        $allFilteredEventIds = (clone $query)->pluck('id');
        $overallStats = EventRegistration::query()
            ->whereIn('event_id', $allFilteredEventIds)
            ->whereNotNull('user_id')
            ->selectRaw("
                COUNT(DISTINCT user_id) as total_registered,
                COUNT(DISTINCT CASE WHEN status = 'attended' THEN user_id END) as total_present,
                COUNT(DISTINCT CASE WHEN status = 'cancelled' AND user_id NOT IN (
                    SELECT er_sub.user_id FROM event_registrations er_sub WHERE er_sub.event_id = event_registrations.event_id AND er_sub.status = 'attended'
                ) THEN user_id END) as total_absent,
                COUNT(DISTINCT CASE WHEN status NOT IN ('attended', 'cancelled') AND user_id NOT IN (
                    SELECT er_sub.user_id FROM event_registrations er_sub WHERE er_sub.event_id = event_registrations.event_id AND er_sub.status IN ('attended', 'cancelled')
                ) THEN user_id END) as total_not_marked
            ")
            ->first();

        $totalRegistered = (int) ($overallStats->total_registered ?? 0);
        $totalPresent = (int) ($overallStats->total_present ?? 0);
        $totalAbsent = (int) ($overallStats->total_absent ?? 0);
        $totalNotMarked = (int) ($overallStats->total_not_marked ?? 0);
        $overallRate = $totalRegistered > 0 ? round(($totalPresent / $totalRegistered) * 100, 1) : 0.0;

        $allEvents = Event::select('id', 'title')->orderBy('title')->get();

        return Inertia::render('admin/attendance/index', [
            'events' => $events,
            'allEvents' => $allEvents,
            'filters' => $request->only(['search', 'event_id', 'date', 'date_from', 'date_to']),
            'summary' => [
                'total_events' => $events->total(),
                'total_registered' => $totalRegistered,
                'total_present' => $totalPresent,
                'total_absent' => $totalAbsent,
                'total_not_marked' => $totalNotMarked,
                'overall_attendance_rate' => $overallRate,
            ],
        ]);
    }

    public function update(Request $request, EventRegistration $registration): RedirectResponse
    {
        $user = $request->user();
        $permissionsSeeded = Permission::where('name', 'mark attendance')->exists();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('mark attendance') || $user->can('edit attendance') || $user->can('manage attendance') || ($user->isAdmin() && ! $permissionsSeeded)),
            403,
            'Unauthorized to mark or edit event attendance.'
        );

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['registered', 'attended', 'cancelled', 'present', 'absent', 'not_marked'])],
            'event_id' => ['nullable', 'integer', 'exists:events,id'],
        ]);

        // Normalize status aliases
        $newStatus = match ($validated['status']) {
            'present' => 'attended',
            'absent' => 'cancelled',
            'not_marked' => 'registered',
            default => $validated['status'],
        };

        // Server-side validation: ensure registration belongs to the specified event
        if ($request->filled('event_id') && (int) $request->input('event_id') !== $registration->event_id) {
            throw ValidationException::withMessages([
                'event_id' => 'Participant is not registered for the specified event.',
            ]);
        }

        $event = $registration->event;

        if (! $event) {
            return back()->withErrors(['event' => 'The associated event was not found.']);
        }

        // An unpublished draft event cannot have attendance taken
        if ($event->status === 'draft') {
            return back()->withErrors(['status' => 'Cannot record attendance for an unpublished draft event.']);
        }

        $currentStatus = $registration->status;

        // Prevent duplicate attendance markings
        if ($newStatus === $currentStatus) {
            $statusLabel = $newStatus === 'attended' ? 'present' : ($newStatus === 'cancelled' ? 'absent' : 'registered');

            return back()->with('info', "Participant attendance is already marked as {$statusLabel}.");
        }

        // If transitioning from cancelled/absent to attended/present, ensure event capacity is not exceeded
        if ($currentStatus === 'cancelled' && $newStatus === 'attended' && $event->isFull()) {
            return back()->withErrors(['status' => 'Cannot mark attendance: the event capacity is full.']);
        }

        $registration->update(['status' => $newStatus]);

        $statusLabel = $newStatus === 'attended' ? 'present' : ($newStatus === 'cancelled' ? 'absent' : 'pending');

        ActivityLog::record(
            'Attendance Marked',
            "Marked attendance as '{$statusLabel}' for participant {$registration->user?->name} in event '{$event->title}'.",
            $request->user(),
            $request->ip(),
            $registration,
            [
                'event_id' => $event->id,
                'event_title' => $event->title,
                'registration_id' => $registration->id,
                'participant_id' => $registration->user_id,
                'participant_name' => $registration->user?->name,
                'previous_status' => $currentStatus,
                'new_status' => $newStatus,
                'attendance_state' => $statusLabel,
            ]
        );

        return back()->with('success', "Attendance marked as {$statusLabel} successfully.");
    }

    public function export(Request $request): StreamedResponse
    {
        $user = $request->user();
        $permissionsSeeded = Permission::where('name', 'export reports')->exists();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('export reports') || $user->can('view attendance') || $user->can('manage attendance') || ($user->isAdmin() && ! $permissionsSeeded)),
            403,
            'Unauthorized to export attendance records.'
        );

        $query = EventRegistration::query()
            ->with(['event', 'user'])
            ->whereHas('event', function ($q) use ($request) {
                if ($request->filled('search')) {
                    $search = $request->input('search');
                    $q->where(function ($sq) use ($search) {
                        $sq->where('title', 'like', "%{$search}%")
                            ->orWhere('location', 'like', "%{$search}%");
                    });
                }

                if ($request->filled('event_id') && $request->input('event_id') !== 'all') {
                    $q->whereKey($request->input('event_id'));
                }

                if ($request->filled('date')) {
                    $q->whereDate('event_date', $request->input('date'));
                }

                if ($request->filled('date_from')) {
                    $q->whereDate('event_date', '>=', $request->input('date_from'));
                }

                if ($request->filled('date_to')) {
                    $q->whereDate('event_date', '<=', $request->input('date_to'));
                }
            });

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $status = match ($request->input('status')) {
                'present' => 'attended',
                'absent' => 'cancelled',
                'not_marked' => 'registered',
                default => $request->input('status'),
            };
            $query->where('status', $status);
        }

        $fileName = 'attendance_records_'.now()->format('Ymd_His').'.csv';

        return response()->streamDownload(function () use ($query) {
            $handle = fopen('php://output', 'w');

            // UTF-8 BOM for Microsoft Excel compatibility
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, [
                'Event ID',
                'Event Title',
                'Event Date',
                'Location',
                'Participant Name',
                'Participant Email',
                'Ticket Code',
                'Attendance Status',
                'Raw Status',
                'Registered At',
                'Last Updated At',
            ]);

            $query->orderBy('event_id')->orderBy('registered_at')->chunk(200, function ($registrations) use ($handle) {
                foreach ($registrations as $reg) {
                    $attendanceState = match ($reg->status) {
                        'attended' => 'Present',
                        'cancelled' => 'Absent',
                        default => 'Not Marked',
                    };

                    fputcsv($handle, [
                        $this->sanitizeCsvCell($reg->event_id),
                        $this->sanitizeCsvCell($reg->event?->title ?? 'Unknown Event'),
                        $this->sanitizeCsvCell($reg->event?->event_date?->format('Y-m-d H:i:s') ?? ''),
                        $this->sanitizeCsvCell($reg->event?->location ?? ''),
                        $this->sanitizeCsvCell($reg->user?->name ?? 'Unknown Participant'),
                        $this->sanitizeCsvCell($reg->user?->email ?? ''),
                        $this->sanitizeCsvCell($reg->ticket_code),
                        $this->sanitizeCsvCell($attendanceState),
                        $this->sanitizeCsvCell($reg->status),
                        $this->sanitizeCsvCell($reg->registered_at?->format('Y-m-d H:i:s') ?? ''),
                        $this->sanitizeCsvCell($reg->updated_at?->format('Y-m-d H:i:s') ?? ''),
                    ]);
                }
            });

            fclose($handle);
        }, $fileName, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }

    /**
     * Safely sanitize cell values against CSV formula injection (OWASP CSV Injection).
     */
    protected function sanitizeCsvCell(mixed $value): string
    {
        $str = (string) ($value ?? '');

        if ($str !== '' && in_array($str[0], ['=', '+', '-', '@', "\t", "\r"], true)) {
            return "'".$str;
        }

        return $str;
    }
}
