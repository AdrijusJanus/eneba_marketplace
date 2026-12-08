<?php

namespace Database\Seeders;

use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\Seeder;

class OfferSeeder extends Seeder
{
    /**
     * Fill in details for products that lack them and give every product
     * without offers one to five sellers. The cheapest offer matches the
     * product's current price, so existing prices stay the same.
     */
    public function run(): void
    {
        $faker = fake();

        Product::query()->whereNull('description')->each(function (Product $product) use ($faker) {
            $product->forceFill([
                'description' => $faker->paragraphs(3, true),
                'developer' => $faker->company(),
                'publisher' => $faker->company(),
            ])->saveQuietly();
        });

        Product::query()->doesntHave('offers')->each(function (Product $product) use ($faker) {
            $count = $faker->numberBetween(1, 5);

            for ($i = 0; $i < $count; $i++) {
                $markup = $i === 0 ? 1 : $faker->randomFloat(2, 1.02, 1.35);

                Offer::factory()->for($product)->create([
                    'price' => round((float) $product->price * $markup, 2),
                ]);
            }
        });
    }
}
