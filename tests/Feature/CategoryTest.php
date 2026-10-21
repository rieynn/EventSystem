<?php

use App\Models\Event;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->seed(RolePermissionSeeder::class);

    $this->admin = User::factory()->create(['role' => 'admin']);
    $this->admin->assignRole('admin');

    $this->participant = User::factory()->create(['role' => 'participant']);
    $this->participant->assignRole('participant');
});

test('admin can fetch event categories', function () {
    Event::factory()->create([
        'category' => 'Technology',
        'created_by' => $this->admin->id,
    ]);
    Event::factory()->create([
        'category' => 'Workshops',
        'created_by' => $this->admin->id,
    ]);

    $response = $this->actingAs($this->admin)->getJson('/admin/categories');

    $response->assertStatus(200);
    $response->assertJson(['Technology', 'Workshops']);
});

test('participant cannot access admin categories endpoint', function () {
    $response = $this->actingAs($this->participant)->get('/admin/categories');

    $response->assertRedirect('/participant/dashboard');
});
