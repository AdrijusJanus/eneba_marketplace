<?php

namespace App\Services\Homepage;

use App\Models\Product;
use Illuminate\Support\Collection;

/**
 * A single homepage section. Each implementation owns its own data source.
 */
interface HomepageBlock
{
    /**
     * @return Collection<int, Product>
     */
    public function items(int $limit): Collection;
}
