<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CartController;
use App\Http\Controllers\Api\CheckoutController;
use App\Http\Controllers\Api\FooterController;
use App\Http\Controllers\Api\HomepageController;
use App\Http\Controllers\Api\LocaleController;
use App\Http\Controllers\Api\OrderController;
use App\Http\Controllers\Api\ProductController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::get('/locale', [LocaleController::class, 'show']);
Route::get('/footer', [FooterController::class, 'show']);

Route::get('/homepage', [HomepageController::class, 'index']);
Route::get('/homepage/blocks/{key}', [HomepageController::class, 'show'])
    ->where('key', '[a-z0-9-]+');

Route::get('/products', [ProductController::class, 'index']);
Route::get('/products/filters', [ProductController::class, 'filters']);
Route::get('/products/{product}', [ProductController::class, 'show'])->whereNumber('product');

// Authentication (Sanctum Bearer tokens). Limited to 10 attempts a minute
// per IP to slow down password guessing.
Route::prefix('auth')->group(function () {
    Route::middleware('throttle:10,1')->group(function () {
        Route::post('/register', [AuthController::class, 'register']);
        Route::post('/login', [AuthController::class, 'login']);
    });

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('/logout', [AuthController::class, 'logout']);
        Route::get('/user', [AuthController::class, 'me']);
    });
});

// The shopping cart: a logged-in user's, or a guest's (X-Cart-Token header).
// No login needed; logging in merges the guest cart into the account's.
Route::middleware('throttle:120,1')->prefix('cart')->group(function () {
    Route::get('/', [CartController::class, 'show']);
    Route::post('/items', [CartController::class, 'addItem']);
    Route::patch('/items/{item}', [CartController::class, 'updateItem'])->whereNumber('item');
    Route::delete('/items/{item}', [CartController::class, 'removeItem'])->whereNumber('item');
    Route::post('/discount', [CartController::class, 'applyDiscount']);
    Route::delete('/discount', [CartController::class, 'removeDiscount']);
});

// Checkout: pay for the cart (payment is simulated).
Route::middleware('auth:sanctum')->prefix('checkout')->group(function () {
    Route::get('/payment-methods', [CheckoutController::class, 'paymentMethods']);
    Route::post('/', [CheckoutController::class, 'store'])->middleware('throttle:10,1');
});

// Order history: the signed-in user's past orders, newest first.
Route::middleware('auth:sanctum')->get('/orders', [OrderController::class, 'index']);
