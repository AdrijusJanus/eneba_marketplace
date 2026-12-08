<?php

use App\Services\Homepage\Blocks\BestDealsBlock;
use App\Services\Homepage\Blocks\BestSellersBlock;
use App\Services\Homepage\Blocks\NewReleasesBlock;
use App\Services\Homepage\Blocks\TopRatedBlock;

return [

    /*
    |--------------------------------------------------------------------------
    | Homepage blocks
    |--------------------------------------------------------------------------
    |
    | The sections shown on the homepage, in display order. Each block has its
    | own service that loads its items. To add, remove or reorder a section,
    | change this list; the frontend renders whatever the API returns.
    |
    */

    'blocks' => [
        'best-sellers' => [
            'service' => BestSellersBlock::class,
            'title' => 'Best sellers',
            'subtitle' => 'What other players are buying right now',
            'limit' => 12,
        ],
        'best-deals' => [
            'service' => BestDealsBlock::class,
            'title' => 'Best deals',
            'subtitle' => 'The biggest discounts on the marketplace',
            'limit' => 12,
        ],
        'new-releases' => [
            'service' => NewReleasesBlock::class,
            'title' => 'New releases',
            'subtitle' => 'Recently released games',
            'limit' => 12,
        ],
        'top-rated' => [
            'service' => TopRatedBlock::class,
            'title' => 'Top rated',
            'subtitle' => 'Highest rated by buyers',
            'limit' => 12,
        ],
    ],

];
