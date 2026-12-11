<?php

namespace App\Services\Homepage\Blocks;

use App\Services\Homepage\HomepageBlock;
use App\Services\Store\ProductSort;
use Illuminate\Database\Eloquent\Builder;

/** Discounted products, biggest discount first. */
class BestDealsBlock extends HomepageBlock
{
    public function filter(Builder $query): void
    {
        $query->discounted();
    }

    public function sort(): ProductSort
    {
        return ProductSort::BiggestDiscount;
    }
}
