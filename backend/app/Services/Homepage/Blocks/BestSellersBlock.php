<?php

namespace App\Services\Homepage\Blocks;

use App\Services\Homepage\HomepageBlock;
use App\Services\Store\ProductSort;
use Illuminate\Database\Eloquent\Builder;

/** Products that have sold, most sold first. */
class BestSellersBlock extends HomepageBlock
{
    public function filter(Builder $query): void
    {
        $query->where('sales_count', '>', 0);
    }

    public function sort(): ProductSort
    {
        return ProductSort::BestSelling;
    }
}
