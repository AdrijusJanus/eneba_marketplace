<?php

namespace App\Services\Homepage;

use App\Models\Product;
use App\Services\Store\ProductSort;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;

/**
 * A single homepage section. Each block says which products belong to it
 * (filter) and in what order (sort): the homepage shows the first few, and
 * the store's "Show all" (?collection=<key>) shows all of them.
 */
abstract class HomepageBlock
{
    /** Limit the query to the products this block is about. */
    abstract public function filter(Builder $query): void;

    abstract public function sort(): ProductSort;

    /**
     * @return Collection<int, Product>
     */
    public function items(int $limit): Collection
    {
        $query = Product::query()->active();
        $this->filter($query);
        $this->sort()->apply($query);

        return $query->orderBy('id')->limit($limit)->get();
    }
}
