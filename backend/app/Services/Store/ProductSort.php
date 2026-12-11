<?php

namespace App\Services\Store;

use Illuminate\Database\Eloquent\Builder;

enum ProductSort: string
{
    case Relevance = 'relevance';
    case Newest = 'newest';
    case Oldest = 'oldest';
    case NameAsc = 'name_asc';
    case NameDesc = 'name_desc';
    case BestSelling = 'best_selling';
    case TopRated = 'top_rated';
    case BiggestDiscount = 'biggest_discount';

    /**
     * Order a product query. Relevance needs the search ranking, so ProductCatalog
     * handles it; here it falls back to newest first.
     */
    public function apply(Builder $query): void
    {
        match ($this) {
            self::NameAsc => $query->orderBy('title'),
            self::NameDesc => $query->orderByDesc('title'),
            // Products without a release date go last in both directions.
            self::Relevance, self::Newest => $query->orderByRaw('release_date IS NULL')->orderByDesc('release_date'),
            self::Oldest => $query->orderByRaw('release_date IS NULL')->orderBy('release_date'),
            self::BestSelling => $query->orderByDesc('sales_count'),
            // Unrated products go last; ties go to the better seller.
            self::TopRated => $query->orderByRaw('rating IS NULL')->orderByDesc('rating')->orderByDesc('sales_count'),
            // Largest share off first; products without a discount go last.
            self::BiggestDiscount => $query->orderByRaw('original_price IS NULL OR original_price <= price')
                ->orderByRaw('(original_price - price) / original_price DESC'),
        };
    }
}
