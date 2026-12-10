<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Symfony\Component\HttpFoundation\StreamedResponse;

class ReportController extends Controller
{
    public function __invoke(Request $request)
    {
        $user = $request->user();
        $exportType = $request->query('export');

        if ($exportType) {
            abort_unless(
                $user && ($user->isSuperAdmin() || $user->can('export reports') || $user->can('manage reports')),
                403,
                'Unauthorized to export reports.'
            );

            return $this->exportReport($exportType);
        }

        abort_unless(
            $user && ($user->isSuperAdmin() || $user->can('view reports') || $user->can('manage reports')),
            403,
            'Unauthorized to view reports.'
        );

        $totalUsers = User::count();
        $totalEvents = Event::count();
        $totalRegistrations = EventRegistration::where('status', '!=', 'cancelled')->count();

        // Category breakdown
        $eventsByCategory = Event::select('category', DB::raw('count(*) as count'))
            ->groupBy('category')
            ->get();

        // Event Status breakdown
        $eventsByStatus = Event::select('status', DB::raw('count(*) as count'))
            ->groupBy('status')
            ->get();

        // Top Events by Registrations
        $topEvents = Event::withCount(['registrations' => function ($q) {
            $q->where('status', '!=', 'cancelled');
        }])
            ->orderBy('registrations_count', 'desc')
            ->take(5)
            ->get();

        return Inertia::render('admin/reports/index', [
            'metrics' => [
                'totalUsers' => $totalUsers,
                'totalEvents' => $totalEvents,
                'totalRegistrations' => $totalRegistrations,
            ],
            'eventsByCategory' => $eventsByCategory,
            'eventsByStatus' => $eventsByStatus,
            'topEvents' => $topEvents,
        ]);
    }

    private function exportReport(string $type): StreamedResponse
    {
        $fileName = "{$type}_report_".now()->format('Ymd_His').'.csv';

        return response()->streamDownload(function () use ($type) {
            $file = fopen('php://output', 'w');

            if ($type === 'events') {
                fputcsv($file, ['ID', 'Title', 'Category', 'Status', 'Date', 'Capacity', 'Registered']);
                Event::withCount(['registrations' => fn ($q) => $q->where('status', '!=', 'cancelled')])
                    ->chunk(100, function ($events) use ($file) {
                        foreach ($events as $event) {
                            fputcsv($file, [
                                $event->id,
                                $event->title,
                                $event->category,
                                $event->status,
                                $event->event_date,
                                $event->capacity,
                                $event->registrations_count,
                            ]);
                        }
                    });
            } elseif ($type === 'users') {
                fputcsv($file, ['ID', 'Name', 'Email', 'Role', 'Status', 'Joined Date']);
                User::chunk(100, function ($users) use ($file) {
                    foreach ($users as $user) {
                        fputcsv($file, [
                            $user->id,
                            $user->name,
                            $user->email,
                            $user->role,
                            $user->status,
                            $user->created_at->format('Y-m-d H:i:s'),
                        ]);
                    }
                });
            } elseif ($type === 'attendance') {
                fputcsv($file, ['Event ID', 'Event Title', 'User Name', 'User Email', 'Status', 'Registered At']);
                EventRegistration::with(['event', 'user'])->chunk(100, function ($registrations) use ($file) {
                    foreach ($registrations as $reg) {
                        fputcsv($file, [
                            $reg->event_id,
                            $reg->event->title ?? 'Unknown',
                            $reg->user->name ?? 'Unknown',
                            $reg->user->email ?? 'Unknown',
                            $reg->status,
                            $reg->registered_at,
                        ]);
                    }
                });
            }

            fclose($file);
        }, $fileName, [
            'Content-Type' => 'text/csv',
            'Cache-Control' => 'no-cache, no-store, must-revalidate',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }
}
