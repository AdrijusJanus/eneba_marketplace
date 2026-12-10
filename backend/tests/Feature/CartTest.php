<?php

namespace Tests\Feature;

use App\Models\Cart;
use App\Models\DiscountCode;
use App\Models\Offer;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CartTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->user = User::factory()->create();
    }

    private function offer(float $price, int $stock = 50): Offer
    {
        return Offer::factory()->for(Product::factory())->create(['price' => $price, 'stock' => $stock]);
    }

    private function cartJson(): \Illuminate\Testing\TestResponse
    {
        return $this->actingAs($this->user)->getJson('/api/cart');
    }

    private const GUEST = '0b6f3c1e-8a52-4d6e-9c1f-2a7b5d9e4f10';

    private const OTHER_GUEST = '7d2e9a4b-1c3f-4e8a-b6d5-9f0c2a1e3b47';

    /** @return array<string, string> */
    private function guest(string $token = self::GUEST): array
    {
        return ['X-Cart-Token' => $token];
    }

    public function test_a_guest_without_a_token_sees_an_empty_cart_but_cannot_change_it(): void
    {
        $this->getJson('/api/cart')->assertOk()->assertJsonPath('data.items', []);
        $this->postJson('/api/cart/items', ['offer_id' => $this->offer(5)->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cart');
        // A malformed token counts as no token.
        $this->postJson('/api/cart/items', ['offer_id' => 1], ['X-Cart-Token' => 'not-a-uuid'])->assertUnprocessable();
    }

    public function test_looking_at_an_empty_guest_cart_stores_nothing(): void
    {
        $this->getJson('/api/cart', $this->guest())->assertOk()->assertJsonPath('data.items', []);

        $this->assertDatabaseCount('carts', 0);
    }

    public function test_a_guest_can_fill_and_change_their_cart_without_logging_in(): void
    {
        $offer = $this->offer(10);

        $item = $this->postJson('/api/cart/items', ['offer_id' => $offer->id], $this->guest())
            ->assertCreated()
            ->json('data.items.0.id');
        $this->patchJson("/api/cart/items/{$item}", ['quantity' => 3], $this->guest())->assertOk();
        $this->postJson('/api/cart/discount', ['code' => DiscountCode::factory()->create(['code' => 'TEN'])->code], $this->guest())
            ->assertOk();

        $this->getJson('/api/cart', $this->guest())
            ->assertJsonPath('data.items.0.quantity', 3)
            ->assertJsonPath('data.discount.code', 'TEN')
            ->assertJsonPath('data.summary.subtotal.amount', 30);
        $this->assertDatabaseHas('carts', ['guest_token' => self::GUEST, 'user_id' => null]);
    }

    public function test_guests_cannot_see_or_change_each_others_carts(): void
    {
        $item = $this->postJson('/api/cart/items', ['offer_id' => $this->offer(10)->id], $this->guest())->json('data.items.0.id');

        $this->getJson('/api/cart', $this->guest(self::OTHER_GUEST))->assertJsonPath('data.items', []);
        $this->deleteJson("/api/cart/items/{$item}", [], $this->guest(self::OTHER_GUEST))->assertNotFound();
        $this->actingAs($this->user)->deleteJson("/api/cart/items/{$item}")->assertNotFound();
    }

    public function test_logging_in_moves_the_guest_cart_into_the_account(): void
    {
        $shared = $this->offer(10);
        $guestOnly = $this->offer(4);
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $shared->id, 'quantity' => 8]);
        $this->app['auth']->forgetGuards();

        $this->postJson('/api/cart/items', ['offer_id' => $shared->id, 'quantity' => 5], $this->guest());
        $this->postJson('/api/cart/items', ['offer_id' => $guestOnly->id], $this->guest());
        $this->postJson('/api/cart/discount', ['code' => DiscountCode::factory()->create(['code' => 'TEN'])->code], $this->guest());

        // The first cart request after logging in still carries the guest token.
        $this->actingAs($this->user)->getJson('/api/cart', $this->guest())
            ->assertOk()
            ->assertJsonCount(2, 'data.items')
            ->assertJsonPath('data.items.0.offer.id', $shared->id)
            ->assertJsonPath('data.items.0.quantity', 10) // 8 + 5, capped at the maximum
            ->assertJsonPath('data.items.1.offer.id', $guestOnly->id)
            ->assertJsonPath('data.discount.code', 'TEN');

        $this->assertDatabaseMissing('carts', ['guest_token' => self::GUEST]);
        $this->assertDatabaseCount('carts', 1);
    }

    public function test_checkout_still_needs_an_account(): void
    {
        $this->postJson('/api/cart/items', ['offer_id' => $this->offer(10)->id], $this->guest());

        $this->postJson('/api/checkout', ['payment_method' => 'seb'], $this->guest())->assertUnauthorized();
    }

    public function test_abandoned_guest_carts_are_pruned(): void
    {
        $this->postJson('/api/cart/items', ['offer_id' => $this->offer(10)->id], $this->guest());
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $this->offer(5)->id]);
        Cart::query()->update(['updated_at' => now()->subDays(31)]);

        $this->artisan('model:prune', ['--model' => [Cart::class]])->assertSuccessful();

        $this->assertDatabaseMissing('carts', ['guest_token' => self::GUEST]);
        $this->assertDatabaseHas('carts', ['user_id' => $this->user->id]);
        $this->assertDatabaseCount('cart_items', 1);
    }

    public function test_new_cart_is_empty(): void
    {
        $this->cartJson()
            ->assertOk()
            ->assertJsonPath('data.items', [])
            ->assertJsonPath('data.summary.total.amount', 0)
            ->assertJsonPath('data.summary.can_checkout', false);
    }

    public function test_adding_items_and_totals(): void
    {
        $a = $this->offer(10.10);
        $b = $this->offer(5.55);

        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $a->id, 'quantity' => 2])->assertCreated();
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $b->id])->assertCreated();
        // Adding the same offer again increases its quantity.
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $a->id])->assertCreated();

        $this->cartJson()
            ->assertJsonCount(2, 'data.items')
            ->assertJsonPath('data.items.0.quantity', 3)
            ->assertJsonPath('data.items.0.line_total.amount', 30.3)
            ->assertJsonPath('data.summary.items_count', 4)
            ->assertJsonPath('data.summary.subtotal.amount', 35.85)
            ->assertJsonPath('data.summary.total.amount', 35.85)
            ->assertJsonPath('data.summary.can_checkout', true);
    }

    public function test_quantity_is_limited_by_stock_and_maximum(): void
    {
        $scarce = $this->offer(10, stock: 2);
        $plenty = $this->offer(10, stock: 100);

        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $scarce->id, 'quantity' => 3])
            ->assertUnprocessable()
            ->assertJsonPath('errors.quantity.0', 'Only 2 left from this seller.');

        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $plenty->id, 'quantity' => 11])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('quantity');
    }

    public function test_unavailable_offers_cannot_be_added(): void
    {
        $empty = $this->offer(10, stock: 0);

        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $empty->id])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('offer_id');
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => 999999])
            ->assertUnprocessable();
    }

    public function test_updating_and_removing_items(): void
    {
        $offer = $this->offer(4);
        $itemId = $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $offer->id])->json('data.items.0.id');

        $this->actingAs($this->user)->patchJson("/api/cart/items/{$itemId}", ['quantity' => 5])
            ->assertOk()
            ->assertJsonPath('data.summary.total.amount', 20);

        $this->actingAs($this->user)->deleteJson("/api/cart/items/{$itemId}")
            ->assertOk()
            ->assertJsonPath('data.items', []);
    }

    public function test_users_cannot_change_other_users_items(): void
    {
        $offer = $this->offer(4);
        $itemId = $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $offer->id])->json('data.items.0.id');

        // Sign the intruder in on the sanctum guard itself: within one test it remembers the first user.
        $intruder = User::factory()->create();
        $this->actingAs($intruder, 'sanctum')->patchJson("/api/cart/items/{$itemId}", ['quantity' => 2])->assertNotFound();
        $this->actingAs($intruder, 'sanctum')->deleteJson("/api/cart/items/{$itemId}")->assertNotFound();
    }

    public function test_items_that_became_unavailable_are_excluded_from_totals(): void
    {
        $offer = $this->offer(10);
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $offer->id]);

        $offer->update(['stock' => 0]);

        $this->cartJson()
            ->assertJsonPath('data.items.0.available', false)
            ->assertJsonPath('data.summary.total.amount', 0)
            ->assertJsonPath('data.summary.can_checkout', false);
    }

    public function test_percent_and_fixed_discount_codes(): void
    {
        DiscountCode::factory()->create(['code' => 'TEN', 'type' => 'percent', 'value' => 10]);
        DiscountCode::factory()->create(['code' => 'FIVE', 'type' => 'fixed', 'value' => 5, 'min_subtotal' => 20]);
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $this->offer(12.50)->id, 'quantity' => 2]);

        $this->actingAs($this->user)->postJson('/api/cart/discount', ['code' => ' ten '])
            ->assertOk()
            ->assertJsonPath('data.discount.code', 'TEN')
            ->assertJsonPath('data.discount.applied', true)
            ->assertJsonPath('data.summary.discount.amount', 2.5)
            ->assertJsonPath('data.summary.total.amount', 22.5);

        $this->actingAs($this->user)->postJson('/api/cart/discount', ['code' => 'FIVE'])
            ->assertOk()
            ->assertJsonPath('data.summary.total.amount', 20);

        $this->actingAs($this->user)->deleteJson('/api/cart/discount')
            ->assertOk()
            ->assertJsonPath('data.discount', null)
            ->assertJsonPath('data.summary.total.amount', 25);
    }

    public function test_invalid_expired_and_too_small_orders_are_rejected(): void
    {
        DiscountCode::factory()->create(['code' => 'OLD', 'expires_at' => now()->subDay()]);
        DiscountCode::factory()->create(['code' => 'BIG', 'min_subtotal' => 100]);
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $this->offer(10)->id]);

        foreach (['NOPE', 'OLD'] as $code) {
            $this->actingAs($this->user)->postJson('/api/cart/discount', ['code' => $code])
                ->assertUnprocessable()
                ->assertJsonPath('errors.code.0', 'This discount code is not valid.');
        }

        $this->actingAs($this->user)->postJson('/api/cart/discount', ['code' => 'BIG'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('code');
    }

    public function test_discount_stops_applying_when_the_cart_shrinks_below_its_minimum(): void
    {
        DiscountCode::factory()->create(['code' => 'FIVE', 'type' => 'fixed', 'value' => 5, 'min_subtotal' => 20]);
        $itemId = $this->actingAs($this->user)
            ->postJson('/api/cart/items', ['offer_id' => $this->offer(10)->id, 'quantity' => 3])
            ->json('data.items.0.id');
        $this->actingAs($this->user)->postJson('/api/cart/discount', ['code' => 'FIVE'])->assertOk();

        $this->actingAs($this->user)->patchJson("/api/cart/items/{$itemId}", ['quantity' => 1])
            ->assertJsonPath('data.discount.applied', false)
            ->assertJsonPath('data.summary.discount.amount', 0)
            ->assertJsonPath('data.summary.total.amount', 10);
    }

    public function test_fixed_discount_never_makes_the_total_negative(): void
    {
        DiscountCode::factory()->create(['code' => 'HUGE', 'type' => 'fixed', 'value' => 50]);
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $this->offer(8)->id]);

        $this->actingAs($this->user)->postJson('/api/cart/discount', ['code' => 'HUGE'])
            ->assertJsonPath('data.summary.total.amount', 0);
    }
}
