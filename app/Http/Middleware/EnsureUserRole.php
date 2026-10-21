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

        // Otherwise redirect based on their highest role
        if ($user->isAdmin()) {
            return redirect()->route('admin.dashboard');
        }

        return redirect()->route('participant.dashboard');
    }
}
