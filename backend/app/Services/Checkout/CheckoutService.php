<?php

namespace App\Services\Checkout;

use App\Mail\OrderCompleted;
use App\Models\CartItem;
use App\Models\Offer;
use App\Models\Order;
use App\Models\User;
use App\Services\Cart\CartService;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Throwable;

/**
 * Turns the user's cart into a paid order. Payment is simulated: the chosen
 * bank is recorded but not contacted.
 */
class CheckoutService
{
    public function __construct(private readonly CartService $carts) {}

    public function placeOrder(User $user, string $paymentMethod): Order
    {
        $order = DB::transaction(function () use ($user, $paymentMethod) {
            $cart = $this->carts->forUser($user);
            $items = $cart->items()->get();

            if ($items->isEmpty()) {
                throw ValidationException::withMessages(['cart' => 'Your cart is empty.']);
            }

            // Lock the offers so two buyers cannot take the same last copies.
            $offers = Offer::query()
                ->whereIn('id', $items->pluck('offer_id'))
                ->with('product')
                ->lockForUpdate()
                ->get()
                ->keyBy('id');

            foreach ($items as $item) {
                $offer = $offers->get($item->offer_id);
                if ($offer === null || ! $offer->is_active || ! $offer->product?->is_active || $offer->stock < $item->quantity) {
                    throw ValidationException::withMessages([
                        'cart' => 'Some items in your cart are no longer available. Please check your cart.',
                    ]);
                }
            }

            // Totals as the cart page shows them, read inside the lock.
            $summary = $this->carts->present($cart->fresh())['summary'];
            $discountCode = $cart->discountCode;

            $order = $user->orders()->create([
                'number' => $this->newOrderNumber(),
                'email' => $user->email,
                'payment_method' => $paymentMethod,
                'status' => Order::STATUS_PAID,
                'discount_code' => $summary['discount']['amount'] > 0 ? $discountCode?->code : null,
                'subtotal' => $summary['subtotal']['amount'],
                'discount' => $summary['discount']['amount'],
                'total' => $summary['total']['amount'],
                'currency' => config('marketplace.currency'),
                'paid_at' => now(),
            ]);

            $items->each(function (CartItem $item) use ($order, $offers) {
                /** @var Offer $offer */
                $offer = $offers->get($item->offer_id);

                $order->items()->create([
                    'product_id' => $offer->product_id,
                    'offer_id' => $offer->id,
                    'product_title' => $offer->product->title,
                    'seller_name' => $offer->seller_name,
                    'unit_price' => $offer->price,
                    'quantity' => $item->quantity,
                    'line_total' => round((float) $offer->price * $item->quantity, 2),
                    'keys' => array_map(fn () => $this->newProductKey(), range(1, $item->quantity)),
                ]);

                // Saving through the model keeps the product's lowest price in sync.
                $offer->stock -= $item->quantity;
                $offer->save();
            });

            $cart->items()->delete();
            $cart->discountCode()->dissociate()->save();

            return $order;
        });

        $order->load('items');

        try {
            Mail::to($order->email)->send(new OrderCompleted($order));
        } catch (Throwable $e) {
            // The order is paid either way; a failed email is logged for follow-up.
            report($e);
        }

        return $order;
    }

    private function newOrderNumber(): string
    {
        do {
            $number = 'ORD-'.now()->format('ymd').'-'.Str::upper(Str::random(6));
        } while (Order::where('number', $number)->exists());

        return $number;
    }

    /** E.g. "7KQ2M-XW9PA-4TZ3R". */
    private function newProductKey(): string
    {
        return implode('-', array_map(fn () => Str::upper(Str::random(5)), range(1, 3)));
    }
}
