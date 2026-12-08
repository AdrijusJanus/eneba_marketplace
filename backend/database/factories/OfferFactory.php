<?php

namespace Database\Factories;

use App\Models\Offer;
use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Offer>
 */
class OfferFactory extends Factory
{
    public function definition(): array
    {
        return [
            'product_id' => Product::factory(),
            'seller_name' => Str::studly($this->faker->word().' '.$this->faker->randomElement(['Keys', 'Games', 'Store', 'Deals', 'Market', 'Shop'])),
            'seller_rating' => $this->faker->randomFloat(2, 3.5, 5),
            'seller_reviews_count' => $this->faker->numberBetween(5, 40000),
            'price' => $this->faker->randomFloat(2, 5, 80),
            'stock' => $this->faker->numberBetween(1, 500),
            'is_active' => true,
        ];
    }

    public function outOfStock(): static
    {
        return $this->state(['stock' => 0]);
    }

    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }
}
