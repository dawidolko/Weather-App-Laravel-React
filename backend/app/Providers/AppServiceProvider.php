<?php

namespace App\Providers;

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
 * accounts a day in the demo. Of an IPv6 address the first 64 bits count,
 * because one connection has all the rest to itself.
 */
class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        $this->app->singleton(WeatherSource::class, fn () => config('services.weather.provider') === 'openweather' ? new OpenWeather : new OpenMeteo);
    }

    public function boot(): void
    {
        RateLimiter::for('sign-in', fn (Request $request) => Limit::perMinute(6)->by($this->address($request)));
        RateLimiter::for('demo-guests', fn (Request $request) => Limit::perDay(20)->by($this->address($request))
            ->response(fn () => response()->json(['message' => 'Too many guest accounts from your network today. Come back tomorrow.'], 429)));
        RateLimiter::for('places', fn (Request $request) => [
            Limit::perMinute(60)->by('minute:'.$this->address($request)),
            Limit::perDay(300)->by('day:'.$this->address($request))->response($this->tomorrow('suggestions')),
        ]);
        RateLimiter::for('weather', fn (Request $request) => [
            Limit::perMinute(40)->by('address:'.$this->address($request)),
            Limit::perDay(600)->by('day:'.$this->address($request))->response($this->tomorrow('weather requests')),
            ...($request->user() ? [Limit::perMinute(40)->by('user:'.$request->user()->id)] : []),
        ]);
    }

    private function address(Request $request): string
    {
        $packed = inet_pton((string) $request->ip());

        return $packed !== false && strlen($packed) === 16 ? bin2hex(substr($packed, 0, 8)) : (string) $request->ip();
    }

    private function tomorrow(string $what): Closure
    {
        return fn () => response()->json(['message' => "Your network has used up its $what for today. Come back tomorrow."], 429);
    }
}
