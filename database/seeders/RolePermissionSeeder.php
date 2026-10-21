<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Define granular permissions
        $permissions = [
            'manage users',
            'manage roles',
            'manage events',
            'manage registrations',
            'manage attendance',
            'manage reports',
            'manage activity logs',
            'manage system settings',
        ];

        foreach ($permissions as $permission) {
            // Using findOrCreate prevents duplicates if the seeder runs multiple times
            Permission::findOrCreate($permission);
        }

        // 2. Define roles and assign permissions

        // Super Admin gets everything
        $superAdminRole = Role::findOrCreate('super-admin');
        $superAdminRole->syncPermissions(Permission::all());

        // Admin gets day-to-day permissions (No roles, no system settings, no activity logs by default)
        $adminRole = Role::findOrCreate('admin');
        $adminRole->syncPermissions([
            'manage events',
            'manage registrations',
            'manage attendance',
            'manage reports',
        ]);

        // Participant only gets the role, no special backend permissions
        $participantRole = Role::findOrCreate('participant');

        // 3. Map existing users to Spatie Roles based on their string 'role' column
        User::chunk(100, function ($users) {
            foreach ($users as $user) {
                // If they have a role string, assign the matching Spatie role
                if (in_array($user->role, ['super-admin', 'admin', 'participant'])) {
                    // This will not duplicate assignments if they already have it
                    $user->assignRole($user->role);
                } else {
                    // Default fallback
                    $user->assignRole('participant');
                    $user->update(['role' => 'participant']);
                }
            }
        });
    }
}
