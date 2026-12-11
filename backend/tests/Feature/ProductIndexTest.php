<?php

namespace Tests\Feature;

use App\Models\Genre;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductIndexTest extends TestCase
{
    use RefreshDatabase;

    private function product(array $attributes): Product
    {
        return Product::factory()->create($attributes + ['slug' => $attributes['title']]);
    }

    /**
     * @return list<string>
     */
    private function titles(string $query = ''): array
    {
        return $this->getJson('/api/products'.$query)->assertOk()->json('data.*.title');
    }

    public function test_lists_active_products_paginated(): void
    {
        Product::factory()->count(5)->create();
        Product::factory()->inactive()->create();

        $this->getJson('/api/products?per_page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 5)
            ->assertJsonPath('meta.last_page', 3);
    }

    public function test_searches_by_name(): void
    {
        $this->product(['title' => 'Space Raiders']);
        $this->product(['title' => 'Farm Life']);

        $this->assertSame(['Space Raiders'], $this->titles('?q=raid'));
    }

    public function test_search_copes_with_typos_and_partial_names(): void
    {
        $this->product(['title' => 'Space Raiders']);
        $this->product(['title' => 'Farm Life']);

        $this->assertSame(['Space Raiders'], $this->titles('?q=sapce'));
        $this->assertSame(['Space Raiders'], $this->titles('?q=spa+raid'));
        $this->assertSame([], $this->titles('?q=zombie'));
    }

    public function test_search_results_are_ordered_by_best_match_by_default(): void
    {
        $this->product(['title' => 'Space Raiders Deluxe Edition', 'release_date' => '2025-01-01']);
        $this->product(['title' => 'Space Raiders', 'release_date' => '2020-01-01']);
        $this->product(['title' => 'Spice Raiders', 'release_date' => '2024-01-01']);

        $this->assertSame(
            ['Space Raiders', 'Space Raiders Deluxe Edition', 'Spice Raiders'],
            $this->titles('?q=space+raiders'),
        );

        // An explicit sort still applies to the matches.
        $this->assertSame(
            ['Space Raiders Deluxe Edition', 'Spice Raiders', 'Space Raiders'],
            $this->titles('?q=space+raiders&sort=newest'),
        );
    }

    public function test_search_combines_with_filters(): void
    {
        $this->product(['title' => 'Space Raiders', 'platform' => 'Steam']);
        $this->product(['title' => 'Space Raiders Xbox', 'platform' => 'Xbox']);

        $this->assertSame(['Space Raiders Xbox'], $this->titles('?q=spcae&platforms[]=Xbox'));
    }

    public function test_search_with_only_symbols_finds_nothing(): void
    {
        $this->product(['title' => '100% Orange']);

        $this->assertSame([], $this->titles('?q=%25'));
    }

    public function test_filters_by_platform_region_and_price(): void
    {
        $this->product(['title' => 'A', 'platform' => 'Steam', 'region' => 'Europe', 'price' => 10]);
        $this->product(['title' => 'B', 'platform' => 'Steam', 'region' => 'Global', 'price' => 10]);
        $this->product(['title' => 'C', 'platform' => 'Xbox', 'region' => 'Europe', 'price' => 10]);
        $this->product(['title' => 'D', 'platform' => 'Steam', 'region' => 'Europe', 'price' => 99]);

        $titles = $this->titles('?platforms[]=Steam&regions[]=Europe&price_min=5&price_max=20');

        $this->assertSame(['A'], $titles);
    }

    public function test_filters_by_genre(): void
    {
        $rpg = Genre::factory()->create(['name' => 'RPG', 'slug' => 'rpg']);
        $racing = Genre::factory()->create(['name' => 'Racing', 'slug' => 'racing']);
        $this->product(['title' => 'Quest'])->genres()->attach($rpg);
        $this->product(['title' => 'Speed'])->genres()->attach($racing);
        $this->product(['title' => 'Both'])->genres()->attach([$rpg->id, $racing->id]);

        $this->assertEqualsCanonicalizing(['Quest', 'Both'], $this->titles('?genres[]=rpg'));
    }

    public function test_sorts_by_name_and_release_date(): void
    {
        $this->product(['title' => 'Beta', 'release_date' => '2022-01-01']);
        $this->product(['title' => 'Alpha', 'release_date' => '2024-01-01']);
        $this->product(['title' => 'Gamma', 'release_date' => '2020-01-01']);
        $this->product(['title' => 'Undated', 'release_date' => null]);

        $this->assertSame(['Alpha', 'Beta', 'Gamma', 'Undated'], $this->titles('?sort=name_asc'));
        $this->assertSame(['Undated', 'Gamma', 'Beta', 'Alpha'], $this->titles('?sort=name_desc'));
        $this->assertSame(['Alpha', 'Beta', 'Gamma', 'Undated'], $this->titles('?sort=newest'));
        $this->assertSame(['Gamma', 'Beta', 'Alpha', 'Undated'], $this->titles('?sort=oldest'));
    }

    public function test_rejects_invalid_parameters(): void
    {
        $this->getJson('/api/products?sort=random&price_min=50&price_max=10&per_page=500')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['sort', 'price_max', 'per_page']);
    }

    public function test_filter_options_list_values_with_counts(): void
    {
        $rpg = Genre::factory()->create(['name' => 'RPG', 'slug' => 'rpg']);
        Genre::factory()->create(['name' => 'Unused', 'slug' => 'unused']);
        $this->product(['title' => 'A', 'platform' => 'Steam', 'region' => 'Europe', 'price' => 5])->genres()->attach($rpg);
        $this->product(['title' => 'B', 'platform' => 'Steam', 'region' => 'Global', 'price' => 30]);
        $this->product(['title' => 'C', 'platform' => 'Xbox', 'region' => 'Global', 'price' => 12]);

        $this->getJson('/api/products/filters')
            ->assertOk()
            ->assertJsonPath('platforms', [['value' => 'Steam', 'count' => 2], ['value' => 'Xbox', 'count' => 1]])
            ->assertJsonPath('regions', [['value' => 'Europe', 'count' => 1], ['value' => 'Global', 'count' => 2]])
            ->assertJsonPath('genres', [['value' => 'rpg', 'label' => 'RPG', 'count' => 1]])
            ->assertJsonPath('price.min', 5)
            ->assertJsonPath('price.max', 30);
    }

    public function test_cards_carry_the_cheapest_offer_in_stock(): void
    {
        $product = $this->product(['title' => 'Stocked']);
        \App\Models\Offer::factory()->for($product)->create(['price' => 5, 'stock' => 0]);
        $cheapest = \App\Models\Offer::factory()->for($product)->create(['price' => 8, 'stock' => 3]);
        \App\Models\Offer::factory()->for($product)->create(['price' => 12, 'stock' => 3]);
        $this->product(['title' => 'Sold out']);

        $this->getJson('/api/products?sort=name_desc')
            ->assertOk()
            ->assertJsonPath('data.0.offer_id', $cheapest->id)
            ->assertJsonPath('data.1.offer_id', null);

        $this->getJson('/api/homepage')->assertOk();
    }

    public function test_show_all_lists_every_product_of_a_homepage_section(): void
    {
        $this->product(['title' => 'Half off', 'price' => 10, 'original_price' => 20]);
        $this->product(['title' => 'Tenth off', 'price' => 9, 'original_price' => 10]);
        $this->product(['title' => 'Full price', 'price' => 30, 'original_price' => null]);

        // The homepage section links to the store with its own collection and order...
        $link = collect($this->getJson('/api/homepage')->json('blocks'))->firstWhere('key', 'best-deals')['store_query'];
        $this->assertSame(['collection' => 'best-deals', 'sort' => 'biggest_discount'], $link);

        // ...and the store shows exactly that section's products, in that order.
        $this->getJson('/api/products?'.http_build_query($link))
            ->assertOk()
            ->assertJsonPath('data.*.title', ['Half off', 'Tenth off'])
            ->assertJsonPath('collection', ['key' => 'best-deals', 'title' => 'Best deals']);
    }

    public function test_collection_combines_with_other_filters_and_sorts(): void
    {
        $this->product(['title' => 'Steam seller', 'platform' => 'Steam', 'sales_count' => 50]);
        $this->product(['title' => 'Xbox seller', 'platform' => 'Xbox', 'sales_count' => 90]);
        $this->product(['title' => 'Unsold', 'platform' => 'Steam', 'sales_count' => 0]);

        $this->assertSame(['Xbox seller', 'Steam seller'], $this->titles('?collection=best-sellers&sort=best_selling'));
        $this->assertSame(['Steam seller'], $this->titles('?collection=best-sellers&platforms[]=Steam'));
        $this->assertSame(['Steam seller', 'Xbox seller'], $this->titles('?collection=best-sellers&sort=name_asc'));
    }

    public function test_sorts_by_rating(): void
    {
        $this->product(['title' => 'Good', 'rating' => 4.1]);
        $this->product(['title' => 'Unrated', 'rating' => null]);
        $this->product(['title' => 'Great', 'rating' => 4.9]);

        $this->assertSame(['Great', 'Good', 'Unrated'], $this->titles('?sort=top_rated'));
    }

    public function test_rejects_an_unknown_collection(): void
    {
        $this->getJson('/api/products?collection=nope')->assertUnprocessable()->assertJsonValidationErrors('collection');
    }
}
