<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\OrderItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** The signed-in user's past orders (order history). */
class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $banks = collect(config('payments.banks'))->pluck('name', 'key');

        $orders = $request->user()->orders()
            ->with('items')
            ->latest('id')
            ->get()
            ->map(fn (Order $order) => [
                'id' => $order->id,
                'number' => $order->number,
                'title' => $this->title($order),
                'status' => $order->status,
                'payment_method' => [
                    'key' => $order->payment_method,
                    // Banks removed from the list later still show their key.
                    'name' => $banks->get($order->payment_method, $order->payment_method),
                ],
                'total' => ['amount' => (float) $order->total, 'currency' => $order->currency],
                'items_count' => (int) $order->items->sum('quantity'),
                'created_at' => ($order->paid_at ?? $order->created_at)->toIso8601String(),
            ]);

        return response()->json(['data' => $orders]);
    }

    /** "Game", "Game × 2", or "Game + 2 more" for several products. */
    private function title(Order $order): string
    {
        /** @var OrderItem|null $first */
        $first = $order->items->sortBy('id')->first();

        if ($first === null) {
            return $order->number;
        }

        $others = $order->items->count() - 1;

        return match (true) {
            $others > 0 => "{$first->product_title} + {$others} more",
            $first->quantity > 1 => "{$first->product_title} × {$first->quantity}",
            default => $first->product_title,
        };
    }
}
