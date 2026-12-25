<?php

namespace App\Weather;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/** The weather from OpenWeather, with the key from OPENWEATHER_API_KEY. */
class OpenWeather implements WeatherSource
{
    private const URL = 'https://api.openweathermap.org/data/2.5/';

    public function credit(): array
    {
        return ['name' => 'OpenWeather', 'url' => 'https://openweathermap.org/'];
    }

    public function find(string $name): ?array
    {
        return $this->report(['q' => $name]);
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

        return $report ? [...$report, 'list' => $this->forecast($report['coord']['lat'], $report['coord']['lon']), 'past' => []] : null;
    }

    private function get(string $path, array $query): ?array
    {
        try {
            $response = Http::timeout(8)->get(self::URL.$path, [...$query, 'units' => 'metric', 'appid' => config('services.weather.key')]);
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
