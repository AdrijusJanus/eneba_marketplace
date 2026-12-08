<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;

class FooterController extends Controller
{
    public function show(): JsonResponse
    {
        $links = collect(config('navigation.footer', []))
            ->map(fn (array $link) => [
                'key' => $link['key'],
                'label' => $link['label'],
                'url' => $link['url'],
            ])
            ->values();

        return response()->json(['links' => $links]);
    }
}
