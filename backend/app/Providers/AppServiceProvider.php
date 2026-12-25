<?php

namespace App\Providers;

use App\Weather\OpenMeteo;
use App\Weather\OpenWeather;
use App\Weather\WeatherSource;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

/**
 * Picks the weather service (config/services.php) and limits how often one
 * address may sign in or ask for the weather. The weather is counted per user
 * and per address, so another account brings no new quota, and one address may
 * open 20 guest accounts a day in the demo.
 */
class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(WeatherSource::class, fn () => config('services.weather.provider') === 'openweather' ? new OpenWeather : new OpenMeteo);
    }

    public function boot(): void
    {
        RateLimiter::for('sign-in', fn (Request $request) => Limit::perMinute(6)->by($request->ip()));
        RateLimiter::for('demo-guests', fn (Request $request) => Limit::perDay(20)->by($request->ip())
            ->response(fn () => response()->json(['message' => 'Too many guest accounts from your network today. Come back tomorrow.'], 429)));
        RateLimiter::for('places', fn (Request $request) => Limit::perMinute(90)->by($request->ip()));
        RateLimiter::for('weather', fn (Request $request) => [
            Limit::perMinute(40)->by('address:'.$request->ip()),
            ...($request->user() ? [Limit::perMinute(40)->by('user:'.$request->user()->id)] : []),
        ]);
    }
}
