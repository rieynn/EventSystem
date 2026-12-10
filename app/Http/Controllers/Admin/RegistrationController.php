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
use Spatie\Permission\Models\Permission;

class RegistrationController extends Controller
{
    protected function authorizeManageRegistrations(Request $request): void
    {
        $user = $request->user();
        $isAuthorized = $user && (
            $user->isAdmin() ||
            $user->can('manage registrations')
        );

        abort_unless($isAuthorized, 403, 'Unauthorized to manage event registrations.');
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $permissionsSeeded = Permission::where('name', 'view registrations')->exists();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('view registrations') || $user->can('manage registrations') || ($user->isAdmin() && ! $permissionsSeeded)),
            403,
            'Unauthorized to view event registrations.'
        );

        $query = EventRegistration::with(['user', 'event']);

        if ($request->filled('search')) {
            $search = $request->input('search');
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($request->filled('event_id') && $request->input('event_id') !== 'all') {
            $query->where('event_id', $request->input('event_id'));
        }

        if ($request->filled('status') && $request->input('status') !== 'all') {
            $query->where('status', $request->input('status'));
        }

        $registrations = $query->latest()->paginate(15)->withQueryString();
        $events = Event::select('id', 'title')->orderBy('title')->get();

        return Inertia::render('admin/registrations/index', [
            'registrations' => $registrations,
            'events' => $events,
            'filters' => $request->only(['search', 'event_id', 'status']),
        ]);
    }

    public function update(Request $request, EventRegistration $registration): RedirectResponse
    {
        $user = $request->user();
        $permissionsSeeded = Permission::where('name', 'manage registrations')->exists();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('manage registrations') || $user->can('approve registrations') || $user->can('cancel registrations') || ($user->isAdmin() && ! $permissionsSeeded)),
            403,
            'Unauthorized to manage event registrations.'
        );

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['registered', 'attended', 'cancelled'])],
        ]);

        $newStatus = $validated['status'];
        $currentStatus = $registration->status;

        if ($newStatus === 'cancelled') {
            abort_unless(
                $user->isSuperAdmin() || $user->can('cancel registrations') || $user->can('manage registrations') || ($user->isAdmin() && ! $permissionsSeeded),
                403,
                'Unauthorized to cancel registrations.'
            );
        }

        if (in_array($newStatus, ['registered', 'attended'], true)) {
            abort_unless(
                $user->isSuperAdmin() || $user->can('approve registrations') || $user->can('manage registrations') || ($user->isAdmin() && ! $permissionsSeeded),
                403,
                'Unauthorized to approve or activate registrations.'
            );
        }

        if ($newStatus === $currentStatus) {
            return back()->with('info', "Registration status is already {$newStatus}.");
        }

        $event = $registration->event;

        // If reactivating from cancelled, check event status and capacity
        if ($currentStatus === 'cancelled' && in_array($newStatus, ['registered', 'attended'], true)) {
            if ($event->status === 'cancelled') {
                return back()->withErrors(['status' => 'Cannot reactivate registration for a cancelled event.']);
            }

            if ($event->isFull()) {
                return back()->withErrors(['status' => 'Cannot reactivate registration: the event is at full capacity.']);
            }
        }

        $registration->update(['status' => $newStatus]);

        ActivityLog::record(
            'Registration Status Updated',
            "Changed registration status for {$registration->user?->name} (#{$registration->ticket_code}) from {$currentStatus} to {$newStatus}.",
            $request->user()
        );

        return back()->with('success', "Registration status updated to {$newStatus} successfully.");
    }
}
