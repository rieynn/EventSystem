<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleController extends Controller
{
    public function index()
    {
        Gate::authorize('viewAny', Role::class);

        $roles = Role::with('permissions')
            ->withCount('users')
            ->get();

        return Inertia::render('admin/roles/index', [
            'roles' => $roles,
            'permissions' => Permission::all(),
        ]);
    }

    public function create()
    {
        Gate::authorize('create', Role::class);

        return Inertia::render('admin/roles/create', [
            'permissions' => Permission::all(),
        ]);
    }

    public function store(Request $request)
    {
        Gate::authorize('create', Role::class);

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:roles,name'],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['exists:permissions,name'],
        ]);

        $roleName = strtolower(trim(str_replace(' ', '-', $validated['name'])));
        $role = Role::findOrCreate($roleName);

        if (! empty($validated['permissions'])) {
            $role->syncPermissions($validated['permissions']);
        }

        ActivityLog::record('Role Created', "Created role '{$role->name}'.", $request->user());

        return redirect()->route('admin.roles.index')->with('success', 'Role created successfully.');
    }

    public function permissions(Request $request)
    {
        Gate::authorize('viewAny', Role::class);

        $roles = Role::with('permissions')
            ->withCount('users')
            ->get();

        return Inertia::render('admin/roles/permissions', [
            'roles' => $roles,
            'permissions' => Permission::all(),
            'selectedRole' => $request->query('role'),
        ]);
    }

    public function assignPermissions(Request $request, string $roleName)
    {
        $role = Role::findByName($roleName);
        Gate::authorize('update', $role);

        $validated = $request->validate([
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['exists:permissions,name'],
        ]);

        $role->syncPermissions($validated['permissions'] ?? []);

        ActivityLog::record('Role Permissions Updated', "Assigned permissions to role '{$role->name}'.", $request->user());

        return back()->with('success', "Permissions assigned successfully for role '{$role->name}'.");
    }

    public function update(Request $request, string $roleName)
    {
        $role = Role::findByName($roleName);
        Gate::authorize('update', $role);

        if (in_array($role->name, ['super-admin', 'admin', 'participant'])) {
            return back()->withErrors(['error' => 'System default roles cannot be renamed.']);
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:roles,name,'.$role->id],
        ]);

        $newName = strtolower(trim(str_replace(' ', '-', $validated['name'])));
        $role->update(['name' => $newName]);

        ActivityLog::record('Role Updated', "Updated role name to '{$newName}'.", $request->user());

        return back()->with('success', 'Role updated successfully.');
    }

    public function destroy(Request $request, string $roleName)
    {
        $role = Role::findByName($roleName);
        Gate::authorize('delete', $role);

        if (in_array($role->name, ['super-admin', 'admin', 'participant'])) {
            return back()->withErrors(['error' => 'System default roles cannot be deleted.']);
        }

        $role->delete();

        ActivityLog::record('Role Deleted', "Deleted role '{$roleName}'.", $request->user());

        return back()->with('success', 'Role deleted successfully.');
    }
}
