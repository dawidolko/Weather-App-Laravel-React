<?php

use App\Http\Middleware\DemoMode;
use App\Weather\WeatherUnavailable;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->api(append: [DemoMode::class]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        $exceptions->dontReport(WeatherUnavailable::class);
        $exceptions->render(fn (WeatherUnavailable $exception) => response()->json(
            ['message' => 'The weather service does not answer. Try again in a few minutes.'], 503));
    })->create();
