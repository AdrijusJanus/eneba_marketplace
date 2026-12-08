<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductIndexRequest;
use App\Http\Resources\ProductResource;
use App\Services\Store\ProductCatalog;
use App\Services\Store\ProductSort;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ProductController extends Controller
{
    private const DEFAULT_PER_PAGE = 24;

    public function __construct(private readonly ProductCatalog $catalog) {}

    public function index(ProductIndexRequest $request): AnonymousResourceCollection
    {
        $products = $this->catalog->search(
            $request->safe()->only(['q', 'platforms', 'regions', 'genres', 'price_min', 'price_max']),
            ProductSort::tryFrom((string) $request->validated('sort')) ?? ProductSort::Newest,
            (int) ($request->validated('per_page') ?? self::DEFAULT_PER_PAGE),
        );

        return ProductResource::collection($products);
    }

    public function filters(): JsonResponse
    {
        return response()->json($this->catalog->filterOptions());
    }
}
