<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Event;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class EventController extends Controller
{
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Event::class);

        $query = Event::query();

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

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        $events = $query->with(['creator', 'registrations.user'])
            ->latest()
            ->paginate(10)
            ->withQueryString();

        $categories = Event::distinct()->pluck('category')->filter()->values();

        return Inertia::render('admin/events/index', [
            'events' => $events,
            'categories' => $categories,
            'filters' => $request->only(['search', 'category', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', Event::class);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category' => ['required', 'string', 'max:100'],
            'location' => ['required', 'string', 'max:255'],
            'event_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:event_date'],
            'capacity' => ['required', 'integer', 'min:1'],
            'status' => ['required', 'string', Rule::in(['draft', 'published', 'cancelled', 'completed'])],
            'image_url' => ['nullable', 'url', 'max:500'],
        ]);

        $validated['created_by'] = $request->user()->id;

        if ($validated['status'] === 'published') {
            Gate::authorize('publish', Event::class);
        }

        $event = Event::create($validated);

        ActivityLog::record(
            'Event Created',
            "Created event '{$event->title}'.",
            $request->user(),
            null,
            $event,
            [
                'event_id' => $event->id,
                'title' => $event->title,
                'category' => $event->category,
                'capacity' => $event->capacity,
                'status' => $event->status,
                'location' => $event->location,
            ]
        );

        return back()->with('success', 'Event created successfully.');
    }

    public function update(Request $request, Event $event): RedirectResponse
    {
        Gate::authorize('update', $event);

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'category' => ['required', 'string', 'max:100'],
            'location' => ['required', 'string', 'max:255'],
            'event_date' => ['required', 'date'],
            'end_date' => ['nullable', 'date', 'after_or_equal:event_date'],
            'capacity' => ['required', 'integer', 'min:1'],
            'status' => ['required', 'string', Rule::in(['draft', 'published', 'cancelled', 'completed'])],
            'image_url' => ['nullable', 'url', 'max:500'],
        ]);

        if ($validated['status'] === 'published' && $event->status !== 'published') {
            Gate::authorize('publish', Event::class);
        }

        $trackedKeys = ['title', 'description', 'category', 'location', 'capacity', 'status'];
        $oldValues = [];
        $changes = [];

        foreach ($trackedKeys as $key) {
            $oldValues[$key] = $event->{$key};
        }

        $event->update($validated);

        foreach ($trackedKeys as $key) {
            if ($oldValues[$key] != $event->{$key}) {
                $changes[$key] = [
                    'old' => $oldValues[$key],
                    'new' => $event->{$key},
                ];
            }
        }

        $description = "Updated event '{$event->title}'.";
        if (isset($changes['status'])) {
            $description = "Changed status of event '{$event->title}' from {$changes['status']['old']} to {$changes['status']['new']}.";
        } elseif (isset($changes['capacity'])) {
            $description = "Updated capacity of event '{$event->title}' from {$changes['capacity']['old']} to {$changes['capacity']['new']}.";
        }

        ActivityLog::record(
            'Event Updated',
            $description,
            $request->user(),
            null,
            $event,
            [
                'event_id' => $event->id,
                'title' => $event->title,
                'changes' => $changes,
            ]
        );

        return back()->with('success', 'Event updated successfully.');
    }

    public function history(Event $event): JsonResponse
    {
        Gate::authorize('view', $event);

        $history = ActivityLog::where(function ($q) use ($event) {
            $q->where(function ($sq) use ($event) {
                $sq->where('subject_type', Event::class)
                    ->where('subject_id', $event->id);
            })->orWhere('description', 'like', "%'{$event->title}'%");
        })
            ->latest()
            ->take(50)
            ->get()
            ->map(function ($log) {
                return [
                    'id' => $log->id,
                    'action' => $log->action,
                    'description' => $log->description,
                    'actor' => $log->user_name ?? $log->user?->name ?? 'System',
                    'properties' => $log->properties,
                    'created_at' => $log->created_at?->format('Y-m-d H:i:s'),
                    'created_at_relative' => $log->created_at?->diffForHumans(),
                ];
            });

        return response()->json([
            'event' => [
                'id' => $event->id,
                'title' => $event->title,
                'status' => $event->status,
                'capacity' => $event->capacity,
            ],
            'history' => $history,
        ]);
    }

    public function destroy(Request $request, Event $event): RedirectResponse
    {
        Gate::authorize('delete', $event);

        $title = $event->title;
        $eventData = [
            'event_id' => $event->id,
            'title' => $title,
            'category' => $event->category,
        ];

        ActivityLog::record(
            'Event Deleted',
            "Deleted event '{$title}'.",
            $request->user(),
            null,
            $event,
            $eventData
        );

        $event->delete();

        return back()->with('success', 'Event deleted successfully.');
    }
}
