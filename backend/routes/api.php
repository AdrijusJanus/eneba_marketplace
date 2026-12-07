<?php

use App\Http\Controllers\Api\HomepageController;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json(['status' => 'ok']));

Route::get('/homepage', [HomepageController::class, 'index']);
Route::get('/homepage/blocks/{key}', [HomepageController::class, 'show'])
    ->where('key', '[a-z0-9-]+');
