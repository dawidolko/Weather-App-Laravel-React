<?php

namespace App\Weather;

use Illuminate\Cache\Repository;
use Illuminate\Contracts\Cache\LockTimeoutException;
use Illuminate\Support\Facades\Cache;

/**
 * How much of the weather service one day may use: for everybody together, and
 * a share of it for one address. The weather and the suggestions of the search
 * field are counted apart, so typing cannot use up the forecasts. A day ends at
 * midnight UTC; the limits are in config/services.php. The counters have a
 * cache store of their own, which the nightly reset leaves alone. Looking and
 * adding happen under one lock; a lock that cannot be had and a count that
 * cannot be written are refusals.
 */
class Budget
{
    public const WEATHER = 'weather';

    public const PLACES = 'places';

    private const EVERYBODY = 'all';

    private const HOLD = 10;

    /** @throws WeatherUnavailable when the day has not enough left, AddressRefused when only this address has not */
    public static function spend(string $kind, int $amount, string $address): void
    {
        $message = $kind === self::PLACES
            ? 'The suggestions are used up for today. Type the whole name of the city and press Enter.'
            : 'The weather requests are used up for today. Cities opened in the last hours still work.';

        try {
            self::store()->lock("budget:$kind", self::HOLD)->block(config('services.weather.lock_wait'), function () use ($kind, $amount, $address, $message) {
                $all = self::used($kind) + $amount;
                $own = self::used($kind, $address) + $amount;
                if ($all > config("services.weather.daily_limits.$kind")) {
                    throw new WeatherUnavailable($message);
                }
                if ($own > config("services.weather.address_limits.$kind")) {
                    throw new AddressRefused($message);
                }
                if (! self::write($kind, self::EVERYBODY, $all) || ! self::write($kind, $address, $own)) {
                    throw new AddressRefused;
                }
            });
        } catch (LockTimeoutException) {
            throw new AddressRefused;
        }
    }

    public static function used(string $kind, string $address = self::EVERYBODY): int
    {
        return (int) self::store()->get(self::key($kind, $address), 0);
    }

    private static function write(string $kind, string $address, int $amount): bool
    {
        return self::store()->put(self::key($kind, $address), $amount, now()->utc()->endOfDay());
    }

    private static function store(): Repository
    {
        return Cache::store('counters');
    }

    private static function key(string $kind, string $address): string
    {
        return "budget:$kind:".now()->utc()->toDateString().':'.sha1($address);
    }
}
