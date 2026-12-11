<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database. Safe to run repeatedly (start.sh runs it
     * on every deploy): each seeder only adds what is missing.
     */
    public function run(): void
    {
        $this->call([ProductSeeder::class, GenreSeeder::class, OfferSeeder::class, DiscountCodeSeeder::class]);

        // A known login (password "password") is handy locally, but must not exist on a public site.
        if (! app()->isProduction() && ! User::query()->where('email', 'test@example.com')->exists()) {
            User::factory()->create([
                'name' => 'Test User',
                'email' => 'test@example.com',
            ]);
        }
    }
}
