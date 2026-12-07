<?php

namespace App\Services\Homepage\Blocks;

use App\Models\Product;
use App\Services\Homepage\HomepageBlock;
use Illuminate\Support\Collection;

class BestSellersBlock implements HomepageBlock
{
    public function items(int $limit): Collection
    {
        return Product::query()
            ->active()
            ->where('sales_count', '>', 0)
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get();
    }
}
