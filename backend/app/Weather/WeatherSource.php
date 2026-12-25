<?php

namespace App\Weather;

/**
 * A weather service. Every method gives a report in the shape of the
 * OpenWeather "current weather" answer, because the pages read that shape, or
 * null when the place does not exist. Added keys: "list" is the forecast in
 * steps of three hours, "past" the last two days in the same steps (empty where
 * the service does not give them away), "yesterday" the temperature a day ago,
 * "hours" the coming hours as closely as the service has them and "days" the
 * coming days, "stale" says that the service is silent and this is its last
 * answer. The water and the gusts of an hour belong to the time before it.
 * WeatherUnavailable is thrown when the service does not answer.
 */
interface WeatherSource
{
    /** @return array{name: string, url: string} who has to be named beside the weather */
    public function credit(): array;

    public function find(string $name): ?array;

    /** @return array<int, array{id: ?int, name: string, state: ?string, country: ?string}> places whose name begins like this */
    public function suggest(string $name): array;

    public function byId(int $id): ?array;

    /** The weather at a point without a name. Nothing about the point may be cached or stored. */
    public function at(float $lat, float $lon): array;

    /** @return array<int, array> the forecast alone, in steps of three hours */
    public function forecast(float $lat, float $lon): array;
}
