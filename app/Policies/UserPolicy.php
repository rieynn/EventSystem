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
        return $user->isSuperAdmin() || $user->can('view users') || $user->can('manage users');
    }

    /**
     * Determine whether the user can create models.
     */
    public function create(User $user): bool
    {
        return $user->isSuperAdmin() || $user->can('create users') || $user->can('manage users');
    }

    /**
     * Determine whether the user can update the model.
     */
    public function update(User $user, User $model): bool
    {
        $isTargetSuperAdmin = $model->isSuperAdmin();
        $isUserSuperAdmin = $user->isSuperAdmin();

        // An admin cannot modify a super-admin unless they are also a super-admin
        if ($isTargetSuperAdmin && ! $isUserSuperAdmin) {
            return false;
        }

        if ($isUserSuperAdmin) {
            return true;
        }

        return $user->can('edit users') || $user->can('manage users');
    }

    /**
     * Determine whether the user can approve or reject participant models.
     */
    public function approve(User $user, User $model): bool
    {
        $isTargetSuperAdmin = $model->isSuperAdmin();
        $isUserSuperAdmin = $user->isSuperAdmin();

        if ($isTargetSuperAdmin && ! $isUserSuperAdmin) {
            return false;
        }

        if ($isUserSuperAdmin) {
            return true;
        }

        return $user->can('approve users') || $user->can('manage users');
    }

    /**
     * Determine whether the user can suspend or toggle status of the model.
     */
    public function suspend(User $user, User $model): bool
    {
        $isTargetSuperAdmin = $model->isSuperAdmin();
        $isUserSuperAdmin = $user->isSuperAdmin();

        if ($isTargetSuperAdmin && ! $isUserSuperAdmin) {
            return false;
        }

        if ($isUserSuperAdmin) {
            return true;
        }

        return $user->can('suspend users') || $user->can('manage users');
    }

    /**
     * Determine whether the user can delete the model.
     */
    public function delete(User $user, User $model): bool
    {
        $isTargetSuperAdmin = $model->isSuperAdmin();
        $isUserSuperAdmin = $user->isSuperAdmin();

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

        if ($isUserSuperAdmin) {
            return true;
        }

        return $user->can('delete users') || $user->can('manage users');
    }

    /**
     * Determine whether the user can manage direct permissions of the model.
     */
    public function managePermissions(User $user, User $model): bool
    {
        $isTargetSuperAdmin = $model->isSuperAdmin();
        $isUserSuperAdmin = $user->isSuperAdmin();

        if ($isTargetSuperAdmin && ! $isUserSuperAdmin) {
            return false;
        }

        if ($isUserSuperAdmin) {
            return true;
        }

        return $user->can('manage permissions') || $user->can('manage roles');
    }
}
