<?php

namespace App\Services\Homepage\Blocks;

use App\Services\Homepage\HomepageBlock;
use App\Services\Store\ProductSort;
use Illuminate\Database\Eloquent\Builder;

/** Released games, most recent first. */
class NewReleasesBlock extends HomepageBlock
{
    public function filter(Builder $query): void
    {
        $query->whereNotNull('release_date')->where('release_date', '<=', now());
    }

    public function sort(): ProductSort
    {
        return ProductSort::Newest;
    }
}
