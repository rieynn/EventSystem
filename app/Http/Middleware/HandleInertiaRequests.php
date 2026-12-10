<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        $roles = [];
        $effectivePermissions = [];
        $directPermissions = [];
        $rolePermissions = [];

        if ($user) {
            $roles = array_values(array_unique(array_filter(array_merge(
                $user->roles->pluck('name')->toArray(),
                [$user->role]
            ))));

            if ($user->isSuperAdmin()) {
                $effectivePermissions = Permission::pluck('name')->values()->toArray();
                $rolePermissions = $user->getPermissionsViaRoles()->pluck('name')->values()->toArray();
                $directPermissions = $user->getDirectPermissions()->pluck('name')->values()->toArray();
            } else {
                $effectivePermissions = $user->getAllPermissions()->pluck('name')->values()->toArray();
                $rolePermissions = $user->getPermissionsViaRoles()->pluck('name')->values()->toArray();
                $directPermissions = $user->getDirectPermissions()->pluck('name')->values()->toArray();

                // If user has role attribute string but model_has_roles relation was empty, inherit from Role model
                if (empty($effectivePermissions) && $user->role) {
                    $fallbackRole = Role::where('name', $user->role)->first();
                    if ($fallbackRole) {
                        $rolePermissions = $fallbackRole->permissions->pluck('name')->values()->toArray();
                        $effectivePermissions = array_values(array_unique(array_merge($rolePermissions, $directPermissions)));
                    }
                }
            }
        }

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
                'roles' => $roles,
                'permissions' => $effectivePermissions,
                'direct_permissions' => $directPermissions,
                'role_permissions' => $rolePermissions,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'info' => fn () => $request->session()->get('info'),
                'warning' => fn () => $request->session()->get('warning'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
