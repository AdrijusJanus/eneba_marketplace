<?php

namespace Tests\Feature;

use App\Mail\OrderCompleted;
use App\Models\DiscountCode;
use App\Models\Offer;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class CheckoutTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->user = User::factory()->create(['email' => 'buyer@example.com']);
    }

    private function addToCart(float $price, int $quantity = 1, int $stock = 10): Offer
    {
        $offer = Offer::factory()->for(Product::factory()->state(['title' => "Game {$price}"]))->create(['price' => $price, 'stock' => $stock]);
        $this->actingAs($this->user)->postJson('/api/cart/items', ['offer_id' => $offer->id, 'quantity' => $quantity])->assertCreated();

        return $offer;
    }

    public function test_lists_banks(): void
    {
        $this->actingAs($this->user)->getJson('/api/checkout/payment-methods')
            ->assertOk()
            ->assertJsonPath('data.0.key', 'swedbank')
            ->assertJsonStructure(['data' => [['key', 'name']]]);
    }

    public function test_checkout_requires_login(): void
    {
        $this->postJson('/api/checkout', ['payment_method' => 'seb'])->assertUnauthorized();
    }

    public function test_payment_method_must_be_a_listed_bank(): void
    {
        $this->addToCart(10);

        $this->actingAs($this->user)->postJson('/api/checkout', [])
            ->assertUnprocessable()->assertJsonValidationErrors('payment_method');
        $this->actingAs($this->user)->postJson('/api/checkout', ['payment_method' => 'fake-bank'])
            ->assertUnprocessable()->assertJsonValidationErrors('payment_method');
    }

    public function test_empty_cart_cannot_be_checked_out(): void
    {
        $this->actingAs($this->user)->postJson('/api/checkout', ['payment_method' => 'seb'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.cart.0', 'Your cart is empty.');
    }

    public function test_successful_checkout_creates_a_paid_order_and_emails_the_keys(): void
    {
        DiscountCode::factory()->create(['code' => 'TEN', 'type' => 'percent', 'value' => 10]);
        $a = $this->addToCart(20, quantity: 2, stock: 5);
        $b = $this->addToCart(10);
        $this->actingAs($this->user)->postJson('/api/cart/discount', ['code' => 'TEN'])->assertOk();

        $response = $this->actingAs($this->user)->postJson('/api/checkout', ['payment_method' => 'seb'])
            ->assertCreated()
            ->assertJsonPath('data.email', 'buyer@example.com')
            ->assertJsonPath('data.total.amount', 45)
            ->assertJsonCount(2, 'data.items')
            ->assertJsonMissingPath('data.items.0.keys');

        $order = Order::with('items')->where('number', $response->json('data.number'))->firstOrFail();
        $this->assertSame(Order::STATUS_PAID, $order->status);
        $this->assertSame('seb', $order->payment_method);
        $this->assertSame('TEN', $order->discount_code);
        $this->assertEquals(50, $order->subtotal);
        $this->assertEquals(5, $order->discount);
        $this->assertCount(2, $order->items->firstWhere('offer_id', $a->id)->keys);

        // Stock went down and the cart is empty again.
        $this->assertSame(3, $a->fresh()->stock);
        $this->assertSame(9, $b->fresh()->stock);
        $this->actingAs($this->user)->getJson('/api/cart')
            ->assertJsonPath('data.items', [])
            ->assertJsonPath('data.discount', null);

        Mail::assertSent(OrderCompleted::class, fn (OrderCompleted $mail) => $mail->hasTo('buyer@example.com')
            && $mail->order->is($order));
    }

    public function test_order_items_keep_the_price_paid_even_if_the_offer_changes_later(): void
    {
        $offer = $this->addToCart(15);
        $this->actingAs($this->user)->postJson('/api/checkout', ['payment_method' => 'revolut'])->assertCreated();

        $offer->update(['price' => 99]);

        $this->assertEquals(15, Order::first()->items->first()->unit_price);
    }

    public function test_checkout_fails_without_charging_when_stock_ran_out(): void
    {
        $offer = $this->addToCart(10, quantity: 3, stock: 5);
        $offer->update(['stock' => 2]);

        $this->actingAs($this->user)->postJson('/api/checkout', ['payment_method' => 'seb'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('cart');

        $this->assertSame(0, Order::count());
        $this->assertSame(2, $offer->fresh()->stock);
        Mail::assertNothingSent();
    }
}
