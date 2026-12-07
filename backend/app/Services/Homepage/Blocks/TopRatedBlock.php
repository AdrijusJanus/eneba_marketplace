<?php

namespace App\Services\Homepage\Blocks;

use App\Models\Product;
use App\Services\Homepage\HomepageBlock;
use Illuminate\Support\Collection;

class TopRatedBlock implements HomepageBlock
{
    public function items(int $limit): Collection
    {
        return Product::query()
            ->active()
            ->whereNotNull('rating')
            ->orderByDesc('rating')
            ->orderByDesc('sales_count')
            ->limit($limit)
            ->get();
    }
}
