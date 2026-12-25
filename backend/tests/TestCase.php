<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use Illuminate\Support\Facades\Http;

/** No test asks a real weather service: fakeWeather() answers with one made-up city. */
abstract class TestCase extends BaseTestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        Http::preventStrayRequests();
    }

    protected function fakeWeather(): void
    {
        $place = ['id' => 759734, 'name' => 'Rzeszów', 'feature_code' => 'PPLA', 'latitude' => 50.04132, 'longitude' => 21.99901, 'country_code' => 'PL', 'admin1' => 'Subcarpathia', 'population' => 198317];
        $now = now()->startOfHour()->timestamp;
        $moment = ['temperature_2m' => 4.7, 'apparent_temperature' => 2.2, 'relative_humidity_2m' => 92, 'pressure_msl' => 1022.8, 'cloud_cover' => 100, 'wind_speed_10m' => 1.8, 'wind_direction_10m' => 28, 'weather_code' => 63, 'is_day' => 1];
        $times = range($now - 48 * 3600, $now + 143 * 3600, 3600);
        $hour = [...$moment, 'precipitation' => 0.5, 'precipitation_probability' => 70, 'wind_gusts_10m' => 6.1];
        $day = ['weather_code' => 61, 'temperature_2m_max' => 6.4, 'temperature_2m_min' => -1.2, 'precipitation_sum' => 3.4, 'precipitation_probability_max' => 80, 'wind_speed_10m_max' => 5.5, 'wind_direction_10m_dominant' => 200, 'uv_index_max' => 0.9];
        $midnight = now()->startOfDay()->timestamp;
        $days = range($midnight - 2 * 86400, $midnight + 6 * 86400, 86400);

        Http::fake([
            'geocoding-api.open-meteo.com/v1/search*' => fn ($request) => Http::response(str_contains(strtolower($request->url()), 'nowhere') ? [] : ['results' => [
                $place, [...$place, 'id' => 6299803, 'name' => 'Rzeszów-Jasionka Airport', 'feature_code' => 'AIRP'],
            ]]),
            'geocoding-api.open-meteo.com/v1/get*' => fn ($request) => $request['id'] == 404
                ? Http::response(['error' => true, 'reason' => 'Location ID not found.'], 400)
                : Http::response([...$place, 'id' => (int) $request['id'], 'name' => 'City '.$request['id']]),
            'api.open-meteo.com/*' => Http::response([
                'utc_offset_seconds' => 3600,
                'current' => ['time' => $now, ...$moment, 'visibility' => 38820.0, 'rain' => 0.4, 'snowfall' => 0],
                'hourly' => ['time' => $times, ...array_map(fn ($value) => array_fill(0, count($times), $value), $hour)],
                'daily' => ['time' => $days, 'sunrise' => array_map(fn ($time) => $time + 27000, $days), 'sunset' => array_map(fn ($time) => $time + 56000, $days), ...array_map(fn ($value) => array_fill(0, count($days), $value), $day)],
            ]),
        ]);
    }
}
