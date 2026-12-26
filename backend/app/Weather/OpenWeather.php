<?php

namespace App\Weather;

use App\Http\Visitor;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

/** The weather from OpenWeather, with the key from OPENWEATHER_API_KEY.
   suggest: The geocoding service knows no ids, so these places are opened by their name and country.
   days: The free plan has no days, so they are put together from the steps; only today's sunrise and sunset
   are known. */
class OpenWeather implements WeatherSource
{
    private const URL = 'https://api.openweathermap.org/data/2.5/';

    private const PLACES = 'https://api.openweathermap.org/geo/1.0/direct';

    public function credit(): array
    {
        return ['name' => 'OpenWeather', 'url' => 'https://openweathermap.org/'];
    }

    public function find(string $name): ?array
    {
        return $this->report(['q' => $name]);
    }

    public function suggest(string $name): array
    {
        $places = Cache::remember('places:'.sha1(mb_strtolower(trim($name))), now()->addWeek(), function () use ($name) {
            Budget::spend(Budget::PLACES, 1, Visitor::address());

            return $this->ask(self::PLACES, ['q' => $name, 'limit' => 5]) ?? [];
        });

        return array_map(fn (array $place) => [
            'id' => null,
            'name' => $place['name'],
            'state' => $place['state'] ?? null,
            'country' => $place['country'] ?? null,
        ], $places);
    }

    public function byId(int $id): ?array
    {
        return $this->report(['id' => $id]);
    }

    public function at(float $lat, float $lon): array
    {
        return $this->report(['lat' => $lat, 'lon' => $lon]) ?? throw new WeatherUnavailable;
    }

    public function forecast(float $lat, float $lon): array
    {
        return $this->get('forecast', ['lat' => $lat, 'lon' => $lon])['list'] ?? [];
    }

    private function report(array $place): ?array
    {
        $report = $this->get('weather', $place);

        if (! $report) {
            return null;
        }
        $list = $this->forecast($report['coord']['lat'], $report['coord']['lon']);
        $hours = array_map($this->hour(...), $list);

        return [...$report, 'list' => $list, 'past' => [], 'stale' => false, 'yesterday' => null, 'hours' => $hours, 'days' => $this->days($hours, $report)];
    }

    private function hour(array $step): array
    {
        return [
            'time' => $step['dt'],
            'temp' => $step['main']['temp'],
            'feels' => $step['main']['feels_like'],
            'water' => ($step['rain']['3h'] ?? 0) + ($step['snow']['3h'] ?? 0),
            'chance' => isset($step['pop']) ? (int) round($step['pop'] * 100) : null,
            'clouds' => $step['clouds']['all'] ?? null,
            'wind' => $step['wind']['speed'],
            'gust' => $step['wind']['gust'] ?? null,
            'from' => $step['wind']['deg'],
            ...$step['weather'][0],
        ];
    }

    private function days(array $hours, array $report): array
    {
        $offset = $report['timezone'] ?? 0;

        return collect($hours)->groupBy(fn (array $hour) => intdiv($hour['time'] + $offset, 86400))->map(function ($steps, int $day) use ($offset, $report) {
            $noon = $steps->sortBy(fn (array $step) => abs($step['time'] + $offset - $day * 86400 - 43200))->first();
            $windy = $steps->sortByDesc('wind')->first();
            $today = $day === intdiv(($report['dt'] ?? 0) + $offset, 86400);

            return [
                'time' => $day * 86400 - $offset,
                'min' => $steps->min('temp'),
                'max' => $steps->max('temp'),
                'water' => round($steps->sum('water'), 1),
                'chance' => $steps->max('chance'),
                'wind' => $windy['wind'],
                'from' => $windy['from'],
                'uv' => null,
                'sunrise' => $today ? $report['sys']['sunrise'] ?? null : null,
                'sunset' => $today ? $report['sys']['sunset'] ?? null : null,
                'main' => $noon['main'],
                'description' => $noon['description'],
                'icon' => substr($noon['icon'], 0, 2).'d',
            ];
        })->values()->all();
    }

    private function get(string $path, array $query): ?array
    {
        return $this->ask(self::URL.$path, $query);
    }

    private function ask(string $url, array $query): ?array
    {
        try {
            $response = Http::timeout(8)->get($url, [...$query, 'units' => 'metric', 'appid' => config('services.weather.key')]);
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
