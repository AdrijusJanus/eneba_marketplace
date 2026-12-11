<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Single-page app
|--------------------------------------------------------------------------
|
| In production the built React app (frontend/dist) is copied into public/
| (see the root Dockerfile). Real files such as /assets/*.js are served
| directly by the web server; every other page URL (/, /store, /cart, …)
| returns index.html so React Router can render it, also on a page refresh.
|
*/

$spa = function () {
    $index = public_path('index.html');

    abort_unless(is_file($index), 404, 'The frontend has not been built into public/.');

    return response(file_get_contents($index), 200, [
        'Content-Type' => 'text/html; charset=UTF-8',
        // Always check for a new deploy; the hashed /assets files can be cached.
        'Cache-Control' => 'no-cache',
    ]);
};

Route::get('/', $spa);

// Keep this last: anything no other route matched. Unknown /api/* URLs stay
// JSON 404s instead of getting the HTML page.
Route::fallback(function (Request $request) use ($spa) {
    abort_if($request->is('api', 'api/*'), 404);

    return $spa();
});
