<?php

namespace App\Models;

use Database\Factories\OfferFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * One seller's offer for a product. A product can have many offers.
 */
class Offer extends Model
{
    /** @use HasFactory<OfferFactory> */
    use HasFactory;

    protected $fillable = [
        'product_id',
        'seller_name',
        'seller_rating',
        'seller_reviews_count',
        'price',
        'stock',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'seller_rating' => 'decimal:2',
            'seller_reviews_count' => 'integer',
            'price' => 'decimal:2',
            'stock' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        // Keep the product's price (shown on cards and used by filters) equal
        // to its cheapest available offer.
        static::saved(fn (Offer $offer) => $offer->product?->syncPriceFromOffers());
        static::deleted(fn (Offer $offer) => $offer->product?->syncPriceFromOffers());
    }

    /**
     * @return BelongsTo<Product, $this>
     */
    public function product(): BelongsTo
    {
        return $this->belongsTo(Product::class);
    }

    /** Offers that can be bought right now. */
    public function scopeAvailable(Builder $query): void
    {
        $query->where('is_active', true)->where('stock', '>', 0);
    }
}
