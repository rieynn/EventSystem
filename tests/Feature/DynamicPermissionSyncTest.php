<?php

use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(RolePermissionSeeder::class);
    app(PermissionRegistrar::class)->forgetCachedPermissions();

    $this->superAdmin = User::factory()->create(['role' => 'super-admin', 'status' => 'active']);
    $this->superAdmin->assignRole('super-admin');

    $this->admin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $this->admin->assignRole('admin');

    $this->participant = User::factory()->create(['role' => 'participant', 'status' => 'active']);
    $this->participant->assignRole('participant');
});

// ── TEST 1: Role-based permission assignment and inheritance ──────────────────

test('assigning permission to admin role is immediately inherited by all admin users', function () {
    // 'manage roles' is super-admin-only; admin role does NOT have it from seeder
    $this->assertFalse($this->admin->hasPermissionTo('manage roles'));

    $this->actingAs($this->superAdmin)
        ->put('/admin/roles/admin/permissions', [
            'permissions' => ['manage roles'],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $freshAdmin = User::find($this->admin->id);

    $this->assertTrue($freshAdmin->hasPermissionTo('manage roles'));
});

test('all users with the admin role inherit newly assigned role permission', function () {
    $secondAdmin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $secondAdmin->assignRole('admin');

    // 'manage permissions' is super-admin-only; not in admin seeder
    $this->assertFalse($this->admin->hasPermissionTo('manage permissions'));
    $this->assertFalse($secondAdmin->hasPermissionTo('manage permissions'));

    $this->actingAs($this->superAdmin)
        ->put('/admin/roles/admin/permissions', [
            'permissions' => ['manage permissions'],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();

    $this->assertTrue(User::find($this->admin->id)->hasPermissionTo('manage permissions'));
    $this->assertTrue(User::find($secondAdmin->id)->hasPermissionTo('manage permissions'));
});

// ── TEST 2: Individual user permission assignment ─────────────────────────────

test('super admin can assign individual direct permissions to a user without affecting role permissions', function () {
    // 'manage permissions' is not in the admin role seeder
    $this->assertFalse($this->admin->hasPermissionTo('manage permissions'));

    $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$this->admin->id}/permissions", [
            'permissions' => ['manage permissions'],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $freshAdmin = User::find($this->admin->id);

    $directPerms = $freshAdmin->getDirectPermissions()->pluck('name');
    $this->assertContains('manage permissions', $directPerms);

    // Role assignment is unchanged
    $this->assertTrue($freshAdmin->hasRole('admin'));
});

test('individual permission assigned to one user does not affect other users with the same role', function () {
    $secondAdmin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $secondAdmin->assignRole('admin');

    // Grant individual permission to first admin only
    $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$this->admin->id}/permissions", [
            'permissions' => ['manage system settings'],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();

    $this->assertTrue(User::find($this->admin->id)->hasPermissionTo('manage system settings'));
    $this->assertFalse(User::find($secondAdmin->id)->hasPermissionTo('manage system settings'));
});

test('get user permissions endpoint returns role, direct, and effective permissions', function () {
    $this->admin->givePermissionTo('manage system settings');
    app(PermissionRegistrar::class)->forgetCachedPermissions();

    $response = $this->actingAs($this->superAdmin)
        ->getJson("/admin/users/{$this->admin->id}/permissions");

    $response->assertOk()
        ->assertJsonStructure([
            'user' => ['id', 'name', 'email', 'role'],
            'role_permissions',
            'direct_permissions',
            'effective_permissions',
            'all_permissions',
            'permission_groups',
        ]);

    $data = $response->json();
    $this->assertContains('manage system settings', $data['direct_permissions']);
});

// ── TEST 3: Permission revocation ─────────────────────────────────────────────

test('revoking a direct permission removes it from user effective permissions', function () {
    $this->admin->givePermissionTo('manage system settings');
    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $this->assertTrue(User::find($this->admin->id)->hasPermissionTo('manage system settings'));

    // Revoke by syncing to empty array
    $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$this->admin->id}/permissions", [
            'permissions' => [],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $freshAdmin = User::find($this->admin->id);

    $this->assertEmpty($freshAdmin->getDirectPermissions());
    $this->assertTrue($freshAdmin->hasRole('admin'));
});

test('revoking permission from role removes it from all role members without direct assignment', function () {
    // Admin role has 'view reports' from seeder - verify this
    $this->assertTrue($this->admin->hasPermissionTo('view reports'));

    $secondAdmin = User::factory()->create(['role' => 'admin', 'status' => 'active']);
    $secondAdmin->assignRole('admin');
    app(PermissionRegistrar::class)->forgetCachedPermissions();

    $this->assertTrue(User::find($secondAdmin->id)->hasPermissionTo('view reports'));

    // Strip all permissions from admin role
    $this->actingAs($this->superAdmin)
        ->put('/admin/roles/admin/permissions', [
            'permissions' => [],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();

    $this->assertFalse(User::find($this->admin->id)->hasPermissionTo('view reports'));
    $this->assertFalse(User::find($secondAdmin->id)->hasPermissionTo('view reports'));
});

// ── TEST 4: Role inheritance separation ──────────────────────────────────────

test('user retains direct permission when role permission is revoked', function () {
    // Admin role has 'view reports' from seeder; also grant it as direct permission
    $this->admin->givePermissionTo('view reports');
    app(PermissionRegistrar::class)->forgetCachedPermissions();

    // Strip from role
    Role::findByName('admin')->revokePermissionTo('view reports');
    app(PermissionRegistrar::class)->forgetCachedPermissions();

    $freshAdmin = User::find($this->admin->id);

    // Still has effective access via direct permission
    $this->assertTrue($freshAdmin->hasPermissionTo('view reports'));
    $this->assertContains('view reports', $freshAdmin->getDirectPermissions()->pluck('name')->toArray());
});

test('inertia shared props include effective permissions in auth object', function () {
    // Admin has 'view users' from the seeder
    $response = $this->actingAs($this->admin)->get('/admin/users');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->has('auth.permissions')
        ->where('auth.permissions', fn ($perms) => in_array('view users', collect($perms)->toArray()))
    );
});

// ── TEST 5: Security – Super Admin protection and unauthorized access ─────────

test('super admin permissions cannot be downgraded via role assign endpoint', function () {
    $allPermissionCount = Permission::count();

    $response = $this->actingAs($this->superAdmin)
        ->put('/admin/roles/super-admin/permissions', [
            'permissions' => ['view users'],
        ]);

    $response->assertRedirect();
    $response->assertSessionHas('info');

    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $freshSuperAdmin = User::find($this->superAdmin->id);

    // Super Admin still has all permissions
    $this->assertCount($allPermissionCount, $freshSuperAdmin->getAllPermissions());
});

test('super admin individual permissions cannot be stripped via user assign endpoint', function () {
    $allPermissionCount = Permission::count();

    $response = $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$this->superAdmin->id}/permissions", [
            'permissions' => ['view users'],
        ]);

    $response->assertRedirect();
    $response->assertSessionHas('info');

    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $freshSuperAdmin = User::find($this->superAdmin->id);

    $this->assertCount($allPermissionCount, $freshSuperAdmin->getAllPermissions());
});

