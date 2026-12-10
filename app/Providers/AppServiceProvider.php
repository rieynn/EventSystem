<?php

namespace App\Providers;

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use App\Policies\EventPolicy;
use App\Policies\EventRegistrationPolicy;
use App\Policies\RolePolicy;
use App\Policies\UserPolicy;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;
use Spatie\Permission\Models\Role;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        Gate::policy(
            Role::class,
            RolePolicy::class
        );

        Gate::policy(
            Event::class,
            EventPolicy::class
        );

        Gate::policy(
            User::class,
            UserPolicy::class
        );

        Gate::policy(
            EventRegistration::class,
            EventRegistrationPolicy::class
        );

        $this->configureDefaults();
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(function (): Password {
            $password = Password::min(8)
                ->mixedCase()
                ->numbers()
                ->symbols();

            if (app()->isProduction()) {
                $password->uncompromised();
            }

            return $password;
        });
    }
}
