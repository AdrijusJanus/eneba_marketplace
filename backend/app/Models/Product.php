<?php

namespace App\Models;

use Database\Factories\ProductFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Product extends Model
{
    /** @use HasFactory<ProductFactory> */
    use HasFactory;

    protected $fillable = [
        'title',
        'slug',
        'platform',
        'region',
        'image_url',
        'description',
        'developer',
        'publisher',
        'price',
        'original_price',
        'sales_count',
        'rating',
        'release_date',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'price' => 'decimal:2',
            'original_price' => 'decimal:2',
            'rating' => 'decimal:2',
            'sales_count' => 'integer',
            'release_date' => 'date',
            'is_active' => 'boolean',
        ];
    }

    /**
     * @return BelongsToMany<Genre, $this>
     */
    public function genres(): BelongsToMany
    {
        return $this->belongsToMany(Genre::class);
    }

    /**
     * @return HasMany<Offer, $this>
     */
    public function offers(): HasMany
    {
        return $this->hasMany(Offer::class);
    }

    /**
     * The cheapest offer that can be bought now (ties go to the oldest offer).
     * This is the one a product card adds to the cart.
     */
    public function cheapestOffer(): HasOne
    {
        return $this->hasOne(Offer::class)->ofMany(
            ['price' => 'min', 'id' => 'min'],
            fn (Builder $query) => $query->available(),
        );
    }

    /**
     * Set the product's price to its cheapest available offer. Products
     * without any available offer keep their last known price.
     */
    public function syncPriceFromOffers(): void
    {
        $lowest = $this->offers()->available()->min('price');

        if ($lowest !== null && (float) $lowest !== (float) $this->price) {
            $this->forceFill(['price' => $lowest])->saveQuietly();
        }
    }

    public function scopeActive(Builder $query): void
    {
        $query->where('is_active', true);
    }

    public function scopeDiscounted(Builder $query): void
    {
        $query->whereNotNull('original_price')->whereColumn('original_price', '>', 'price');
    }

    public function discountPercent(): ?int
    {
        if ($this->original_price === null || (float) $this->original_price <= (float) $this->price) {
            return null;
        }

        return (int) round((1 - (float) $this->price / (float) $this->original_price) * 100);
    }
}
