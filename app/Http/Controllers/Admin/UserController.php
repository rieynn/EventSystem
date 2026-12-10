<?php

namespace App\Http\Controllers\Admin;

use App\Concerns\PasswordValidationRules;
use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class UserController extends Controller
{
    use PasswordValidationRules;

    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', User::class);

        $query = User::query();

        if ($search = $request->input('search')) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%");
            });
        }

        if ($role = $request->input('role')) {
            $query->where('role', $role);
        }

        if ($status = $request->input('status')) {
            $query->where('status', $status);
        }

        $users = $query->with(['roles.permissions', 'permissions'])
            ->withCount('registrations')
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $users->getCollection()->transform(function ($user) {
            $user->role_permissions = $user->getPermissionsViaRoles()->pluck('name')->values();
            $user->direct_permissions = $user->getDirectPermissions()->pluck('name')->values();
            $user->effective_permissions = $user->isSuperAdmin()
                ? Permission::pluck('name')->values()
                : $user->getAllPermissions()->pluck('name')->values();

            return $user;
        });

        return Inertia::render('admin/users/index', [
            'users' => $users,
            'allPermissions' => Permission::all(),
            'permissionGroups' => RolePermissionSeeder::PERMISSION_GROUPS,
            'passwordRules' => Password::defaults()->toPasswordRulesString(),
            'pendingParticipants' => User::query()
                ->where('role', 'participant')
                ->where('status', 'pending')
                ->count(),
            'filters' => $request->only(['search', 'role', 'status']),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        Gate::authorize('create', User::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users'],
            'password' => $this->passwordRules(),
            'role' => ['required', 'string', Rule::in(['super-admin', 'admin', 'participant'])],
            'status' => ['required', 'string', Rule::in(['active', 'inactive', 'suspended'])],
        ]);

        $isCurrentUserSuperAdmin = $request->user()->hasRole('super-admin') || $request->user()->role === 'super-admin';

        if ($validated['role'] === 'super-admin' && ! $isCurrentUserSuperAdmin) {
            abort(403, 'You are not authorized to create a super-admin.');
        }

        unset($validated['password_confirmation']);

        $user = User::create($validated);
        Role::findOrCreate($validated['role']);
        $user->assignRole($validated['role']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        ActivityLog::record(
            'User Created',
            "Created user account '{$user->name}' with role '{$user->role}'.",
            $request->user(),
            null,
            $user,
            [
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
            ]
        );

        return back()->with('success', 'User created successfully.');
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('update', $user);

        $allowedStatuses = ['active', 'inactive', 'suspended'];
        if (in_array($user->status, ['pending', 'rejected'], true)) {
            $allowedStatuses[] = $user->status;
        }

        // Strict user-owned password model: password cannot be changed via admin update
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'role' => ['required', 'string', Rule::in(['super-admin', 'admin', 'participant'])],
            'status' => ['required', 'string', Rule::in($allowedStatuses)],
        ]);

        $isCurrentUserSuperAdmin = $request->user()->hasRole('super-admin') || $request->user()->role === 'super-admin';

        if ($validated['role'] === 'super-admin' && ! $isCurrentUserSuperAdmin) {
            abort(403, 'You are not authorized to assign the super-admin role.');
        }

        if (in_array($user->status, ['pending', 'rejected'], true)
            && ($validated['status'] !== $user->status || $validated['role'] !== 'participant')) {
            return back()->withErrors([
                'error' => 'Pending and rejected participant accounts must be reviewed using the approval actions.',
            ]);
        }

        if (in_array($validated['status'], ['pending', 'rejected'], true) && $validated['status'] !== $user->status) {
            return back()->withErrors([
                'error' => 'Use the dedicated approval actions to change a participant registration decision.',
            ]);
        }

        // Check if demoting a super admin account
        $isTargetSuperAdmin = $user->hasRole('super-admin') || $user->role === 'super-admin';
        if ($isTargetSuperAdmin && $validated['role'] !== 'super-admin') {
            $superAdminCount = User::where('role', 'super-admin')
                ->orWhereHas('roles', fn ($q) => $q->where('name', 'super-admin'))
                ->count();

            if ($superAdminCount <= 1) {
                return back()->withErrors(['error' => 'Cannot demote the last Super Admin account.']);
            }
        }

        // Check if suspending or deactivating the last active super admin
        if ($isTargetSuperAdmin && in_array($validated['status'], ['suspended', 'inactive'], true)) {
            $activeSuperAdminCount = User::where(function ($q) {
                $q->where('role', 'super-admin')
                    ->orWhereHas('roles', fn ($sq) => $sq->where('name', 'super-admin'));
            })->where('status', 'active')->count();

            if ($activeSuperAdminCount <= 1) {
                return back()->withErrors(['error' => 'Cannot suspend the last active Super Admin account.']);
            }
        }

        $oldData = [
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'status' => $user->status,
        ];

        $user->update($validated);
        Role::findOrCreate($validated['role']);
        $user->syncRoles([$validated['role']]);
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        ActivityLog::record(
            'User Updated',
            "Updated user account '{$user->name}'.",
            $request->user(),
            null,
            $user,
            [
                'old' => $oldData,
                'new' => $validated,
            ]
        );

        return back()->with('success', 'User updated successfully.');
    }

    public function approve(Request $request, User $user): RedirectResponse
    {
        return $this->reviewParticipant($request, $user, 'active');
    }

    public function reject(Request $request, User $user): RedirectResponse
    {
        return $this->reviewParticipant($request, $user, 'rejected');
    }

    private function reviewParticipant(Request $request, User $user, string $status): RedirectResponse
    {
        Gate::authorize('approve', $user);
        abort_unless($user->isParticipant() && ! $user->isAdmin(), 404);

        return DB::transaction(function () use ($request, $user, $status): RedirectResponse {
            $user = User::query()->lockForUpdate()->findOrFail($user->id);

            if (! $user->isParticipant() || $user->isAdmin()) {
                abort(404);
            }

            if ($user->status !== 'pending') {
                return back()->withErrors([
                    'error' => 'This participant registration has already been reviewed.',
                ]);
            }

            $user->update(['status' => $status]);

            ActivityLog::record(
                $status === 'active' ? 'Participant Approved' : 'Participant Rejected',
                ($status === 'active' ? 'Approved' : 'Rejected')." participant registration for '{$user->name}'.",
                $request->user(),
                null,
                $user,
                ['role' => 'participant', 'status' => $status],
            );

            return back()->with(
                'success',
                $status === 'active'
                    ? 'Participant approved. They can now sign in.'
                    : 'Participant registration rejected.',
            );
        });
    }

    public function toggleStatus(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('suspend', $user);

        if (in_array($user->status, ['pending', 'rejected'], true)) {
            return back()->withErrors([
                'error' => 'Pending and rejected participant accounts must be reviewed using the approval actions.',
            ]);
        }

        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in(['active', 'inactive', 'suspended'])],
        ]);

        $newStatus = $validated['status'];
        $isTargetSuperAdmin = $user->hasRole('super-admin') || $user->role === 'super-admin';

        if ($isTargetSuperAdmin && in_array($newStatus, ['inactive', 'suspended'], true)) {
            $activeSuperAdminCount = User::where(function ($q) {
                $q->where('role', 'super-admin')
                    ->orWhereHas('roles', fn ($sq) => $sq->where('name', 'super-admin'));
            })->where('status', 'active')->count();

            if ($activeSuperAdminCount <= 1) {
                return back()->withErrors(['error' => 'Cannot suspend the last active Super Admin account.']);
            }
        }

        $oldStatus = $user->status;
        $user->update(['status' => $newStatus]);

        ActivityLog::record(
            'User Status Changed',
            "Changed account status for user '{$user->name}' from {$oldStatus} to {$newStatus}.",
            $request->user(),
            null,
            $user,
            ['old_status' => $oldStatus, 'new_status' => $newStatus]
        );

        return back()->with('success', "User account status updated to {$newStatus}.");
    }

    public function history(User $user): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        $history = ActivityLog::where(function ($q) use ($user) {
            $q->where(function ($sq) use ($user) {
                $sq->where('subject_type', User::class)
                    ->where('subject_id', $user->id);
            })->orWhere('user_id', $user->id)
                ->orWhere('description', 'like', "%'{$user->name}'%");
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
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'status' => $user->status,
                'created_at' => $user->created_at?->format('Y-m-d H:i:s'),
            ],
            'history' => $history,
        ]);
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('delete', $user);

        if ($request->user()->id === $user->id) {
            return back()->withErrors(['error' => 'You cannot delete your own account.']);
        }

        $isTargetSuperAdmin = $user->hasRole('super-admin') || $user->role === 'super-admin';
        if ($isTargetSuperAdmin) {
            $superAdminCount = User::where('role', 'super-admin')
                ->orWhereHas('roles', fn ($q) => $q->where('name', 'super-admin'))
                ->count();

            if ($superAdminCount <= 1) {
                return back()->withErrors(['error' => 'Cannot delete the last Super Admin account.']);
            }
        }

        $name = $user->name;
        $userData = ['name' => $user->name, 'email' => $user->email, 'role' => $user->role];

        ActivityLog::record(
            'User Deleted',
            "Deleted user account '{$name}'.",
            $request->user(),
            null,
            $user,
            $userData
        );

        $user->delete();

        return back()->with('success', 'User deleted successfully.');
    }

    public function getPermissions(User $user): JsonResponse
    {
        Gate::authorize('viewAny', User::class);

        return response()->json([
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
            ],
            'role_permissions' => $user->getPermissionsViaRoles()->pluck('name')->values(),
            'direct_permissions' => $user->getDirectPermissions()->pluck('name')->values(),
            'effective_permissions' => $user->isSuperAdmin()
                ? Permission::pluck('name')->values()
                : $user->getAllPermissions()->pluck('name')->values(),
            'all_permissions' => Permission::all(),
            'permission_groups' => RolePermissionSeeder::PERMISSION_GROUPS,
        ]);
    }

    public function assignPermissions(Request $request, User $user): RedirectResponse
    {
        Gate::authorize('managePermissions', $user);

        // Super Admin retains full permissions automatically
        if ($user->isSuperAdmin()) {
            return back()->with('info', 'Super Admin privileges cannot be modified and all permissions are retained.');
        }

        $validated = $request->validate([
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['exists:permissions,name'],
        ]);

        // Spatie syncPermissions ONLY manages direct user permissions in model_has_permissions
        $user->syncPermissions($validated['permissions'] ?? []);
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        ActivityLog::record(
            'User Permissions Updated',
            "Updated individual direct permissions for user '{$user->name}'.",
            $request->user(),
            null,
            $user,
            ['permissions' => $validated['permissions'] ?? []]
        );

        return back()->with('success', "Individual permissions for user '{$user->name}' saved successfully.");
    }
}
