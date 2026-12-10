<?php

namespace Database\Seeders;

use App\Models\DiscountCode;
use Illuminate\Database\Seeder;

class DiscountCodeSeeder extends Seeder
{
    public function run(): void
    {
        $codes = [
            ['code' => 'WELCOME10', 'type' => DiscountCode::TYPE_PERCENT, 'value' => 10, 'min_subtotal' => null, 'expires_at' => null],
            ['code' => 'SAVE5', 'type' => DiscountCode::TYPE_FIXED, 'value' => 5, 'min_subtotal' => 20, 'expires_at' => null],
            ['code' => 'BIGDEAL20', 'type' => DiscountCode::TYPE_PERCENT, 'value' => 20, 'min_subtotal' => 100, 'expires_at' => null],
            ['code' => 'EXPIRED15', 'type' => DiscountCode::TYPE_PERCENT, 'value' => 15, 'min_subtotal' => null, 'expires_at' => now()->subDay()],
        ];

        foreach ($codes as $code) {
            DiscountCode::updateOrCreate(['code' => $code['code']], $code + ['is_active' => true]);
        }
    }
}
