<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\AddCartItemRequest;
use App\Http\Requests\ApplyDiscountCodeRequest;
use App\Http\Requests\UpdateCartItemRequest;
use App\Models\Cart;
use App\Models\CartItem;
use App\Services\Cart\CartService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * The shopping cart. Logging in is optional: a visitor's browser sends its own
 * random cart token in the X-Cart-Token header, and when they log in that cart
 * is merged into their account's cart.
 */
class CartController extends Controller
{
    public const TOKEN_HEADER = 'X-Cart-Token';

    public function __construct(private readonly CartService $carts) {}

    public function show(Request $request): JsonResponse
    {
        $cart = $this->carts->resolve($request->user('sanctum'), $this->guestToken($request), create: false);

        // No cart yet: show an empty one without storing it.
        return response()->json(['data' => $this->carts->present($cart?->fresh() ?? new Cart)]);
    }

    public function addItem(AddCartItemRequest $request): JsonResponse
    {
        $cart = $this->cart($request);
        $this->carts->addItem($cart, (int) $request->validated('offer_id'), (int) ($request->validated('quantity') ?? 1));

        return $this->respond($cart, 201);
    }

    public function updateItem(UpdateCartItemRequest $request, CartItem $item): JsonResponse
    {
        $cart = $this->ownedCart($request, $item);
        $this->carts->updateItem($item, (int) $request->validated('quantity'));

        return $this->respond($cart);
    }

    public function removeItem(Request $request, CartItem $item): JsonResponse
    {
        $cart = $this->ownedCart($request, $item);
        $item->delete();

        return $this->respond($cart);
    }

    public function applyDiscount(ApplyDiscountCodeRequest $request): JsonResponse
    {
        $cart = $this->cart($request);
        $this->carts->applyDiscount($cart, $request->validated('code'));

        return $this->respond($cart);
    }

    public function removeDiscount(Request $request): JsonResponse
    {
        $cart = $this->cart($request);
        $this->carts->removeDiscount($cart);

        return $this->respond($cart);
    }

    /** The requester's cart, created if needed. */
    private function cart(Request $request): Cart
    {
        $cart = $this->carts->resolve($request->user('sanctum'), $this->guestToken($request));

        if ($cart === null) {
            throw ValidationException::withMessages(['cart' => 'Log in, or send a cart token, to use the cart.']);
        }

        return $cart;
    }

    /** The guest's cart token, if the request has a valid one. */
    private function guestToken(Request $request): ?string
    {
        $token = $request->header(self::TOKEN_HEADER);

        return is_string($token) && Str::isUuid($token) ? strtolower($token) : null;
    }

    /** The requester's cart, after checking the item is in it (404 otherwise). */
    private function ownedCart(Request $request, CartItem $item): Cart
    {
        $cart = $this->cart($request);
        abort_unless($item->cart_id === $cart->id, 404);

        return $cart;
    }

    private function respond(Cart $cart, int $status = 200): JsonResponse
    {
        return response()->json(['data' => $this->carts->present($cart->fresh())], $status);
    }
}
