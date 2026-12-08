<?php

namespace Database\Seeders;

use App\Models\Genre;
use App\Models\Product;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class GenreSeeder extends Seeder
{
    private const GENRES = [
        'Action', 'Adventure', 'RPG', 'Strategy', 'Shooter',
        'Sports', 'Racing', 'Simulation', 'Puzzle', 'Horror',
    ];

    public function run(): void
    {
        $genres = collect(self::GENRES)->map(fn (string $name) => Genre::firstOrCreate(
            ['slug' => Str::slug($name)],
            ['name' => $name],
        ));

        // Give every product without a genre one to three of them.
        Product::query()->doesntHave('genres')->each(function (Product $product) use ($genres) {
            $product->genres()->attach($genres->random(random_int(1, 3))->pluck('id'));
        });
    }
}
