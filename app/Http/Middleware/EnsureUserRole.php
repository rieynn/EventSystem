<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureUserRole
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $user = $request->user();

        if (! $user) {
            return redirect()->route('login');
        }

        // If the user has any of the required roles (via Spatie or string attribute)
        foreach ($roles as $role) {
            if ($user->hasRole($role) || $user->role === $role) {
                return $next($request);
            }
        }

        // Special case: super-admin can access admin routes
        if (in_array('admin', $roles, true) && ($user->hasRole('super-admin') || $user->role === 'super-admin')) {
            return $next($request);
        }

        // Permission-based authorization: if admin route is requested, allow users with any admin/operational permission
        if (in_array('admin', $roles, true)) {
            $adminPermissions = [
                'view users', 'create users', 'edit users', 'delete users', 'approve users', 'suspend users', 'manage users',
                'view events', 'create events', 'edit events', 'delete events', 'publish events', 'manage event categories', 'manage events',
                'view registrations', 'manage registrations', 'approve registrations', 'cancel registrations',
                'view attendance', 'mark attendance', 'edit attendance', 'manage attendance',
                'view reports', 'export reports', 'manage reports',
                'view activity logs', 'manage activity logs',
                'manage roles', 'manage permissions', 'manage system settings',
            ];

            if ($user->hasAnyPermission($adminPermissions)) {
                return $next($request);
            }
        }

        // If participant route is requested, allow users with participant permissions or any admin
        if (in_array('participant', $roles, true)) {
            $participantPermissions = [
                'view published events', 'register for events', 'view own registrations',
                'cancel own registration', 'view own tickets', 'manage own profile', 'view own attendance',
            ];

            if ($user->hasAnyPermission($participantPermissions) || $user->isAdmin()) {
                return $next($request);
            }
        }

        // Otherwise redirect based on their highest role
        if ($user->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('participant.dashboard');
    }
}
