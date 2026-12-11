<?php

namespace App\Services\Homepage\Blocks;

use App\Services\Homepage\HomepageBlock;
use App\Services\Store\ProductSort;
use Illuminate\Database\Eloquent\Builder;

/** Rated products, best rated first. */
class TopRatedBlock extends HomepageBlock
{
    public function filter(Builder $query): void
    {
        $query->whereNotNull('rating');
    }

    public function sort(): ProductSort
    {
        return ProductSort::TopRated;
    }
}
