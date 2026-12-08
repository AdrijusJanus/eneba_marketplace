<?php

namespace Database\Factories;

use App\Models\Product;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Product>
 */
class ProductFactory extends Factory
{
    public function definition(): array
    {
        $title = Str::title($this->faker->unique()->words(3, true));
        $originalPrice = $this->faker->randomFloat(2, 9, 79);
        $hasDiscount = $this->faker->boolean(60);

        return [
            'title' => $title,
            'slug' => Str::slug($title),
            'platform' => $this->faker->randomElement(['Steam', 'Xbox', 'PlayStation', 'Nintendo', 'EA App', 'Ubisoft Connect']),
            'region' => $this->faker->randomElement(['Global', 'Europe', 'North America']),
            'image_url' => null,
            'description' => $this->faker->paragraphs(3, true),
            'developer' => $this->faker->company(),
            'publisher' => $this->faker->company(),
            'price' => $hasDiscount
                ? round($originalPrice * $this->faker->randomFloat(2, 0.2, 0.9), 2)
                : $originalPrice,
            'original_price' => $hasDiscount ? $originalPrice : null,
            'sales_count' => $this->faker->numberBetween(0, 25000),
            'rating' => $this->faker->randomFloat(2, 2.5, 5),
            'release_date' => $this->faker->dateTimeBetween('-6 years', 'now'),
            'is_active' => true,
        ];
    }

    public function inactive(): static
    {
        return $this->state(['is_active' => false]);
    }
}
