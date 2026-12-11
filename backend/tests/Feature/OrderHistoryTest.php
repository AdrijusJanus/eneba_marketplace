<?php

namespace Tests\Feature;

use App\Models\Offer;
use App\Models\Product;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class OrderHistoryTest extends TestCase
{
    use RefreshDatabase;

    private function buy(User $user, array $lines, string $bank = 'seb'): void
    {
        foreach ($lines as [$title, $price, $quantity]) {
            $offer = Offer::factory()->for(Product::factory()->state(['title' => $title]))->create(['price' => $price, 'stock' => 20]);
            $this->actingAs($user, 'sanctum')->postJson('/api/cart/items', ['offer_id' => $offer->id, 'quantity' => $quantity])->assertCreated();
        }

        $this->actingAs($user, 'sanctum')->postJson('/api/checkout', ['payment_method' => $bank])->assertCreated();
    }

    public function test_order_history_requires_login(): void
    {
        $this->getJson('/api/orders')->assertUnauthorized();
    }

    public function test_lists_the_users_orders_newest_first(): void
    {
        Mail::fake();
        $user = User::factory()->create();
        $this->buy($user, [['Alpha', 10, 1]], 'swedbank');
        $this->buy($user, [['Beta', 5, 2]], 'revolut');
        $this->buy($user, [['Gamma', 7, 1], ['Delta', 3, 1], ['Epsilon', 1, 1]]);

        $this->actingAs($user, 'sanctum')->getJson('/api/orders')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.title', 'Gamma + 2 more')
            ->assertJsonPath('data.0.items_count', 3)
            ->assertJsonPath('data.0.total.amount', 11)
            ->assertJsonPath('data.0.payment_method.name', 'SEB')
            ->assertJsonPath('data.0.status', 'paid')
            ->assertJsonPath('data.1.title', 'Beta × 2')
            ->assertJsonPath('data.1.payment_method.name', 'Revolut')
            ->assertJsonPath('data.2.title', 'Alpha')
            ->assertJsonPath('data.2.payment_method', ['key' => 'swedbank', 'name' => 'Swedbank'])
            ->assertJsonStructure(['data' => [['id', 'number', 'title', 'status', 'payment_method', 'total' => ['amount', 'currency'], 'created_at']]])
            // Product keys are only sent by email.
            ->assertJsonMissingPath('data.0.items');
    }

    public function test_users_only_see_their_own_orders(): void
    {
        Mail::fake();
        $buyer = User::factory()->create();
        $this->buy($buyer, [['Alpha', 10, 1]]);

        $this->actingAs(User::factory()->create(), 'sanctum')->getJson('/api/orders')
            ->assertOk()
            ->assertJsonPath('data', []);
    }
}
