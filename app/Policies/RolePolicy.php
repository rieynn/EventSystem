<?php

namespace App\Policies;

use App\Models\User;
use Spatie\Permission\Models\Role;

class RolePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isSuperAdmin() || $user->can('manage roles') || $user->can('manage permissions');
    }

    public function create(User $user): bool
    {
        return $user->isSuperAdmin() || $user->can('manage roles');
    }

    public function update(User $user, Role $role): bool
    {
        return $user->isSuperAdmin() || $user->can('manage roles') || $user->can('manage permissions');
    }

    public function delete(User $user, Role $role): bool
    {
        // Protected roles cannot be deleted
        if (in_array($role->name, ['super-admin', 'admin', 'participant'], true)) {
            return false;
        }

        return $user->isSuperAdmin() || $user->can('manage roles');
    }
}
