<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Event;
use App\Models\EventRegistration;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class AttendanceController extends Controller
{
    protected function authorizeManageAttendance(Request $request): void
    {
        $user = $request->user();
        $isAuthorized = $user && (
            $user->isAdmin() ||
            $user->can('manage attendance')
        );

        abort_unless($isAuthorized, 403, 'Unauthorized to manage event attendance.');
    }

    public function index(Request $request): Response
    {
        $this->authorizeManageAttendance($request);

        $query = Event::with(['registrations.user']);

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->where('title', 'like', "%{$search}%");
        }

        $events = $query->latest('event_date')->paginate(10)->withQueryString();

        return Inertia::render('admin/attendance/index', [
            'events' => $events,
            'filters' => $request->only(['search']),
        ]);
    }

    public function update(Request $request, EventRegistration $registration): RedirectResponse
    {
        $this->authorizeManageAttendance($request);

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['registered', 'attended', 'cancelled'])],
        ]);

        $newStatus = $validated['status'];
        $currentStatus = $registration->status;

        // Prevent duplicate attendance markings
        if ($newStatus === $currentStatus) {
            $statusLabel = $newStatus === 'attended' ? 'present' : ($newStatus === 'cancelled' ? 'absent' : 'registered');

            return back()->with('info', "Participant attendance is already marked as {$statusLabel}.");
        }

        $event = $registration->event;

        // An unpublished draft event cannot have attendance taken
        if ($event->status === 'draft') {
            return back()->withErrors(['status' => 'Cannot record attendance for an unpublished draft event.']);
        }

        // If transitioning from cancelled/absent to attended/present, ensure event is not full
        if ($currentStatus === 'cancelled' && $newStatus === 'attended' && $event->isFull()) {
            return back()->withErrors(['status' => 'Cannot mark attendance: the event capacity is full.']);
        }

        $registration->update(['status' => $newStatus]);

        $statusLabel = $newStatus === 'attended' ? 'present' : ($newStatus === 'cancelled' ? 'absent' : 'pending');

        ActivityLog::record(
            'Attendance Marked',
            "Marked attendance as '{$statusLabel}' for participant {$registration->user?->name} in event '{$event->title}'.",
            $request->user()
        );

        return back()->with('success', "Attendance marked as {$statusLabel} successfully.");
    }
}
