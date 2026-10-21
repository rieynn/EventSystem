<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Setting;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SettingsController extends Controller
{
    protected function authorizeManageSettings(Request $request): void
    {
        $user = $request->user();
        $isAuthorized = $user && (
            $user->hasRole('super-admin') ||
            $user->role === 'super-admin' ||
            $user->can('manage system settings')
        );

        abort_unless($isAuthorized, 403, 'Unauthorized to access system settings.');
    }

    public function index(Request $request): Response
    {
        $this->authorizeManageSettings($request);

        $defaultSettings = [
            'app_name' => config('app.name', 'EventSphere'),
            'support_email' => 'support@eventsphere.com',
            'allow_registrations' => '1',
            'max_tickets_per_user' => '5',
            'default_event_capacity' => '100',
            'notification_email' => 'notifications@eventsphere.com',
        ];

        $persisted = Setting::getAllAsKeyValue();
        $mergedSettings = array_merge($defaultSettings, $persisted);

        return Inertia::render('admin/settings/index', [
            'settings' => $mergedSettings,
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $this->authorizeManageSettings($request);

        $validated = $request->validate([
            'app_name' => ['required', 'string', 'max:100'],
            'support_email' => ['required', 'email', 'max:255'],
            'allow_registrations' => ['required', 'in:0,1,true,false'],
            'max_tickets_per_user' => ['required', 'integer', 'min:1', 'max:50'],
            'default_event_capacity' => ['required', 'integer', 'min:1', 'max:10000'],
            'notification_email' => ['nullable', 'email', 'max:255'],
        ]);

        foreach ($validated as $key => $value) {
            Setting::set($key, (string) $value);
        }

        ActivityLog::record(
            'System Settings Updated',
            'Updated global system configuration parameters.',
            $request->user()
        );

        return back()->with('success', 'System settings saved successfully.');
    }
}
