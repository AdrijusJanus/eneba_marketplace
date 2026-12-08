<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\ProductIndexRequest;
use App\Http\Resources\ProductDetailResource;
use App\Http\Resources\ProductResource;
use App\Models\Product;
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
            ProductSort::tryFrom((string) $request->validated('sort'))
                ?? (filled($request->validated('q')) ? ProductSort::Relevance : ProductSort::Newest),
            (int) ($request->validated('per_page') ?? self::DEFAULT_PER_PAGE),
        );

        return ProductResource::collection($products);
    }

    public function show(Product $product): ProductDetailResource
    {
        abort_unless($product->is_active, 404);

        $product->load([
            'genres' => fn ($genres) => $genres->orderBy('name'),
            'offers' => fn ($offers) => $offers->available()->orderBy('price')->orderByDesc('seller_rating'),
        ]);

        return new ProductDetailResource($product);
    }

    public function filters(): JsonResponse
    {
        return response()->json($this->catalog->filterOptions());
    }
}
