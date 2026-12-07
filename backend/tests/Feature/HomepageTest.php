<?php

namespace Tests\Feature;

use App\Models\Product;
use App\Services\Homepage\Blocks\BestSellersBlock;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class HomepageTest extends TestCase
{
    use RefreshDatabase;

    public function test_homepage_returns_blocks_in_configured_order(): void
    {
        Product::factory()->count(12)->create();

        $response = $this->getJson('/api/homepage')->assertOk();

        $keys = collect($response->json('blocks'))->pluck('key')->all();
        $expected = array_values(array_intersect(array_keys(config('homepage.blocks')), $keys));

        $this->assertSame($expected, $keys);
        $response->assertJsonStructure(['blocks' => [['key', 'title', 'subtitle', 'items' => [[
            'id', 'title', 'slug', 'platform', 'region', 'image_url', 'price' => ['amount', 'currency'],
            'original_price', 'discount_percent', 'rating', 'sales_count', 'release_date',
        ]]]]]);
    }

    public function test_best_sellers_are_sorted_by_sales_and_exclude_inactive(): void
    {
        Product::factory()->create(['title' => 'Low', 'slug' => 'low', 'sales_count' => 10]);
        Product::factory()->create(['title' => 'High', 'slug' => 'high', 'sales_count' => 500]);
        Product::factory()->inactive()->create(['title' => 'Hidden', 'slug' => 'hidden', 'sales_count' => 9999]);

        $this->getJson('/api/homepage/blocks/best-sellers')
            ->assertOk()
            ->assertJsonPath('block.items.0.title', 'High')
            ->assertJsonPath('block.items.1.title', 'Low')
            ->assertJsonCount(2, 'block.items');
    }

    public function test_best_deals_only_include_discounted_products_sorted_by_discount(): void
    {
        Product::factory()->create(['slug' => 'full', 'price' => 20, 'original_price' => null]);
        Product::factory()->create(['slug' => 'small', 'price' => 18, 'original_price' => 20]);
        Product::factory()->create(['slug' => 'big', 'price' => 5, 'original_price' => 20]);

        $this->getJson('/api/homepage/blocks/best-deals')
            ->assertOk()
            ->assertJsonCount(2, 'block.items')
            ->assertJsonPath('block.items.0.slug', 'big')
            ->assertJsonPath('block.items.0.discount_percent', 75)
            ->assertJsonPath('block.items.1.slug', 'small');
    }

    public function test_failing_block_is_left_out_without_breaking_the_page(): void
    {
        Product::factory()->count(5)->create();

        $this->mock(BestSellersBlock::class)
            ->shouldReceive('items')
            ->andThrow(new \RuntimeException('Data source down'));

        $keys = collect($this->getJson('/api/homepage')->assertOk()->json('blocks'))->pluck('key');

        $this->assertNotContains('best-sellers', $keys);
        $this->assertNotEmpty($keys);
    }

    public function test_unknown_block_returns_404(): void
    {
        $this->getJson('/api/homepage/blocks/does-not-exist')->assertNotFound();
    }
}
