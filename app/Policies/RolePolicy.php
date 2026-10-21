<?php

namespace App\Policies;

use App\Models\User;
use Spatie\Permission\Models\Role;

class RolePolicy
{
    public function viewAny(User $user): bool
    {
        return $user->hasRole('super-admin') || $user->role === 'super-admin';
    }

    public function create(User $user): bool
    {
        return $user->hasRole('super-admin') || $user->role === 'super-admin';
    }

    public function update(User $user, Role $role): bool
    {
        return $user->hasRole('super-admin') || $user->role === 'super-admin';
    }

    public function delete(User $user, Role $role): bool
    {
        // Protected roles cannot be deleted
        if (in_array($role->name, ['super-admin', 'admin', 'participant'])) {
            return false;
        }

        return $user->hasRole('super-admin') || $user->role === 'super-admin';
    }
}
