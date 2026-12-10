<?php

namespace App\Services\Cart;

use App\Models\Cart;
use App\Models\CartItem;
use App\Models\DiscountCode;
use App\Models\Offer;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * A user's shopping cart: one line per seller offer, an optional discount
 * code, and the totals. Money is calculated in cents to avoid rounding errors.
 */
class CartService
{
    /** Most copies of one offer a cart may hold. */
    public const MAX_QUANTITY = 10;

    public function forUser(User $user): Cart
    {
        return Cart::firstOrCreate(['user_id' => $user->id]);
    }

    /**
     * The cart for whoever is making the request: the user's cart when logged
     * in (taking over the guest cart this browser filled before logging in),
     * otherwise the guest cart for the browser's token.
     *
     * @param  bool  $create  Make a guest cart if there is none yet. Looking at an
     *                        empty cart should not store one for every visitor.
     */
    public function resolve(?User $user, ?string $guestToken, bool $create = true): ?Cart
    {
        if ($user !== null) {
            $cart = $this->forUser($user);

            if ($guestToken !== null) {
                $this->mergeGuestCart($guestToken, $cart);
            }

            return $cart;
        }

        if ($guestToken === null) {
            return null;
        }

        return $create
            ? Cart::firstOrCreate(['guest_token' => $guestToken, 'user_id' => null])
            : Cart::query()->where('guest_token', $guestToken)->whereNull('user_id')->first();
    }

    /**
     * Move a guest cart's items into a user's cart, then delete the guest cart.
     * Items already in the user's cart add up (up to MAX_QUANTITY); the user's
     * discount code wins over the guest's.
     */
    private function mergeGuestCart(string $guestToken, Cart $cart): void
    {
        DB::transaction(function () use ($guestToken, $cart) {
            $guest = Cart::query()->where('guest_token', $guestToken)->whereNull('user_id')->lockForUpdate()->first();

            if ($guest === null) {
                return;
            }

            foreach ($guest->items as $item) {
                $existing = $cart->items()->where('offer_id', $item->offer_id)->first();

                if ($existing !== null) {
                    $existing->update(['quantity' => min(self::MAX_QUANTITY, $existing->quantity + $item->quantity)]);
                } else {
                    $item->update(['cart_id' => $cart->id]);
                }
            }

            if ($cart->discount_code_id === null && $guest->discount_code_id !== null) {
                $cart->update(['discount_code_id' => $guest->discount_code_id]);
            }

            $guest->delete();
        });
    }

    public function addItem(Cart $cart, int $offerId, int $quantity): void
    {
        $offer = Offer::query()->with('product')->find($offerId);

        if ($offer === null || ! $this->isAvailable($offer)) {
            throw ValidationException::withMessages(['offer_id' => 'This offer is no longer available.']);
        }

        $item = $cart->items()->firstOrNew(['offer_id' => $offer->id]);
        $this->setQuantity($item, $offer, ($item->exists ? $item->quantity : 0) + $quantity);
    }

    public function updateItem(CartItem $item, int $quantity): void
    {
        $offer = $item->offer()->with('product')->first();

        if ($offer === null || ! $this->isAvailable($offer)) {
            throw ValidationException::withMessages(['quantity' => 'This offer is no longer available.']);
        }

        $this->setQuantity($item, $offer, $quantity);
    }

    public function applyDiscount(Cart $cart, string $code): void
    {
        $discount = DiscountCode::query()->where('code', strtoupper(trim($code)))->first();

        if ($discount === null || ! $discount->isUsable()) {
            throw ValidationException::withMessages(['code' => 'This discount code is not valid.']);
        }

        $subtotal = $this->subtotalCents($cart);
        if ($subtotal < $discount->minSubtotalCents()) {
            throw ValidationException::withMessages([
                'code' => 'This code needs an order of at least '.$this->format($discount->minSubtotalCents()).'.',
            ]);
        }

        $cart->discountCode()->associate($discount)->save();
    }

