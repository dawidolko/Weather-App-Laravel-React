<?php

namespace App\Weather;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\RateLimiter;

/**
 * The weather from Open-Meteo, free for non-commercial use without a key
 * (CC BY 4.0, the pages name the source). Places come from its geocoding
 * service, whose ids are GeoNames ids, the same OpenWeather uses. Places are
 * kept in the cache for a day and the weather for half an hour; the weather at
 * a visitor's own position is never kept. Times are in the zone of the place.
 */
class OpenMeteo implements WeatherSource
{
    private const PLACES = 'https://geocoding-api.open-meteo.com/v1/';

    private const FORECAST = 'https://api.open-meteo.com/v1/forecast';

    private const HOURLY = 'temperature_2m,apparent_temperature,relative_humidity_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,weather_code,is_day';

    private const CODES = [
        0 => ['Clear', 'clear sky', '01'],
        1 => ['Clear', 'mainly clear', '02'],
        2 => ['Clouds', 'partly cloudy', '03'],
        3 => ['Clouds', 'overcast clouds', '04'],
        45 => ['Fog', 'fog', '50'],
        48 => ['Fog', 'freezing fog', '50'],
        51 => ['Drizzle', 'light drizzle', '09'],
        53 => ['Drizzle', 'drizzle', '09'],
        55 => ['Drizzle', 'heavy drizzle', '09'],
        56 => ['Drizzle', 'light freezing drizzle', '09'],
        57 => ['Drizzle', 'freezing drizzle', '09'],
        61 => ['Rain', 'light rain', '10'],
        63 => ['Rain', 'moderate rain', '10'],
        65 => ['Rain', 'heavy rain', '10'],
        66 => ['Rain', 'light freezing rain', '10'],
        67 => ['Rain', 'freezing rain', '10'],
        71 => ['Snow', 'light snow', '13'],
        73 => ['Snow', 'snow', '13'],
        75 => ['Snow', 'heavy snow', '13'],
        77 => ['Snow', 'snow grains', '13'],
        80 => ['Rain', 'light rain showers', '09'],
        81 => ['Rain', 'rain showers', '09'],
        82 => ['Rain', 'violent rain showers', '09'],
        85 => ['Snow', 'light snow showers', '13'],
        86 => ['Snow', 'heavy snow showers', '13'],
        95 => ['Thunderstorm', 'thunderstorm', '11'],
        96 => ['Thunderstorm', 'thunderstorm with hail', '11'],
        99 => ['Thunderstorm', 'thunderstorm with heavy hail', '11'],
    ];

    public function credit(): array
    {
        return ['name' => 'Open-Meteo.com', 'url' => 'https://open-meteo.com/'];
    }

    public function find(string $name): ?array
    {
        $place = $this->place(
            'place:'.sha1(mb_strtolower($name)),
            fn () => $this->get(self::PLACES.'search', ['name' => $name, 'count' => 1, 'language' => 'en', 'format' => 'json'])['results'][0] ?? null,
        );

        return $place ? $this->report($place) : null;
    }

    public function byId(int $id): ?array
    {
        $place = $this->place('place:'.$id, fn () => $this->get(self::PLACES.'get', ['id' => $id, 'language' => 'en']));

        return isset($place['latitude']) ? $this->report($place) : null;
    }

    public function at(float $lat, float $lon): array
    {
        return $this->shape($this->weather($lat, $lon), ['name' => 'Your location', 'latitude' => $lat, 'longitude' => $lon]);
    }

    public function forecast(float $lat, float $lon): array
    {
        return $this->shape($this->kept($lat, $lon), ['latitude' => $lat, 'longitude' => $lon])['list'];
    }

    private function report(array $place): array
    {
        return $this->shape($this->kept($place['latitude'], $place['longitude']), $place);
    }

    private function place(string $key, callable $ask): ?array
    {
        return Cache::remember($key, now()->addDay(), fn () => $ask() ?? []) ?: null;
    }

    private function kept(float $lat, float $lon): array
    {
        return Cache::remember(sprintf('weather:%.2f:%.2f', $lat, $lon), now()->addMinutes(30), fn () => $this->weather($lat, $lon));
    }

    private function weather(float $lat, float $lon): array
    {
        return $this->get(self::FORECAST, [
            'latitude' => round($lat, 2),
            'longitude' => round($lon, 2),
            'current' => self::HOURLY.',visibility,rain,snowfall',
            'hourly' => self::HOURLY,
            'past_days' => 2,
            'forecast_days' => 6,
            'wind_speed_unit' => 'ms',
            'timeformat' => 'unixtime',
            'timezone' => 'auto',
        ]) ?? throw new WeatherUnavailable;
    }

    private function shape(array $weather, array $place): array
    {
        $steps = $this->steps($weather);
        $now = $weather['current']['time'];

        return [
            'id' => $place['id'] ?? null,
            'name' => $place['name'] ?? '',
            'state' => $place['admin1'] ?? null,
            'population' => $place['population'] ?? null,
            'timezone' => $weather['utc_offset_seconds'],
            'coord' => ['lat' => $place['latitude'], 'lon' => $place['longitude']],
            'sys' => ['country' => $place['country_code'] ?? null],
            'visibility' => isset($weather['current']['visibility']) ? (int) $weather['current']['visibility'] : null,
            'rain' => ['1h' => $weather['current']['rain'] ?? null],
            'snow' => ['1h' => $weather['current']['snowfall'] ?? null],
            ...$this->moment($weather['current'], $weather['utc_offset_seconds']),
            'list' => array_slice(array_values(array_filter($steps, fn (array $step) => $step['dt'] > $now)), 0, 40),
            'past' => array_values(array_filter($steps, fn (array $step) => $step['dt'] <= $now)),
        ];
    }

    /** Every third hour of the hourly columns, as moments. */
    private function steps(array $weather): array
    {
        $steps = [];
        foreach ($weather['hourly']['time'] as $index => $time) {
            if (intdiv($time + $weather['utc_offset_seconds'], 3600) % 3 === 0 && $weather['hourly']['temperature_2m'][$index] !== null) {
                $steps[] = $this->moment(array_map(fn (array $column) => $column[$index], $weather['hourly']), $weather['utc_offset_seconds']);
            }
        }

        return $steps;
    }

    private function moment(array $values, int $offset): array
    {
        [$main, $description, $icon] = self::CODES[$values['weather_code']] ?? ['Unknown', 'no description', '50'];

        return [
            'dt' => $values['time'],
            'dt_txt' => gmdate('Y-m-d H:i:s', $values['time'] + $offset),
            'main' => [
                'temp' => $values['temperature_2m'],
                'feels_like' => $values['apparent_temperature'],
                'pressure' => (int) round($values['pressure_msl']),
                'humidity' => $values['relative_humidity_2m'],
            ],
            'clouds' => ['all' => $values['cloud_cover']],
            'wind' => ['speed' => $values['wind_speed_10m'], 'deg' => $values['wind_direction_10m']],
            'weather' => [['main' => $main, 'description' => $description, 'icon' => $icon.($values['is_day'] ? 'd' : 'n')]],
        ];
    }

    private function get(string $url, array $query): ?array
    {
        if (RateLimiter::tooManyAttempts('open-meteo', config('services.weather.daily_limit'))) {
            throw new WeatherUnavailable;
        }
        RateLimiter::hit('open-meteo', 86400);

        try {
            $response = Http::timeout(8)->get($url, $query);
        } catch (ConnectionException) {
            throw new WeatherUnavailable;
        }

        return match (true) {
            $response->ok() => $response->json(),
            $response->notFound() => null,
            default => throw new WeatherUnavailable,
        };
    }
}
