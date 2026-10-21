<?php

use Laravel\Fortify\Features;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;

beforeEach(function () {
    $this->skipUnlessFortifyHas(Features::registration());
});

test('registration screen can be rendered', function () {
    $response = $this->get(route('register'));

    $response->assertOk();
});

test('new users can register', function () {
    Notification::fake();

    $response = $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'A a1!bcd',
        'password_confirmation' => 'A a1!bcd',
        'role' => 'super-admin',
    ]);

    $user = User::where('email', 'test@example.com')->firstOrFail();

    $this->assertGuest();
    $response->assertRedirect(route('login'));
    $response->assertSessionHas('status', 'Registration submitted. Your account will be available after an administrator approves it.');
    $this->assertDatabaseHas('users', [
        'id' => $user->id,
        'role' => 'participant',
        'status' => 'pending',
        'email_verified_at' => null,
    ]);
    expect(Hash::check('A a1!bcd', $user->password))->toBeTrue()
        ->and($user->getRoleNames()->all())->toBe(['participant']);

    Notification::assertNothingSent();
});

test('registration validates required fields and password confirmation', function () {
    $this->post(route('register.store'), [])
        ->assertSessionHasErrors(['name', 'email', 'password']);

    $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => 'ValidPass1!',
        'password_confirmation' => 'DifferentPass1!',
    ])->assertSessionHasErrors('password');
});

test('registration rejects invalid and already-used email addresses', function () {
    User::factory()->create(['email' => 'existing@example.com']);

    $invalidEmailResponse = $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'not-an-email',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $invalidEmailResponse->assertSessionHasErrors('email');

    $duplicateEmailResponse = $this->post(route('register.store'), [
        'name' => 'Another User',
        'email' => 'existing@example.com',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $duplicateEmailResponse->assertSessionHasErrors('email');
});

test('registration rejects passwords that do not meet the password policy', function (
    string $password,
    string $message
) {
    $this->post(route('register.store'), [
        'name' => 'Test User',
        'email' => 'test@example.com',
        'password' => $password,
        'password_confirmation' => $password,
    ])->assertSessionHasErrors('password');

    expect(session('errors')->first('password'))->toContain($message);
})->with([
    'too short' => ['Aa1!', 'at least 8 characters'],
    'missing uppercase' => ['validpass1!', 'uppercase and one lowercase'],
    'missing lowercase' => ['VALIDPASS1!', 'uppercase and one lowercase'],
    'missing number' => ['ValidPass!', 'at least one number'],
    'missing symbol' => ['ValidPass1', 'at least one symbol'],
]);
