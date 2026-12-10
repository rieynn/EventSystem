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
     * Permission groups categorized by domain.
     *
     * @var array<string, array<int, string>>
     */
    public const PERMISSION_GROUPS = [
        'User Management' => [
            'view users',
            'create users',
            'edit users',
            'delete users',
            'approve users',
            'suspend users',
            'manage users', // legacy compatibility
        ],
        'Event Management' => [
            'view events',
            'create events',
            'edit events',
            'delete events',
            'publish events',
            'manage event categories',
            'manage events', // legacy compatibility
        ],
        'Registration Management' => [
            'view registrations',
            'manage registrations',
            'approve registrations',
            'cancel registrations',
            'view own registrations',
        ],
        'Attendance Management' => [
            'view attendance',
            'mark attendance',
            'edit attendance',
            'view own attendance',
            'manage attendance', // legacy compatibility
        ],
        'Participant Access' => [
            'view published events',
            'register for events',
            'cancel own registration',
            'view own tickets',
            'manage own profile',
        ],
        'Reports and Monitoring' => [
            'view reports',
            'export reports',
            'view activity logs',
            'manage activity logs',
            'manage reports', // legacy compatibility
        ],
        'System Administration' => [
            'manage roles',
            'manage permissions',
            'manage system settings',
        ],
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Reset cached roles and permissions
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // 1. Create all categorized permissions safely using findOrCreate
        foreach (self::PERMISSION_GROUPS as $permissions) {
            foreach ($permissions as $permission) {
                Permission::findOrCreate($permission, 'web');
            }
        }

        // 2. Configure roles and assign default permissions

        // SUPER ADMIN gets all permissions without exception
        $superAdminRole = Role::findOrCreate('super-admin', 'web');
        $superAdminRole->syncPermissions(Permission::all());

        // ADMIN gets operational permissions only (cannot manage roles, permissions, or system settings)
        $adminRole = Role::findOrCreate('admin', 'web');
        $adminRole->syncPermissions([
            // User Management
            'view users',
            'approve users',
            'suspend users',
            // Event Management
            'view events',
            'create events',
            'edit events',
            'publish events',
            'manage event categories',
            'manage events',
            // Registration Management
            'view registrations',
            'manage registrations',
            'approve registrations',
            'cancel registrations',
            // Attendance Management
            'view attendance',
            'mark attendance',
            'edit attendance',
            'manage attendance',
            // Reports and Monitoring
            'view reports',
            'export reports',
            'view activity logs',
            'manage reports',
        ]);

        // PARTICIPANT gets self-service account and event permissions only
        $participantRole = Role::findOrCreate('participant', 'web');
        $participantRole->syncPermissions([
            'view published events',
            'register for events',
            'view own registrations',
            'cancel own registration',
            'view own tickets',
            'manage own profile',
            'view own attendance',
        ]);

        // 3. Map existing users to Spatie Roles based on their string 'role' column
        User::chunk(100, function ($users) {
            foreach ($users as $user) {
                if (in_array($user->role, ['super-admin', 'admin', 'participant'], true)) {
                    $user->assignRole($user->role);
                } else {
                    $user->assignRole('participant');
                    $user->update(['role' => 'participant']);
                }
            }
        });
    }
}
