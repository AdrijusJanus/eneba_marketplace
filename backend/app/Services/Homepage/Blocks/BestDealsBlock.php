<?php

namespace App\Services\Homepage\Blocks;

use App\Models\Product;
use App\Services\Homepage\HomepageBlock;
use Illuminate\Support\Collection;

class BestDealsBlock implements HomepageBlock
{
    public function items(int $limit): Collection
    {
        return Product::query()
            ->active()
            ->discounted()
            ->orderByRaw('(original_price - price) / original_price DESC')
            ->limit($limit)
            ->get();
    }
}
