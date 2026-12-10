<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function __invoke(Request $request): RedirectResponse
    {
        $user = $request->user();

        $hasAdminAccess = $user && (
            $user->isAdmin() ||
            $user->hasAnyPermission([
                'view users', 'create users', 'edit users', 'delete users', 'approve users', 'suspend users', 'manage users',
                'view events', 'create events', 'edit events', 'delete events', 'publish events', 'manage event categories', 'manage events',
                'view registrations', 'manage registrations', 'approve registrations', 'cancel registrations',
                'view attendance', 'mark attendance', 'edit attendance', 'manage attendance',
                'view reports', 'export reports', 'manage reports',
                'view activity logs', 'manage activity logs',
                'manage roles', 'manage permissions', 'manage system settings',
            ])
        );

        $targetRoute = $hasAdminAccess ? 'admin.dashboard' : 'participant.dashboard';
        $redirect = redirect()->route($targetRoute);

        if ($request->has('verified') || $request->session()->has('status') || $request->session()->has('success')) {
            $statusMessage = $request->session()->get('status')
                ?? $request->session()->get('success')
                ?? 'Email verified successfully. Welcome to EventSphere!';

            $redirect->with('status', $statusMessage)
                ->with('success', $statusMessage);
        }

        return $redirect;
    }
}
