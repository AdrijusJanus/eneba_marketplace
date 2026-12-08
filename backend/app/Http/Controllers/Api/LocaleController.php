<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class LocaleController extends Controller
{
    public function show(): JsonResponse
    {
        $country = config('marketplace.country');

        return response()->json([
            'country' => [
                'code' => $country,
                'flag_url' => str_replace('{code}', strtolower($country), config('marketplace.flag_url')),
            ],
            'currency' => [
                'code' => config('marketplace.currency'),
            ],
        ]);
    }
}
