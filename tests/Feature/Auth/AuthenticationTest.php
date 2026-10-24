<?php

use App\Models\User;
use Illuminate\Support\Facades\RateLimiter;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Fortify\Features;
use PragmaRX\Google2FA\Google2FA;
use Spatie\Permission\Models\Role;

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertOk();
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('users with two factor enabled are redirected to two factor challenge', function () {
    $this->skipUnlessFortifyHas(Features::twoFactorAuthentication());

    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $user = User::factory()->withTwoFactor()->create();

    $response = $this->post(route('login'), [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $response->assertRedirect(route('two-factor.login'));
    $response->assertSessionHas('login.id', $user->id);
    $this->assertGuest();
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('inactive accounts cannot authenticate', function (string $status) {
    $user = User::factory()->create(['status' => $status]);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ])->assertSessionHasErrors('email');

    $this->assertGuest();

    $this->actingAs($user)
        ->get(route('participant.dashboard'))
        ->assertRedirect(route('login'));

    $this->assertGuest();
})->with(['inactive', 'suspended', 'pending', 'rejected']);

test('pending rejected and suspended accounts receive an appropriate login notice', function (string $status, string $notice) {
    $user = User::factory()->unverified()->create(['status' => $status]);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ])->assertSessionHasErrors('email');

    $this->assertGuest();
    $this->get(route('login'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('auth/login')
            ->where('accountNotice', $notice));

    $this->actingAs($user)
        ->get(route('participant.dashboard'))
        ->assertRedirect(route('login'));
    $this->assertGuest();
})->with([
    'pending' => ['pending', 'Your registration is awaiting administrator approval.'],
    'rejected' => ['rejected', 'Your registration was not approved. Contact an administrator for assistance.'],
    'suspended' => ['suspended', 'This account is suspended. Contact an administrator for assistance.'],
]);

test('inactive accounts with two-factor enabled cannot start login challenges', function () {
    $user = User::factory()->withTwoFactor()->create(['status' => 'suspended']);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ])->assertSessionHasErrors('email');

    $this->assertGuest();
});

test('two-factor completion cannot authenticate an account that became pending', function () {
    Features::twoFactorAuthentication([
        'confirm' => true,
        'confirmPassword' => true,
    ]);

    $secret = app(Google2FA::class)->generateSecretKey();
    $user = User::factory()->create([
        'two_factor_secret' => encrypt($secret),
        'two_factor_recovery_codes' => encrypt(json_encode([])),
        'two_factor_confirmed_at' => now(),
        'status' => 'active',
    ]);

    $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'password',
    ])->assertRedirect(route('two-factor.login'));

    $user->update(['status' => 'pending']);

    $this->post(route('two-factor.login'), [
        'code' => app(Google2FA::class)->getCurrentOtp($secret),
    ])->assertRedirect(route('login'));

    $this->assertGuest();
    $this->get(route('login'))->assertInertia(fn (Assert $page) => $page
        ->component('auth/login')
        ->where('accountNotice', 'Your registration is awaiting administrator approval.'));
});

test('unverified administrators with active accounts can authenticate', function () {
    $admin = User::factory()->unverified()->create([
        'role' => 'admin',
        'status' => 'active',
    ]);

    $this->post(route('login.store'), [
        'email' => $admin->email,
        'password' => 'password',
    ])->assertRedirect(route('dashboard', absolute: false));

    $this->assertAuthenticatedAs($admin);
    $this->get(route('admin.dashboard'))->assertOk();
});

test('active unverified participants can use participant features', function () {
    $participant = User::factory()->unverified()->create([
        'role' => 'participant',
        'status' => 'active',
    ]);
    Role::findOrCreate('participant');
    $participant->assignRole('participant');

    $this->post(route('login.store'), [
        'email' => $participant->email,
        'password' => 'password',
    ])->assertRedirect(route('dashboard', absolute: false));

    $this->assertAuthenticatedAs($participant);
    $this->get(route('participant.dashboard'))->assertOk();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $response->assertRedirect(route('home'));

    $this->assertGuest();
});

test('users are rate limited', function () {
    $user = User::factory()->create();

    RateLimiter::increment(md5('login'.implode('|', [$user->email, '127.0.0.1'])), amount: 5);

    $response = $this->post(route('login.store'), [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $response->assertTooManyRequests();
});
