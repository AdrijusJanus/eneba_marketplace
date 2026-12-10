<?php

namespace Database\Factories;

use App\Models\DiscountCode;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<DiscountCode>
 */
class DiscountCodeFactory extends Factory
{
    public function definition(): array
    {
        return [
            'code' => Str::upper(Str::random(8)),
            'type' => DiscountCode::TYPE_PERCENT,
            'value' => 10,
            'min_subtotal' => null,
            'expires_at' => null,
            'is_active' => true,
        ];
    }
}
