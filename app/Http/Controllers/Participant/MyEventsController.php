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

        $query = EventRegistration::with('event.creator')
            ->where('user_id', $user->id);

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
            'filters' => $request->only(['search']),
        ]);
    }
}
