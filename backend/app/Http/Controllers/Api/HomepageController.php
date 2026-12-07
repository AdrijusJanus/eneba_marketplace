<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\Homepage\HomepageService;
use Illuminate\Http\JsonResponse;

class HomepageController extends Controller
{
    public function __construct(private readonly HomepageService $homepage) {}

    public function index(): JsonResponse
    {
        return response()->json(['blocks' => $this->homepage->blocks()]);
    }

    public function show(string $key): JsonResponse
    {
        abort_unless($this->homepage->has($key), 404, 'Homepage block not found.');

        $block = $this->homepage->block($key);

        return $block === null
            ? response()->json(['message' => 'Homepage block is unavailable.'], 404)
            : response()->json(['block' => $block]);
    }
}
