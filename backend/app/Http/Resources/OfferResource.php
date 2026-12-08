<?php

namespace App\Http\Resources;

use App\Models\Offer;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Offer
 */
class OfferResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'seller' => [
                'name' => $this->seller_name,
                'rating' => $this->seller_rating === null ? null : (float) $this->seller_rating,
                'reviews_count' => $this->seller_reviews_count,
            ],
            'price' => [
                'amount' => (float) $this->price,
                'currency' => config('marketplace.currency'),
            ],
            'stock' => $this->stock,
        ];
    }
}
