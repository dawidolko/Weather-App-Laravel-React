<?php

namespace App\Providers;

use App\Weather\OpenMeteo;
use App\Weather\OpenWeather;
use App\Weather\WeatherSource;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

/** Picks the weather service (config/services.php) and limits how often one address may sign in or ask for the weather. */
class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(WeatherSource::class, fn () => config('services.weather.provider') === 'openweather' ? new OpenWeather : new OpenMeteo);
    }

    public function boot(): void
    {
        RateLimiter::for('sign-in', fn (Request $request) => Limit::perMinute(6)->by($request->ip()));
        RateLimiter::for('weather', fn (Request $request) => Limit::perMinute(40)->by($request->user()?->id ?: $request->ip()));
    }
}