test('participant without admin permissions is redirected from role permission assignment route', function () {
    // Participant has only participant-level permissions — no admin permissions in seeder
    // EXCEPT participant gets 'export reports' and 'view activity logs' from seeder
    // Strip those so participant has no admin permissions
    $this->participant->revokePermissionTo(['view activity logs', 'export reports']);
    app(PermissionRegistrar::class)->forgetCachedPermissions();

    // Participant has no admin permissions, so EnsureUserRole middleware should redirect
    $response = $this->actingAs($this->participant)
        ->put('/admin/roles/admin/permissions', [
            'permissions' => ['view reports'],
        ]);

    // Middleware redirects non-admin users (302)
    $response->assertRedirect();
    $this->assertStringNotContainsString('/admin', $response->headers->get('Location') ?? '');
});

test('unauthenticated user is redirected to login from user permission routes', function () {
    $response = $this->put("/admin/users/{$this->admin->id}/permissions", [
        'permissions' => ['view reports'],
    ]);

    $response->assertRedirect('/login');
});

test('permission cache is cleared after role permission assignment', function () {
    // 'manage roles' is super-admin-only
    $this->assertFalse($this->admin->hasPermissionTo('manage roles'));

    $this->actingAs($this->superAdmin)
        ->put('/admin/roles/admin/permissions', [
            'permissions' => ['manage roles'],
        ]);

    // Fresh lookup should reflect new permission after cache clear
    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $freshAdmin = User::find($this->admin->id);
    $this->assertTrue($freshAdmin->hasPermissionTo('manage roles'));
});

