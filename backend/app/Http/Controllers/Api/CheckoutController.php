<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CheckoutRequest;
use App\Models\OrderItem;
use App\Services\Checkout\CheckoutService;
use Illuminate\Http\JsonResponse;

class CheckoutController extends Controller
{
    public function __construct(private readonly CheckoutService $checkout) {}

    public function paymentMethods(): JsonResponse
    {
        return response()->json(['data' => config('payments.banks')]);
    }

    public function store(CheckoutRequest $request): JsonResponse
    {
        $order = $this->checkout->placeOrder($request->user(), $request->validated('payment_method'));

        // The activation keys are only sent by email, never returned here.
        return response()->json([
            'data' => [
                'number' => $order->number,
                'email' => $order->email,
                'total' => ['amount' => (float) $order->total, 'currency' => $order->currency],
                'items' => $order->items->map(fn (OrderItem $item) => [
                    'title' => $item->product_title,
                    'quantity' => $item->quantity,
                ])->values(),
            ],
        ], 201);
    }
}
