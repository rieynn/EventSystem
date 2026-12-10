<?php

namespace App\Policies;

use App\Models\Event;
use App\Models\User;
use Spatie\Permission\Models\Permission;

class EventPolicy
{
    /**
     * Check if granular permissions are seeded in the database.
     */
    protected function permissionsSeeded(string $permission): bool
    {
        return Permission::where('name', $permission)->exists();
    }

    /**
     * Determine whether the user can view any events in the admin management panel.
     */
    public function viewAny(User $user): bool
    {
        if ($user->isSuperAdmin() || $user->can('view events') || $user->can('manage events')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('view events');
    }

    /**
     * Determine whether the user can view a specific event.
     */
    public function view(?User $user, Event $event): bool
    {
        if ($event->status === 'published') {
            if (! $user) {
                return true;
            }

            return $user->isSuperAdmin()
                || $user->can('view published events')
                || $user->can('view events')
                || $user->can('manage events')
                || ($user->isAdmin() && ! $this->permissionsSeeded('view events'));
        }

        if (! $user) {
            return false;
        }

        if ($user->isSuperAdmin() || $user->can('view events') || $user->can('manage events')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('view events');
    }

    /**
     * Determine whether the user can create events.
     */
    public function create(User $user): bool
    {
        if ($user->isSuperAdmin() || $user->can('create events') || $user->can('manage events')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('create events');
    }

    /**
     * Determine whether the user can update the event.
     */
    public function update(User $user, Event $event): bool
    {
        if ($user->isSuperAdmin() || $user->can('edit events') || $user->can('manage events')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('edit events');
    }

    /**
     * Determine whether the user can delete the event.
     */
    public function delete(User $user, Event $event): bool
    {
        if ($user->isSuperAdmin() || $user->can('delete events') || $user->can('manage events')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('delete events');
    }

    /**
     * Determine whether the user can publish the event.
     */
    public function publish(User $user): bool
    {
        if ($user->isSuperAdmin() || $user->can('publish events') || $user->can('manage events')) {
            return true;
        }

        return $user->isAdmin() && ! $this->permissionsSeeded('publish events');
    }
}
