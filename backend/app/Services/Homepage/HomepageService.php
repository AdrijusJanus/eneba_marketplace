<?php

namespace App\Services\Homepage;

use App\Http\Resources\ProductResource;
use Illuminate\Contracts\Container\Container;
use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Builds the homepage from the block registry in config/homepage.php.
 * A block that fails or has no items is left out, so one broken
 * data source never takes the whole page down.
 */
class HomepageService
{
    public function __construct(private readonly Container $container) {}

    /**
     * @return list<array<string, mixed>>
     */
    public function blocks(): array
    {
        $blocks = [];

        foreach (array_keys($this->definitions()) as $key) {
            $block = $this->block($key);

            if ($block !== null) {
                $blocks[] = $block;
            }
        }

        return $blocks;
    }

    /**
     * @return array<string, mixed>|null
     */
    public function block(string $key): ?array
    {
        $definition = $this->definitions()[$key] ?? null;

        if ($definition === null) {
            return null;
        }

        try {
            /** @var HomepageBlock $service */
            $service = $this->container->make($definition['service']);
            $items = $service->items((int) $definition['limit']);
        } catch (Throwable $e) {
            Log::error("Homepage block [{$key}] failed.", ['exception' => $e]);

            return null;
        }

        if ($items->isEmpty()) {
            return null;
        }

        return [
            'key' => $key,
            'title' => $definition['title'],
            'subtitle' => $definition['subtitle'] ?? null,
            // "Show all": the store query that lists every product of this block.
            'store_query' => ['collection' => $key, 'sort' => $service->sort()->value],
            // Cards carry the cheapest offer so "Add to cart" works straight from them.
            'items' => ProductResource::collection($items->loadMissing('cheapestOffer'))->resolve(),
        ];
    }

    /** The block for a key, e.g. to filter the store by it; null if unknown. */
    public function service(string $key): ?HomepageBlock
    {
        $definition = $this->definitions()[$key] ?? null;

        return $definition === null ? null : $this->container->make($definition['service']);
    }

    public function title(string $key): ?string
    {
        return $this->definitions()[$key]['title'] ?? null;
    }

    public function has(string $key): bool
    {
        return array_key_exists($key, $this->definitions());
    }

    /**
     * @return array<string, array{service: class-string<HomepageBlock>, title: string, subtitle?: string, limit: int}>
     */
    private function definitions(): array
    {
        return config('homepage.blocks', []);
    }
}
