<?php

namespace App\Weather;

use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\Cache;

/**
 * How much of the weather service one day may use: for everybody together, and
 * a share of it for one address. The weather and the suggestions of the search
 * field are counted apart, so typing cannot use up the forecasts. A day ends at
 * midnight UTC; the limits are in config/services.php. The file cache of the
 * demo adds in two steps, so looking and adding happen under one lock, and a
 * lock that cannot be had counts as a used up budget.
 */
class Budget
{
    public const WEATHER = 'weather';

    public const PLACES = 'places';

    private const EVERYBODY = 'all';

    private const HOLD = 10;

    /** @throws WeatherUnavailable when the day or the address has not enough left */
    public static function spend(string $kind, int $amount, string $address): void
    {
        try {
            $spent = Cache::lock("budget:$kind", self::HOLD)->block(config('services.weather.lock_wait'), fn () => self::reserve($kind, $amount, $address));
        } catch (LockTimeoutException) {
            $spent = false;
        }

        if (! $spent) {
            throw new WeatherUnavailable($kind === self::PLACES
                ? 'The suggestions are used up for today. Type the whole name of the city and press Enter.'
                : 'The weather requests are used up for today. Cities opened in the last hours still work.');
        }
    }

    public static function used(string $kind, string $address = self::EVERYBODY): int
    {
        return (int) Cache::get(self::key($kind, $address), 0);
    }

    /** Puts the count of the day back after the cache was emptied. */
    public static function restore(string $kind, int $amount): void
    {
        self::write($kind, self::EVERYBODY, $amount);
    }

    private static function reserve(string $kind, int $amount, string $address): bool
    {
        $all = self::used($kind) + $amount;
        $own = self::used($kind, $address) + $amount;
        if ($all > config("services.weather.daily_limits.$kind") || $own > config("services.weather.address_limits.$kind")) {
            return false;
        }
        self::write($kind, self::EVERYBODY, $all);
        self::write($kind, $address, $own);

        return true;
    }

    private static function write(string $kind, string $address, int $amount): void
    {
        Cache::put(self::key($kind, $address), $amount, now()->utc()->endOfDay());
    }

    private static function key(string $kind, string $address): string
    {
        return "budget:$kind:".now()->utc()->toDateString().':'.sha1($address);
    }
}
