<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/** Made-up accounts for development, all with the password "password". */
class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::factory(10)->create();
        User::factory()->create(['name' => 'Test User', 'email' => 'test@example.com']);
    }
}
