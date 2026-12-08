<?php

namespace Tests\Feature;

use App\Models\Genre;
use App\Models\Offer;
use App\Models\Product;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProductShowTest extends TestCase
{
    use RefreshDatabase;

    public function test_shows_product_details_with_genres_and_offers(): void
    {
        $product = Product::factory()->create(['title' => 'Space Raiders', 'developer' => 'Nova Studio']);
        $product->genres()->attach(Genre::factory()->create(['name' => 'Shooter', 'slug' => 'shooter']));
        Offer::factory()->for($product)->create(['seller_name' => 'KeyVault', 'price' => 19.99, 'stock' => 3]);

        $this->getJson("/api/products/{$product->id}")
            ->assertOk()
            ->assertJsonPath('data.title', 'Space Raiders')
            ->assertJsonPath('data.developer', 'Nova Studio')
            ->assertJsonPath('data.genres', [['slug' => 'shooter', 'name' => 'Shooter']])
            ->assertJsonPath('data.offers.0.seller.name', 'KeyVault')
            ->assertJsonPath('data.offers.0.price.amount', 19.99)
            ->assertJsonPath('data.offers.0.stock', 3)
            ->assertJsonStructure(['data' => ['description', 'publisher', 'offers' => [[
                'id', 'seller' => ['name', 'rating', 'reviews_count'], 'price' => ['amount', 'currency'], 'stock',
            ]]]]);
    }

    public function test_offers_are_cheapest_first_and_only_available_ones(): void
    {
        $product = Product::factory()->create();
        Offer::factory()->for($product)->create(['seller_name' => 'Mid', 'price' => 20]);
        Offer::factory()->for($product)->create(['seller_name' => 'Cheap', 'price' => 10]);
        Offer::factory()->for($product)->create(['seller_name' => 'High', 'price' => 30]);
        Offer::factory()->for($product)->outOfStock()->create(['seller_name' => 'Empty', 'price' => 5]);
        Offer::factory()->for($product)->inactive()->create(['seller_name' => 'Hidden', 'price' => 6]);

        $sellers = $this->getJson("/api/products/{$product->id}")->assertOk()->json('data.offers.*.seller.name');

        $this->assertSame(['Cheap', 'Mid', 'High'], $sellers);
    }

    public function test_product_price_follows_its_cheapest_available_offer(): void
    {
        $product = Product::factory()->create(['price' => 50]);

        $offer = Offer::factory()->for($product)->create(['price' => 30]);
        $this->assertEquals(30, $product->fresh()->price);

        Offer::factory()->for($product)->create(['price' => 25]);
        $this->assertEquals(25, $product->fresh()->price);

        Offer::factory()->for($product)->outOfStock()->create(['price' => 1]);
        $this->assertEquals(25, $product->fresh()->price);

        $offer->update(['price' => 12]);
        $this->assertEquals(12, $product->fresh()->price);

        $offer->delete();
        $this->assertEquals(25, $product->fresh()->price);
    }

    public function test_missing_or_inactive_products_return_404(): void
    {
        $inactive = Product::factory()->inactive()->create();

        $this->getJson('/api/products/999999')->assertNotFound();
        $this->getJson("/api/products/{$inactive->id}")->assertNotFound();
    }

    public function test_deleting_a_product_deletes_its_offers(): void
    {
        $product = Product::factory()->create();
        Offer::factory()->for($product)->count(2)->create();

        $product->delete();

        $this->assertSame(0, Offer::count());
    }
}
