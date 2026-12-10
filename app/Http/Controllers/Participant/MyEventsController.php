<?php

namespace App\Http\Controllers\Participant;

use App\Http\Controllers\Controller;
use App\Models\EventRegistration;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class MyEventsController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $tab = $request->query('tab') ?? $request->query('view');

        if ($tab === 'tickets') {
            abort_unless(
                $user && ($user->isSuperAdmin() || $user->can('view own tickets') || $user->isParticipant()),
                403,
                'Unauthorized to view event tickets.'
            );
        } elseif ($tab === 'attendance') {
            abort_unless(
                $user && ($user->isSuperAdmin() || $user->can('view own attendance') || $user->isParticipant()),
                403,
                'Unauthorized to view event attendance records.'
            );
        } else {
            abort_unless(
                $user && ($user->isSuperAdmin() || $user->can('view own registrations') || $user->can('view own tickets') || $user->can('view own attendance') || $user->isParticipant()),
                403,
                'Unauthorized to view event registrations.'
            );
        }

        $query = EventRegistration::with('event.creator')
            ->where('user_id', $user->id);

        if ($tab === 'attendance') {
            // For attendance view, prioritize registrations with attendance statuses
            $query->orderByRaw("CASE WHEN status = 'attended' THEN 1 WHEN status = 'cancelled' THEN 2 ELSE 3 END");
        }

        if ($search = $request->input('search')) {
            $query->whereHas('event', function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        $registrations = $query->latest('registered_at')
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('participant/my-events/index', [
            'registrations' => $registrations,
            'filters' => $request->only(['search', 'tab', 'view']),
        ]);
    }
}
