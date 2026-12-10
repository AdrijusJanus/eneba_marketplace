<?php

namespace App\Models;

use Database\Factories\DiscountCodeFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class DiscountCode extends Model
{
    /** @use HasFactory<DiscountCodeFactory> */
    use HasFactory;

    public const TYPE_PERCENT = 'percent';

    public const TYPE_FIXED = 'fixed';

    protected $fillable = ['code', 'type', 'value', 'min_subtotal', 'expires_at', 'is_active'];

    protected function casts(): array
    {
        return [
            'value' => 'decimal:2',
            'min_subtotal' => 'decimal:2',
            'expires_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    public function isUsable(): bool
    {
        return $this->is_active && ($this->expires_at === null || $this->expires_at->isFuture());
    }

    /** Minimum subtotal in cents, or 0 when there is none. */
    public function minSubtotalCents(): int
    {
        return $this->min_subtotal === null ? 0 : (int) round((float) $this->min_subtotal * 100);
    }

    /** The discount for a subtotal, in cents; never more than the subtotal. */
    public function discountCents(int $subtotalCents): int
    {
        $discount = $this->type === self::TYPE_PERCENT
            ? (int) round($subtotalCents * (float) $this->value / 100)
            : (int) round((float) $this->value * 100);

        return min($discount, $subtotalCents);
    }

    /** E.g. "10% off" or "€5.00 off orders over €20.00". */
    public function description(string $currency): string
    {
        $amount = $this->type === self::TYPE_PERCENT
            ? rtrim(rtrim(number_format((float) $this->value, 2), '0'), '.').'% off'
            : number_format((float) $this->value, 2).' '.$currency.' off';

        return $this->min_subtotal === null
            ? $amount
            : $amount.' orders over '.number_format((float) $this->min_subtotal, 2).' '.$currency;
    }
}
