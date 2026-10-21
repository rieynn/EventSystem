<?php

namespace Database\Factories;

use App\Models\Event;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Event>
 */
class EventFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->sentence(4),
            'description' => fake()->paragraph(),
            'category' => fake()->randomElement(['Technology', 'Design', 'Business', 'Education']),
            'location' => fake()->address(),
            'event_date' => now()->addDays(rand(1, 30)),
            'capacity' => fake()->numberBetween(20, 200),
            'status' => 'published',
            'created_by' => User::factory(),
        ];
    }
}
