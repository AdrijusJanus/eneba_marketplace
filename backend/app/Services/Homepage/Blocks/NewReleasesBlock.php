<?php

namespace App\Services\Homepage\Blocks;

use App\Models\Product;
use App\Services\Homepage\HomepageBlock;
use Illuminate\Support\Collection;

class NewReleasesBlock implements HomepageBlock
{
    public function items(int $limit): Collection
    {
        return Product::query()
            ->active()
            ->whereNotNull('release_date')
            ->where('release_date', '<=', now())
            ->orderByDesc('release_date')
            ->limit($limit)
            ->get();
    }
}