    public function removeDiscount(Cart $cart): void
    {
        $cart->discountCode()->dissociate()->save();
    }

    /**
     * Everything the cart page shows.
     *
     * @return array<string, mixed>
     */
    public function present(Cart $cart): array
    {
        $cart->load(['items.offer.product', 'discountCode']);
        $currency = config('marketplace.currency');

        $items = $cart->items->sortBy('id')->map(function (CartItem $item) use ($currency) {
            $offer = $item->offer;
            $product = $offer->product;
            $available = $this->isAvailable($offer) && $item->quantity <= $offer->stock;
            $unit = $this->cents($offer->price);

            return [
                'id' => $item->id,
                'quantity' => $item->quantity,
                'max_quantity' => min(self::MAX_QUANTITY, max($offer->stock, 1)),
                'available' => $available,
                'product' => [
                    'id' => $product->id,
                    'title' => $product->title,
                    'platform' => $product->platform,
                    'region' => $product->region,
                    'image_url' => $product->image_url,
                ],
                'offer' => [
                    'id' => $offer->id,
                    'seller_name' => $offer->seller_name,
                    'stock' => $offer->stock,
                ],
                'unit_price' => $this->money($unit, $currency),
                'line_total' => $this->money($unit * $item->quantity, $currency),
            ];
        })->values();

        $subtotal = $this->subtotalCents($cart);
        $discountCode = $cart->discountCode;
        $discount = 0;
        $discountInfo = null;

        if ($discountCode !== null) {
            $usable = $discountCode->isUsable() && $subtotal >= $discountCode->minSubtotalCents();
            $discount = $usable ? $discountCode->discountCents($subtotal) : 0;
            $discountInfo = [
                'code' => $discountCode->code,
                'description' => $discountCode->description($currency),
                'applied' => $usable,
                // Shown when the cart changed and the code no longer applies.
                'message' => $usable ? null : ($discountCode->isUsable()
                    ? 'Add items worth at least '.$this->format($discountCode->minSubtotalCents()).' to use this code.'
                    : 'This code has expired.'),
            ];
        }

        return [
            'items' => $items,
            'discount' => $discountInfo,
            'summary' => [
                'items_count' => $items->where('available', true)->sum('quantity'),
                'subtotal' => $this->money($subtotal, $currency),
                'discount' => $this->money($discount, $currency),
                'total' => $this->money($subtotal - $discount, $currency),
                'can_checkout' => $items->isNotEmpty() && $items->every(fn (array $item) => $item['available']),
            ],
        ];
    }

    private function setQuantity(CartItem $item, Offer $offer, int $quantity): void
    {
        $limit = min(self::MAX_QUANTITY, $offer->stock);

        if ($quantity > $limit) {
            throw ValidationException::withMessages([
                'quantity' => $limit === self::MAX_QUANTITY
                    ? 'You can buy at most '.self::MAX_QUANTITY.' of one item.'
                    : "Only {$offer->stock} left from this seller.",
            ]);
        }

        $item->quantity = $quantity;
        $item->save();
    }

    private function isAvailable(Offer $offer): bool
    {
        return $offer->is_active && $offer->stock > 0 && $offer->product?->is_active === true;
    }

    /** Sum of the lines that can be bought, in cents. */
    private function subtotalCents(Cart $cart): int
    {
        $cart->loadMissing('items.offer.product');

        return (int) $cart->items
            ->filter(fn (CartItem $item) => $this->isAvailable($item->offer) && $item->quantity <= $item->offer->stock)
            ->sum(fn (CartItem $item) => $this->cents($item->offer->price) * $item->quantity);
    }

    private function cents(mixed $amount): int
    {
        return (int) round((float) $amount * 100);
    }

    /**
     * @return array{amount: float, currency: string}
     */
    private function money(int $cents, string $currency): array
    {
        return ['amount' => $cents / 100, 'currency' => $currency];
    }

    private function format(int $cents): string
    {
        return number_format($cents / 100, 2).' '.config('marketplace.currency');
    }
}
