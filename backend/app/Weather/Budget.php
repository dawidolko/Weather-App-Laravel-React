<?php

namespace App\Weather;

use Illuminate\Support\Facades\Cache;

/**
 * How much of the weather service one day may use, for everybody together. The
 * weather and the suggestions of the search field have a counter each, so
 * typing in the search field cannot use up the forecasts. A day ends at
 * midnight UTC. Both limits are in config/services.php.
 */
class Budget
{
    public const WEATHER = 'weather';

    public const PLACES = 'places';

    /** @throws WeatherUnavailable when the day has not enough left */
    public static function spend(string $kind, int $amount = 1): void
    {
        if (self::used($kind) + $amount > config("services.weather.daily_limits.$kind")) {
            throw new WeatherUnavailable($kind === self::PLACES
                ? 'The suggestions are used up for today. Type the whole name of the city and press Enter.'
                : 'This site has used up its weather requests for today. Cities somebody opened in the last hours still work.');
        }
        self::add($kind, $amount);
    }

    public static function used(string $kind): int
    {
        return (int) Cache::get(self::key($kind), 0);
    }

    public static function add(string $kind, int $amount): void
    {
        Cache::add(self::key($kind), 0, 86400);
        Cache::increment(self::key($kind), $amount);
    }

    private static function key(string $kind): string
    {
        return "budget:$kind:".now()->utc()->toDateString();
    }
}
