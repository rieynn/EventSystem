<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ActivityLogController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $isAuthorized = $user && (
            $user->isSuperAdmin() ||
            $user->can('view activity logs') ||
            $user->can('manage activity logs')
        );

        abort_unless($isAuthorized, 403, 'Unauthorized to view system activity logs.');

        $query = ActivityLog::with('user');

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('action', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('user_name', 'like', "%{$search}%")
                    ->orWhereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    });
            });
        }

        $logs = $query->latest()
            ->paginate(15)
            ->withQueryString();

        $logs->through(function (ActivityLog $log) {
            return [
                'id' => $log->id,
                'action' => $log->action,
                'description' => $log->description,
                'user' => $log->user?->name ?? $log->user_name ?? 'System',
                'created_at' => $log->created_at?->toIso8601String() ?? now()->toIso8601String(),
            ];
        });

        return Inertia::render('admin/activity-logs/index', [
            'logs' => $logs,
            'filters' => $request->only(['search']),
        ]);
    }
}
