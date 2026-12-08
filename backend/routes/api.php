<?php

use App\Http\Controllers\Api\FooterController;
use App\Http\Controllers\Api\HomepageController;
use App\Http\Controllers\Api\LocaleController;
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
