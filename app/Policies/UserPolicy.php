<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /**
     * Determine whether the user can view any models.
     */
    public function viewAny(User $user): bool
    {
        return $user->hasPermissionTo('manage users') || $user->hasRole('super-admin') || $user->role === 'super-admin';
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        return $user->hasPermissionTo('manage users') || $user->hasRole('super-admin') || $user->role === 'super-admin';
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, User $model): bool
    {
        $isTargetSuperAdmin = $model->hasRole('super-admin') || $model->role === 'super-admin';
        $isUserSuperAdmin = $user->hasRole('super-admin') || $user->role === 'super-admin';

        // An admin cannot modify a super-admin unless they are also a super-admin
        if ($isTargetSuperAdmin && ! $isUserSuperAdmin) {
            return false;
        }

        return $user->hasPermissionTo('manage users') || $isUserSuperAdmin;
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, User $model): bool
    {
        $isTargetSuperAdmin = $model->hasRole('super-admin') || $model->role === 'super-admin';
        $isUserSuperAdmin = $user->hasRole('super-admin') || $user->role === 'super-admin';

        if ($isTargetSuperAdmin) {
            // Even a super admin cannot delete the LAST super admin
            $superAdminCount = User::where('role', 'super-admin')
                ->orWhereHas('roles', fn ($q) => $q->where('name', 'super-admin'))
                ->count();

            if ($superAdminCount <= 1) {
                return false;
            }

            if (! $isUserSuperAdmin) {
                return false;
            }
        }

        return $user->hasPermissionTo('manage users') || $isUserSuperAdmin;
    }
}
