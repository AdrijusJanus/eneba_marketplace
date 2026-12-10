<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A shopping cart. It belongs either to a user, or to a visitor who has not
 * logged in yet (then it has a guest_token and no user).
 */
class Cart extends Model
{
    use MassPrunable;

    /** Guest carts untouched for this many days are deleted by `model:prune`. */
    public const GUEST_CART_DAYS = 30;

    protected $fillable = ['user_id', 'guest_token', 'discount_code_id'];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return HasMany<CartItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(CartItem::class);
    }

    /**
     * @return BelongsTo<DiscountCode, $this>
     */
    public function discountCode(): BelongsTo
    {
        return $this->belongsTo(DiscountCode::class);
    }

    /** Abandoned guest carts; their items go with them (cascade). */
    public function prunable(): Builder
    {
        return static::query()
            ->whereNull('user_id')
            ->where('updated_at', '<', now()->subDays(self::GUEST_CART_DAYS));
    }
}
