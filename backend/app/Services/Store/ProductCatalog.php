<?php

namespace App\Services\Store;

use App\Models\Genre;
use App\Models\Product;
use App\Services\Search\FuzzyMatcher;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/**
 * Lists the marketplace's products for the store page.
 */
class ProductCatalog
{
    /** Most search matches considered, best first. */
    private const MAX_SEARCH_RESULTS = 500;

    public function __construct(private readonly FuzzyMatcher $matcher) {}

    /**
     * @param  array{q?: ?string, platforms?: ?array<int, string>, regions?: ?array<int, string>, genres?: ?array<int, string>, price_min?: mixed, price_max?: mixed}  $filters
     * @return LengthAwarePaginator<int, Product>
     */
    public function search(array $filters, ProductSort $sort, int $perPage): LengthAwarePaginator
    {
        $query = Product::query()->active();
        $this->applyFilters($query, $filters);

        $ranking = null;
        if (filled($filters['q'] ?? null)) {
            // Rank the names of the products the filters allow, then keep only matches.
            $ranking = array_slice(
                array_keys($this->matcher->rank($filters['q'], (clone $query)->pluck('title', 'id'))),
                0,
                self::MAX_SEARCH_RESULTS,
            );
            $query->whereIn('id', $ranking === [] ? [0] : $ranking);
        }

        $this->applySort($query, $sort, $ranking);

        // Cards carry the cheapest offer so "Add to cart" works straight from them.
        return $query->with('cheapestOffer')->paginate($perPage)->withQueryString();
    }

    /**
     * @param  array<string, mixed>  $filters
     */
    private function applyFilters(Builder $query, array $filters): void
    {
        if (! empty($filters['platforms'])) {
            $query->whereIn('platform', $filters['platforms']);
        }

        if (! empty($filters['regions'])) {
            $query->whereIn('region', $filters['regions']);
        }

        if (! empty($filters['genres'])) {
            $query->whereHas('genres', fn (Builder $genres) => $genres->whereIn('slug', $filters['genres']));
        }

        if (is_numeric($filters['price_min'] ?? null)) {
            $query->where('price', '>=', $filters['price_min']);
        }

        if (is_numeric($filters['price_max'] ?? null)) {
            $query->where('price', '<=', $filters['price_max']);
        }
    }

    /**
     * The options the store's filter sidebar offers, with product counts.
     *
     * @return array{platforms: list<array{value: string, count: int}>, regions: list<array{value: string, count: int}>, genres: list<array{value: string, label: string, count: int}>, price: array{min: float, max: float, currency: string}}
     */
    public function filterOptions(): array
    {
        $facet = fn (string $column) => Product::query()->active()
            ->selectRaw("{$column} as value, count(*) as count")
            ->groupBy($column)
            ->orderBy($column)
            ->get()
            ->map(fn ($row) => ['value' => $row->value, 'count' => (int) $row->count])
            ->all();

        $genres = Genre::query()
            ->withCount(['products' => fn (Builder $products) => $products->where('is_active', true)])
            ->orderBy('name')
            ->get()
            ->filter(fn (Genre $genre) => $genre->products_count > 0)
            ->map(fn (Genre $genre) => [
                'value' => $genre->slug,
                'label' => $genre->name,
                'count' => $genre->products_count,
            ])
            ->values()
            ->all();

        $prices = Product::query()->active()->selectRaw('min(price) as min, max(price) as max')->first();

        return [
            'platforms' => $facet('platform'),
            'regions' => $facet('region'),
            'genres' => $genres,
            'price' => [
                'min' => (float) ($prices->min ?? 0),
                'max' => (float) ($prices->max ?? 0),
                'currency' => config('marketplace.currency'),
            ],
        ];
    }

    /**
     * @param  list<int>|null  $ranking  Search matches, best first; null when not searching.
     */
    private function applySort(Builder $query, ProductSort $sort, ?array $ranking): void
    {
        // "Best match" only means something for a search; otherwise show newest first.
        if ($sort === ProductSort::Relevance && $ranking === null) {
            $sort = ProductSort::Newest;
        }

        match ($sort) {
            ProductSort::Relevance => $this->orderByRanking($query, $ranking),
            ProductSort::NameAsc => $query->orderBy('title'),
            ProductSort::NameDesc => $query->orderByDesc('title'),
            // Products without a release date go last in both directions.
            ProductSort::Newest => $query->orderByRaw('release_date IS NULL')->orderByDesc('release_date'),
            ProductSort::Oldest => $query->orderByRaw('release_date IS NULL')->orderBy('release_date'),
        };

        // Stable order when values tie, so pages never repeat or skip products.
        $query->orderBy('id');
    }

    /**
     * Order rows in the ranking's order (best match first).
     *
     * @param  list<int>  $ranking
     */
    private function orderByRanking(Builder $query, array $ranking): void
    {
        if ($ranking === []) {
            return;
        }

        $cases = implode(' ', array_fill(0, count($ranking), 'WHEN ? THEN ?'));
        $bindings = [];
        foreach ($ranking as $position => $id) {
            array_push($bindings, $id, $position);
        }

        $query->orderByRaw("CASE id {$cases} END", $bindings);
    }
}
