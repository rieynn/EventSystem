<?php

namespace App\Policies;

use App\Models\EventRegistration;
use App\Models\User;

class EventRegistrationPolicy
{
    /**
     * Determine whether the user can view any registrations.
     */
    public function viewAny(User $user): bool
    {
        return $user->isAdmin() || $user->can('manage registrations');
    }

    /**
     * Determine whether the user can view a specific registration.
     */
    public function view(User $user, EventRegistration $registration): bool
    {
        if ($user->id === $registration->user_id) {
            return true;
        }

        return $user->isAdmin() || $user->can('manage registrations');
    }

    /**
     * Determine whether the user can update the registration status.
     */
    public function update(User $user, EventRegistration $registration): bool
    {
        return $user->isAdmin() || $user->can('manage registrations') || $user->can('manage attendance');
    }

    /**
     * Determine whether the user can delete or cancel the registration.
     */
    public function delete(User $user, EventRegistration $registration): bool
    {
        if ($user->id === $registration->user_id) {
            return true;
        }

        return $user->isAdmin() || $user->can('manage registrations');
    }
}
