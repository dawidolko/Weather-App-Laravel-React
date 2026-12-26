<?php

namespace App\Weather;

use App\Http\Visitor;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/**
 * The weather from Open-Meteo, free for non-commercial use without a key
 * (CC BY 4.0, the pages name the source). Places come from its geocoding
 * service, whose ids are GeoNames ids, the same OpenWeather uses. Places are
 * kept in the cache for a week and the weather for half an hour. An answer of the
 * last twelve hours is given again when the service is silent or the day's budget
 * is used up; the weather at
 * a visitor's own position is never kept. Times are in the zone of the place.
 * Open-Meteo counts a request with many variables as several, and so does the
 * budget here.
 * last: An old answer for one refused visitor stays with that visitor; only after an outage everybody gets
 * it, for five minutes.
 * yesterday: The temperature at the same hour of the day before.
 * steps: Every third hour of the hourly columns, as moments.
 */
class OpenMeteo implements WeatherSource
{
    private const PLACES = 'https://geocoding-api.open-meteo.com/v1/';

    private const FORECAST = 'https://api.open-meteo.com/v1/forecast';

    private const HOURLY = 'temperature_2m,apparent_temperature,relative_humidity_2m,pressure_msl,cloud_cover,wind_speed_10m,wind_direction_10m,weather_code,is_day';

    private const COMING = self::HOURLY.',precipitation,precipitation_probability,wind_gusts_10m';

    private const DAILY = 'weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,uv_index_max';

    private const WEIGHT = 4;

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
            'place:'.$this->key($name),
            fn () => $this->get(self::PLACES.'search', ['name' => $name, 'count' => 1, 'language' => 'en', 'format' => 'json'])['results'][0] ?? null,
        );

        return $place ? $this->report($place) : null;
    }

    public function suggest(string $name): array
    {
        $places = $this->place(
            'places:'.$this->key($name),
            fn () => $this->get(self::PLACES.'search', ['name' => $name, 'count' => 6, 'language' => 'en', 'format' => 'json'], Budget::PLACES)['results'] ?? null,
        );

        $towns = array_filter($places ?? [], fn (array $place) => str_starts_with($place['feature_code'] ?? 'PPL', 'PPL'));

        return array_map(fn (array $place) => [
            'id' => $place['id'],
            'name' => $place['name'],
            'state' => $place['admin1'] ?? null,
            'country' => $place['country'] ?? $place['country_code'] ?? null,
        ], array_values($towns));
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
        return Cache::remember($key, now()->addWeek(), fn () => $ask() ?? []) ?: null;
    }

    private function key(string $name): string
    {
        return sha1(mb_strtolower(trim($name)));
    }

    private function kept(float $lat, float $lon): array
    {
        $key = sprintf('weather:%.2f:%.2f', $lat, $lon);

        if ($weather = Cache::get($key)) {
            return $weather;
        }

        try {
            $weather = $this->weather($lat, $lon);
        } catch (AddressRefused $refused) {
            return $this->last($key) ?? throw $refused;
        } catch (WeatherUnavailable $silent) {
            $weather = $this->last($key) ?? throw $silent;
            Cache::put($key, $weather, now()->addMinutes(5));

            return $weather;
        }
        Cache::put($key, $weather, now()->addMinutes(30));
        Cache::put("last:$key", $weather, now()->addHours(12));

        return $weather;
    }

    private function last(string $key): ?array
    {
        $weather = Cache::get("last:$key");

        return $weather ? [...$weather, 'stale' => true] : null;
    }

    private function weather(float $lat, float $lon): array
    {
        return $this->get(self::FORECAST, [
            'latitude' => round($lat, 2),
            'longitude' => round($lon, 2),
            'current' => self::HOURLY.',visibility,rain,snowfall',
            'hourly' => self::COMING,
            'daily' => self::DAILY,
            'past_days' => 2,
            'forecast_days' => 7,
            'wind_speed_unit' => 'ms',
            'timeformat' => 'unixtime',
            'timezone' => 'auto',
        ], Budget::WEATHER, self::WEIGHT) ?? throw new WeatherUnavailable;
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
            'stale' => $weather['stale'] ?? false,
            'yesterday' => $this->yesterday($weather),
            'hours' => $this->hours($weather),
            'days' => $this->days($weather),
        ];
    }

    private function yesterday(array $weather): ?float
    {
        $index = array_search(intdiv($weather['current']['time'], 3600) * 3600 - 86400, $weather['hourly']['time'], true);

        return $index === false ? null : $weather['hourly']['temperature_2m'][$index];
    }

    private function hours(array $weather): array
    {
        $hourly = $weather['hourly'];
        $hours = [];
        foreach ($hourly['time'] as $index => $time) {
            if ($time < $weather['current']['time'] - 3600 || $hourly['temperature_2m'][$index] === null) {
                continue;
            }
            [$main, $description, $icon] = $this->code($hourly['weather_code'][$index]);
            $hours[] = [
                'time' => $time,
                'temp' => $hourly['temperature_2m'][$index],
                'feels' => $hourly['apparent_temperature'][$index],
                'water' => $hourly['precipitation'][$index] ?? 0,
                'chance' => $hourly['precipitation_probability'][$index] ?? null,
                'clouds' => $hourly['cloud_cover'][$index],
                'wind' => $hourly['wind_speed_10m'][$index],
                'gust' => $hourly['wind_gusts_10m'][$index] ?? null,
                'from' => $hourly['wind_direction_10m'][$index],
                'main' => $main,
                'description' => $description,
                'icon' => $icon.($hourly['is_day'][$index] ? 'd' : 'n'),
            ];
        }

        return $hours;
    }

    private function days(array $weather): array
    {
        $daily = $weather['daily'] ?? ['time' => []];
        $days = [];
        foreach ($daily['time'] as $index => $time) {
            if ($time + 86400 <= $weather['current']['time'] || $daily['temperature_2m_max'][$index] === null) {
                continue;
            }
            [$main, $description, $icon] = $this->code($daily['weather_code'][$index]);
            $days[] = [
                'time' => $time,
                'min' => $daily['temperature_2m_min'][$index],
                'max' => $daily['temperature_2m_max'][$index],
                'water' => $daily['precipitation_sum'][$index] ?? 0,
                'chance' => $daily['precipitation_probability_max'][$index] ?? null,
                'wind' => $daily['wind_speed_10m_max'][$index],
                'from' => $daily['wind_direction_10m_dominant'][$index] ?? null,
                'uv' => $daily['uv_index_max'][$index] ?? null,
                'sunrise' => $daily['sunrise'][$index] ?: null,
                'sunset' => $daily['sunset'][$index] ?: null,
                'main' => $main,
                'description' => $description,
                'icon' => $icon.'d',
            ];
        }

        return $days;
    }

    private function code(?int $code): array
    {
        return self::CODES[$code] ?? ['Unknown', 'no description', '50'];
    }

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
        [$main, $description, $icon] = $this->code($values['weather_code']);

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

    private function get(string $url, array $query, string $budget = Budget::WEATHER, int $weight = 1): ?array
    {
        Budget::spend($budget, $weight, Visitor::address());

        try {
            $response = Http::timeout(8)->get($url, $query);
        } catch (ConnectionException) {
            throw new WeatherUnavailable;
        }

        return match (true) {
            $response->ok() => $response->json(),
            $response->notFound(), str_contains((string) $response->json('reason'), 'not found') => null,
            default => throw new WeatherUnavailable,
        };
    }
}
