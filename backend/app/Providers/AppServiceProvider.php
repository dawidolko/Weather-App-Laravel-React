<?php

namespace App\Providers;

use App\Http\Visitor;
use App\Weather\OpenMeteo;
use App\Weather\OpenWeather;
use App\Weather\WeatherSource;
use Closure;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

/**
 * Picks the weather service (config/services.php) and limits how often one
 * address may sign in, ask for the weather or for suggestions of places, in a
 * minute and in a day. The weather is counted per user and per address, so
 * another account brings no new quota, and one address may open 20 guest
 * accounts a day in the demo. What a request costs the weather service is
 * counted apart, in App\Weather\Budget.
 */
class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(WeatherSource::class, fn () => config('services.weather.provider') === 'openweather' ? new OpenWeather : new OpenMeteo);
    }

    public function boot(): void
    {
        RateLimiter::for('sign-in', fn () => Limit::perMinute(6)->by(Visitor::address()));
        RateLimiter::for('demo-guests', fn () => Limit::perDay(20)->by(Visitor::address())
            ->response(fn () => response()->json(['message' => 'Too many guest accounts from your network today. Come back tomorrow.'], 429)));
        RateLimiter::for('places', fn () => [
            Limit::perMinute(60)->by('minute:'.Visitor::address()),
            Limit::perDay(300)->by('day:'.Visitor::address())->response($this->tomorrow('suggestions')),
        ]);
        RateLimiter::for('weather', fn (Request $request) => [
            Limit::perMinute(40)->by('address:'.Visitor::address()),
            Limit::perDay(600)->by('day:'.Visitor::address())->response($this->tomorrow('weather requests')),
            ...($request->user() ? [Limit::perMinute(40)->by('user:'.$request->user()->id)] : []),
        ]);
    }

    private function tomorrow(string $what): Closure
    {
        return fn () => response()->json(['message' => "Your network has used up its $what for today. Come back tomorrow."], 429);
    }
}
