<?php

namespace Database\Seeders;

use App\Models\Product;
use Illuminate\Database\Seeder;

class ProductSeeder extends Seeder
{
    /**
     * Sample catalogue for an empty database. Seeding runs on every deploy
     * (start.sh), so an existing catalogue is left alone.
     */
    public function run(): void
    {
        if (Product::query()->exists()) {
            return;
        }

        Product::factory()->count(40)->create();
    }
}