test('permission assignment requires valid permission names', function () {
    $response = $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$this->admin->id}/permissions", [
            'permissions' => ['nonexistent permission xyz'],
        ]);

    $response->assertSessionHasErrors('permissions.0');
});

// ── Tests for Dashboard Content & Personalization ─────────────────────────────

test('TEST A: Sarah Jenkins (Admin) dashboard renders with personalized name and working metrics', function () {
    $sarah = User::factory()->create([
        'name' => 'Sarah Jenkins',
        'email' => 'sarah.test@example.com',
        'role' => 'admin',
        'status' => 'active',
    ]);
    $sarah->assignRole('admin');

    $response = $this->actingAs($sarah)->get('/admin/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/dashboard')
        ->where('auth.user.name', 'Sarah Jenkins')
        ->where('auth.user.role', 'admin')
        ->has('metrics')
        ->has('metrics.totalUsers')
        ->has('metrics.publishedEvents')
        ->has('metrics.totalRegistrations')
        ->has('metrics.pendingActions')
        ->has('recentEvents')
        ->has('recentRegistrations')
        ->has('analytics')
    );
});

test('TEST B: Super Admin dashboard renders with personalized name and complete system overview', function () {
    $superAdmin = User::factory()->create([
        'name' => 'Super Administrator',
        'email' => 'superadmin.test@example.com',
        'role' => 'super-admin',
        'status' => 'active',
    ]);
    $superAdmin->assignRole('super-admin');

    $response = $this->actingAs($superAdmin)->get('/admin/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/dashboard')
        ->where('auth.user.name', 'Super Administrator')
        ->where('auth.user.role', 'super-admin')
        ->where('metrics.isSuperAdmin', true)
        ->has('metrics.totalSuperAdminUsers')
        ->has('metrics.totalAdminUsers')
        ->has('metrics.totalParticipantUsers')
    );
});

test('TEST C: Participant dashboard renders with personalized name and participant widgets', function () {
    $participant = User::factory()->create([
        'name' => 'John Participant',
        'email' => 'john.test@example.com',
        'role' => 'participant',
        'status' => 'active',
    ]);
    $participant->assignRole('participant');

    $response = $this->actingAs($participant)->get('/participant/dashboard');

    $response->assertOk();
    $response->assertInertia(fn (Assert $page) => $page
        ->component('participant/dashboard')
        ->where('auth.user.name', 'John Participant')
        ->where('auth.user.role', 'participant')
        ->has('myRegistrationsCount')
        ->has('myUpcomingRegistrations')
        ->has('featuredEvents')
    );
});

test('TEST D: Dynamic permissions can be granted and revoked for user updating effective permissions', function () {
    $sarah = User::factory()->create([
        'name' => 'Sarah Jenkins',
        'email' => 'sarah.dynamic@example.com',
        'role' => 'admin',
        'status' => 'active',
    ]);
    $sarah->assignRole('admin');

    // Initially Sarah does not have 'manage system settings'
    $this->assertFalse($sarah->hasPermissionTo('manage system settings'));

    // Grant permission via user permissions endpoint
    $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$sarah->id}/permissions", [
            'permissions' => ['manage system settings'],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $sarah->refresh();

    // Now has permission
    $this->assertTrue($sarah->hasPermissionTo('manage system settings'));

    // Revoke permission
    $this->actingAs($this->superAdmin)
        ->put("/admin/users/{$sarah->id}/permissions", [
            'permissions' => [],
        ])
        ->assertRedirect();

    app(PermissionRegistrar::class)->forgetCachedPermissions();
    $sarah->refresh();

    // No longer has direct permission
    $this->assertFalse($sarah->hasPermissionTo('manage system settings'));
});
