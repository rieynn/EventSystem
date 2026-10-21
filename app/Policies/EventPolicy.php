<?php

namespace App\Policies;

use App\Models\Event;
use App\Models\User;

class EventPolicy
{
    /**
     * Determine whether the user can view any events in the admin management panel.
     */
    public function viewAny(User $user): bool
    {
        return $user->isAdmin() || $user->can('manage events');
    }

    /**
     * Determine whether the user can view a specific event.
     * Published events can be viewed by anyone (including participants and guests).
     * Draft or unpublished events require management permission.
     */
    public function view(?User $user, Event $event): bool
    {
        if ($event->status === 'published') {
            return true;
        }

        if (! $user) {
            return false;
        }

        return $user->isAdmin() || $user->can('manage events');
    }

    /**
     * Determine whether the user can create events.
     */
    public function create(User $user): bool
    {
        return $user->isAdmin() || $user->can('manage events');
    }

    /**
     * Determine whether the user can update the event.
     */
    public function update(User $user, Event $event): bool
    {
        return $user->isAdmin() || $user->can('manage events');
    }

    /**
     * Determine whether the user can delete the event.
     */
    public function delete(User $user, Event $event): bool
    {
        return $user->isAdmin() || $user->can('manage events');
    }
}
