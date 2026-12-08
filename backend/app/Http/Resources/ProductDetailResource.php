<?php

namespace App\Http\Resources;

use App\Models\Genre;
use App\Models\Product;
use Illuminate\Http\Request;

/**
 * A product with everything its page shows: details, genres and the
 * sellers' offers (cheapest first).
 *
 * @mixin Product
 */
class ProductDetailResource extends ProductResource
{
    public function toArray(Request $request): array
    {
        return [
            ...parent::toArray($request),
            'description' => $this->description,
            'developer' => $this->developer,
            'publisher' => $this->publisher,
            'genres' => $this->genres->map(fn (Genre $genre) => [
                'slug' => $genre->slug,
                'name' => $genre->name,
            ])->values(),
            'offers' => OfferResource::collection($this->offers),
        ];
    }
}
