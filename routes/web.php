<?php

use App\Http\Controllers\Admin\ActivityLogController;
use App\Http\Controllers\Admin\AttendanceController;
use App\Http\Controllers\Admin\CategoryController;
use App\Http\Controllers\Admin\DashboardController as AdminDashboardController;
use App\Http\Controllers\Admin\EventController as AdminEventController;
use App\Http\Controllers\Admin\RegistrationController;
use App\Http\Controllers\Admin\ReportController as AdminReportController;
use App\Http\Controllers\Admin\RoleController;
use App\Http\Controllers\Admin\SettingsController;
use App\Http\Controllers\Admin\UserController as AdminUserController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\Participant\DashboardController as ParticipantDashboardController;
use App\Http\Controllers\Participant\EventController as ParticipantEventController;
use App\Http\Controllers\Participant\MyEventsController as ParticipantMyEventsController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'active'])->group(function () {
    Route::get('/dashboard', DashboardController::class)->name('dashboard');

    // Admin Routes (EnsureUserRole middleware allows super-admin through for 'admin' role check)
    Route::prefix('admin')->name('admin.')->middleware(['role:admin'])->group(function () {
        Route::get('/dashboard', AdminDashboardController::class)->name('dashboard');

        // User CRUD
        Route::get('/users', [AdminUserController::class, 'index'])->name('users.index');
        Route::post('/users', [AdminUserController::class, 'store'])->name('users.store');
        Route::put('/users/{user}', [AdminUserController::class, 'update'])->name('users.update');
        Route::post('/users/{user}/approve', [AdminUserController::class, 'approve'])->name('users.approve');
        Route::post('/users/{user}/reject', [AdminUserController::class, 'reject'])->name('users.reject');
        Route::post('/users/{user}/status', [AdminUserController::class, 'toggleStatus'])->name('users.status');
        Route::get('/users/{user}/permissions', [AdminUserController::class, 'getPermissions'])->name('users.permissions');
        Route::put('/users/{user}/permissions', [AdminUserController::class, 'assignPermissions'])->name('users.assign-permissions');
        Route::get('/users/{user}/history', [AdminUserController::class, 'history'])->name('users.history');
        Route::delete('/users/{user}', [AdminUserController::class, 'destroy'])->name('users.destroy');

        // Event Registration Management
        Route::get('/registrations', [RegistrationController::class, 'index'])->name('registrations.index');
        Route::put('/registrations/{registration}', [RegistrationController::class, 'update'])->name('registrations.update');

        // Event CRUD
        Route::get('/events', [AdminEventController::class, 'index'])->name('events.index');
        Route::post('/events', [AdminEventController::class, 'store'])->name('events.store');
        Route::get('/events/{event}/history', [AdminEventController::class, 'history'])->name('events.history');
        Route::put('/events/{event}', [AdminEventController::class, 'update'])->name('events.update');
        Route::delete('/events/{event}', [AdminEventController::class, 'destroy'])->name('events.destroy');

        // Event Categories
        Route::get('/categories', [CategoryController::class, 'index'])->name('categories.index');

        // Event Attendance
        Route::get('/attendance/export', [AttendanceController::class, 'export'])->name('attendance.export');
        Route::get('/attendance', [AttendanceController::class, 'index'])->name('attendance.index');
        Route::put('/attendance/{registration}', [AttendanceController::class, 'update'])->name('attendance.update');

        // Reports
        Route::get('/reports', AdminReportController::class)->name('reports.index');

        // System Settings
        Route::get('/settings', [SettingsController::class, 'index'])->name('settings.index');
        Route::put('/settings', [SettingsController::class, 'update'])->name('settings.update');

        // Role Management — policy gates to super-admin only inside controllers
        Route::get('/roles', [RoleController::class, 'index'])->name('roles.index');
        Route::get('/roles/create', [RoleController::class, 'create'])->name('roles.create');
        Route::post('/roles', [RoleController::class, 'store'])->name('roles.store');
        Route::get('/roles/permissions', [RoleController::class, 'permissions'])->name('roles.permissions');
        Route::put('/roles/{role}/permissions', [RoleController::class, 'assignPermissions'])->name('roles.assign-permissions');
        Route::put('/roles/{role}', [RoleController::class, 'update'])->name('roles.update');
        Route::delete('/roles/{role}', [RoleController::class, 'destroy'])->name('roles.destroy');

        // Activity Logs
        Route::get('/activity-logs', [ActivityLogController::class, 'index'])->name('activity-logs.index');
    });

    // Participant Routes
    Route::prefix('participant')->name('participant.')->middleware(['role:participant'])->group(function () {
        Route::get('/dashboard', ParticipantDashboardController::class)->name('dashboard');

        // Browse Events
        Route::get('/events', [ParticipantEventController::class, 'index'])->name('events.index');
        Route::get('/events/{event}', [ParticipantEventController::class, 'show'])->name('events.show');

        // Register / Cancel Event
        Route::post('/events/{event}/register', [ParticipantEventController::class, 'register'])->name('events.register');
        Route::delete('/events/{event}/register', [ParticipantEventController::class, 'cancelRegistration'])->name('events.cancel');

        // My Events
        Route::get('/my-events', ParticipantMyEventsController::class)->name('my-events.index');
    });
});

require __DIR__.'/settings.php';
