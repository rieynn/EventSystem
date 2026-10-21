<?php

namespace App\Http\Controllers\Participant;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventRegistration;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

        // My registered events count
        $myRegistrationsCount = EventRegistration::where('user_id', $user->id)
            ->where('status', '!=', 'cancelled')
            ->count();

        // My upcoming registered events
        $myUpcomingRegistrations = EventRegistration::with('event')
            ->where('user_id', $user->id)
            ->where('status', '!=', 'cancelled')
            ->whereHas('event', function ($q) {
                $q->where('event_date', '>=', now()->startOfDay());
            })
            ->latest()
            ->take(3)
            ->get();

        // Featured published events
        $featuredEvents = Event::where('status', 'published')
            ->where('event_date', '>=', now())
            ->latest()
            ->take(4)
            ->get()
            ->map(function ($event) use ($user) {
                $event->is_registered = $event->isRegisteredBy($user);

                return $event;
            });

        return Inertia::render('participant/dashboard', [
            'myRegistrationsCount' => $myRegistrationsCount,
            'myUpcomingRegistrations' => $myUpcomingRegistrations,
            'featuredEvents' => $featuredEvents,
        ]);
    }
}
