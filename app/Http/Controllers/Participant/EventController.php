<?php

namespace App\Http\Controllers\Participant;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('view published events') || $user->can('view events') || $user->isParticipant()),
            403,
            'Unauthorized to browse published events.'
        );

        $query = Event::where('status', 'published');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            });
        }

        if ($category = $request->input('category')) {
            $query->where('category', $category);
        }

        $events = $query->latest('event_date')
            ->paginate(12)
            ->withQueryString();

        // Transform collection to include registration state for current user
        $events->getCollection()->transform(function ($event) use ($user) {
            $event->is_registered = $event->isRegisteredBy($user);

            return $event;
        });

        $categories = Event::where('status', 'published')
            ->distinct()
            ->pluck('category')
            ->filter()
            ->values();

        return Inertia::render('participant/events/index', [
            'events' => $events,
            'categories' => $categories,
            'filters' => $request->only(['search', 'category']),
        ]);
    }

    public function show(Event $event, Request $request): Response
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('view published events') || $user->can('view events') || $user->isParticipant()),
            403,
            'Unauthorized to view this published event.'
        );

        Gate::authorize('view', $event);
        $event->load('creator');
        $event->is_registered = $event->isRegisteredBy($user);

        $registration = $user ? EventRegistration::where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->first() : null;

        return Inertia::render('participant/events/show', [
            'event' => $event,
            'registration' => $registration,
        ]);
    }

    public function register(Request $request, Event $event): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('register for events') || $user->isParticipant()),
            403,
            'Unauthorized to register for events.'
        );

        // 1. Check user status
        if ($user->status === 'suspended') {
            return back()->withErrors(['error' => 'Your account is suspended. You cannot register for events.']);
        }

        // 2. Check system settings: allow_registrations
        $allowRegistrations = Setting::get('allow_registrations', '1');
        if ($allowRegistrations === '0' || $allowRegistrations === 'false') {
            return back()->withErrors(['error' => 'Event registrations are currently paused by the system administrator.']);
        }

        // 3. Check event status
        if ($event->status !== 'published') {
            return back()->withErrors(['error' => 'This event is not open for registration.']);
        }

        // 4. Check duplicate registration
        if ($event->isRegisteredBy($user)) {
            return back()->withErrors(['error' => 'You are already registered for this event.']);
        }

        // 5. Check user ticket limit from system settings
        $maxTickets = (int) Setting::get('max_tickets_per_user', '5');
        $userActiveRegCount = EventRegistration::where('user_id', $user->id)
            ->where('status', '!=', 'cancelled')
            ->count();

        if ($userActiveRegCount >= $maxTickets) {
            return back()->withErrors(['error' => "You have reached the maximum allowed registrations ({$maxTickets}) across the platform."]);
        }

        // 6. Check event capacity
        if ($event->isFull()) {
            return back()->withErrors(['error' => 'Sorry, this event has reached its maximum capacity.']);
        }

        $registration = EventRegistration::create([
            'event_id' => $event->id,
            'user_id' => $user->id,
            'status' => 'registered',
            'ticket_code' => EventRegistration::generateTicketCode(),
            'registered_at' => now(),
        ]);

        ActivityLog::record(
            'Event Registration',
            "Participant {$user->name} registered for event '{$event->title}' (#{$registration->ticket_code}).",
            $user
        );

        return back()->with('success', 'Successfully registered for the event!');
    }

    public function cancelRegistration(Request $request, Event $event): RedirectResponse
    {
        $user = $request->user();
        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('cancel own registration') || $user->isParticipant()),
            403,
            'Unauthorized to cancel event registration.'
        );

        $registration = EventRegistration::where('event_id', $event->id)
            ->where('user_id', $user->id)
            ->first();

        if (! $registration) {
            return back()->withErrors(['error' => 'Registration not found.']);
        }

        Gate::authorize('delete', $registration);

        $ticketCode = $registration->ticket_code;
        $registration->delete();

        ActivityLog::record(
            'Registration Cancelled',
            "Participant {$user->name} cancelled registration for event '{$event->title}' (#{$ticketCode}).",
            $user
        );

        return back()->with('success', 'Your registration has been cancelled.');
    }
}
