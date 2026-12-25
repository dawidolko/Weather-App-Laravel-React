<?php

use App\Http\Middleware\DemoMode;
use Illuminate\Support\Facades\Route;

/*
 * In the demo image the built React application lies in public/ and its page in resources/spa/index.html; every address
 * that is not a file or an API route opens it. In development Vite serves the pages and this answers 404. The page
 * needs no session, so it sets no cookies.
 */
Route::fallback(function () {
    $page = resource_path('spa/index.html');
    abort_unless(is_file($page) && ! request()->is('api/*'), 404);

    return response(file_get_contents($page))->header('Cache-Control', 'no-cache');
})->withoutMiddleware('web')->middleware(DemoMode::class);
