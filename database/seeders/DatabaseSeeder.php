<?php

namespace Database\Seeders;

use App\Models\Event;
use App\Models\EventRegistration;
use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            RolePermissionSeeder::class,
        ]);

        // Create Super Admin User
        $superAdmin = User::firstOrCreate(
            ['email' => 'superadmin@example.com'],
            [
                'name' => 'Super Administrator',
                'password' => bcrypt('password'),
                'role' => 'super-admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        $superAdmin->assignRole('super-admin');

        // Create Admin User
        $admin = User::firstOrCreate(
            ['email' => 'admin@example.com'],
            [
                'name' => 'System Administrator',
                'password' => bcrypt('password'),
                'role' => 'admin',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        $admin->assignRole('admin');

        // Create Participant User
        $participant = User::firstOrCreate(
            ['email' => 'user@example.com'],
            [
                'name' => 'John Participant',
                'password' => bcrypt('password'),
                'role' => 'participant',
                'status' => 'active',
                'email_verified_at' => now(),
            ]
        );
        $participant->assignRole('participant');

        // Admin User (Sarah Jenkins)
        $sarah = User::firstOrCreate(
            ['email' => 'sarah@example.com'],
            ['name' => 'Sarah Jenkins', 'password' => bcrypt('password'), 'role' => 'admin', 'status' => 'active', 'email_verified_at' => now()]
        );
        $sarah->update(['role' => 'admin']);
        $sarah->syncRoles(['admin']);

        // Additional participants
        $participants = [
            User::firstOrCreate(
                ['email' => 'alex@example.com'],
                ['name' => 'Alex Rivera', 'password' => bcrypt('password'), 'role' => 'participant', 'status' => 'active', 'email_verified_at' => now()]
            )->assignRole('participant'),
            User::firstOrCreate(
                ['email' => 'maria@example.com'],
                ['name' => 'Maria Chen', 'password' => bcrypt('password'), 'role' => 'participant', 'status' => 'active', 'email_verified_at' => now()]
            )->assignRole('participant'),
        ];

        // Sample Events
        $eventsData = [
            [
                'title' => 'Web Development Bootcamp',
                'description' => 'An intensive hands-on bootcamp covering HTML, CSS, JavaScript, React, and Laravel. Build a full-stack web application from scratch with guidance from experienced developers.',
                'category' => 'Technology',
                'location' => 'Computer Laboratory 1 - CCS Building',
                'event_date' => now()->addDays(7)->setHour(8)->setMinute(0),
                'end_date' => now()->addDays(7)->setHour(17)->setMinute(0),
                'capacity' => 40,
                'status' => 'published',
                'image_url' => 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80',
                'created_by' => $admin->id,
            ],
            [
                'title' => 'Programming Competition',
                'description' => 'Test your coding skills in this competitive programming event. Solve algorithmic challenges in C++, Java, or Python within a time limit. Open to all skill levels with beginner, intermediate, and advanced divisions.',
                'category' => 'Competition',
                'location' => 'Main Auditorium & Computer Labs',
                'event_date' => now()->addDays(14)->setHour(9)->setMinute(0),
                'end_date' => now()->addDays(14)->setHour(16)->setMinute(0),
                'capacity' => 100,
                'status' => 'published',
                'image_url' => 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=80',
                'created_by' => $admin->id,
            ],
            [
                'title' => 'Cybersecurity Awareness Seminar',
                'description' => 'Learn about the latest cybersecurity threats, best practices for data protection, ethical hacking fundamentals, and how to safeguard personal and organizational digital assets.',
                'category' => 'Seminar',
                'location' => 'Lecture Hall A - IT Building',
                'event_date' => now()->addDays(21)->setHour(13)->setMinute(0),
                'end_date' => now()->addDays(21)->setHour(17)->setMinute(0),
                'capacity' => 80,
                'status' => 'published',
                'image_url' => 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80',
                'created_by' => $admin->id,
            ],
            [
                'title' => 'AI and Machine Learning Seminar',
                'description' => 'Discover the fundamentals of Artificial Intelligence and Machine Learning. Topics include neural networks, natural language processing, computer vision, and real-world AI applications in industry.',
                'category' => 'Seminar',
                'location' => 'Conference Room 2 - Research Center',
                'event_date' => now()->addDays(30)->setHour(9)->setMinute(0),
                'end_date' => now()->addDays(30)->setHour(15)->setMinute(0),
                'capacity' => 60,
                'status' => 'published',
                'image_url' => 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800&auto=format&fit=crop&q=80',
                'created_by' => $admin->id,
            ],
            [
                'title' => 'IT Career and Industry Talk',
                'description' => 'Hear from IT professionals and industry leaders about career paths in software development, cloud computing, data science, and IT management. Includes a Q&A panel and networking session.',
                'category' => 'Talk',
                'location' => 'University Function Hall',
                'event_date' => now()->addDays(45)->setHour(10)->setMinute(0),
                'end_date' => now()->addDays(45)->setHour(16)->setMinute(0),
                'capacity' => 150,
                'status' => 'published',
                'image_url' => 'https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800&auto=format&fit=crop&q=80',
                'created_by' => $admin->id,
            ],
        ];

        foreach ($eventsData as $data) {
            $event = Event::updateOrCreate(['title' => $data['title']], $data);

            // Register default participant for the first 2 events
            if (in_array($data['title'], ['Web Development Bootcamp', 'Programming Competition'])) {
                EventRegistration::firstOrCreate(
                    [
                        'event_id' => $event->id,
                        'user_id' => $participant->id,
                    ],
                    [
                        'status' => 'registered',
                        'ticket_code' => EventRegistration::generateTicketCode(),
                        'registered_at' => now()->subHours(rand(1, 48)),
                    ]
                );
            }

            // Register other participants for the bootcamp
            if ($data['title'] === 'Web Development Bootcamp') {
                foreach ($participants as $p) {
                    EventRegistration::firstOrCreate(
                        [
                            'event_id' => $event->id,
                            'user_id' => $p->id,
                        ],
                        [
                            'status' => 'registered',
                            'ticket_code' => EventRegistration::generateTicketCode(),
                            'registered_at' => now()->subHours(rand(1, 48)),
                        ]
                    );
                }
            }
        }
    }
}
