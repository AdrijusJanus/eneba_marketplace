<?php

namespace App\Http\Resources;

use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Product
 */
class ProductResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $currency = config('marketplace.currency');

        return [
            'id' => $this->id,
            'title' => $this->title,
            'slug' => $this->slug,
            'platform' => $this->platform,
            'region' => $this->region,
            'image_url' => $this->image_url,
            'price' => [
                'amount' => (float) $this->price,
                'currency' => $currency,
            ],
            'original_price' => $this->original_price === null ? null : [
                'amount' => (float) $this->original_price,
                'currency' => $currency,
            ],
            'discount_percent' => $this->discountPercent(),
            'rating' => $this->rating === null ? null : (float) $this->rating,
            'sales_count' => $this->sales_count,
            'release_date' => $this->release_date?->toDateString(),
            // The offer a card's "Add to cart" buys; null when nobody has it in stock.
            'offer_id' => $this->cheapestOffer?->id,
        ];
    }
}
