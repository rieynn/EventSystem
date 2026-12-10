<?php

namespace App\Policies;

use App\Models\EventRegistration;
use App\Models\User;
use Spatie\Permission\Models\Permission;

class EventRegistrationPolicy
{
    /**
     * Check if granular permissions are seeded in the database.
     */
    protected function permissionsSeeded(string $permission): bool
    {
        return Permission::where('name', $permission)->exists();
    }

    /**
     * Determine whether the user can view any registrations.
     */
    public function viewAny(User $user): bool
    {
        if ($user->isSuperAdmin()
            || $user->can('view registrations')
            || $user->can('manage registrations')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('view registrations');
    }

    /**
     * Determine whether the user can view a specific registration.
     */
    public function view(User $user, EventRegistration $registration): bool
    {
        if ($user->id === $registration->user_id) {
            return $user->isSuperAdmin()
                || $user->can('view own registrations')
                || $user->can('view own tickets')
                || $user->can('view own attendance')
                || $user->isParticipant();
        }

        if ($user->isSuperAdmin()
            || $user->can('view registrations')
            || $user->can('manage registrations')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('view registrations');
    }

    /**
     * Determine whether the user can update the registration status.
     */
    public function update(User $user, EventRegistration $registration): bool
    {
        if ($user->isSuperAdmin()
            || $user->can('approve registrations')
            || $user->can('manage registrations')
            || $user->can('mark attendance')
            || $user->can('edit attendance')
            || $user->can('manage attendance')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('manage registrations');
    }

    /**
     * Determine whether the user can delete or cancel the registration.
     */
    public function delete(User $user, EventRegistration $registration): bool
    {
        if ($user->id === $registration->user_id) {
            return $user->isSuperAdmin()
                || $user->can('cancel own registration')
                || $user->isParticipant();
        }

        if ($user->isSuperAdmin()
            || $user->can('cancel registrations')
            || $user->can('manage registrations')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('cancel registrations');
    }
}
