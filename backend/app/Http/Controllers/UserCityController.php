<?php

namespace App\Http\Controllers;

use App\Models\City;
use App\Weather\WeatherSource;
use App\Weather\WeatherUnavailable;
use Illuminate\Http\Request;

/** The saved cities of the signed-in user, at most ten, and the weather collected since each was added. */
class UserCityController extends Controller
{
    private const MOST = 10;

    public function addCity(Request $request, WeatherSource $weather)
    {
        $user = $request->user();
        $id = $request->validate(['city_id' => 'required|integer|min:1'])['city_id'];

        if ($user->cities()->where('openweather_city_id', $id)->exists()) {
            return response()->json(['message' => 'City already added.']);
        }
        if ($user->cities()->count() >= self::MOST) {
            return response()->json(['message' => 'Max 10 cities allowed'], 400);
        }

        $report = $weather->byId($id);
        if (! $report) {
            return response()->json(['message' => 'City not found'], 404);
        }

        $city = City::fromReport($report);
        $user->cities()->attach($city->id);
        $city->remember($report, always: true);

        return response()->json(['message' => 'City added successfully']);
    }

    public function removeCity(Request $request)
    {
        $id = $request->validate(['city_id' => 'required|integer'])['city_id'];
        $city = $request->user()->cities()->where('openweather_city_id', $id)->first();
        if (! $city) {
            return response()->json(['message' => 'City not found'], 404);
        }

        $request->user()->cities()->detach($city->id);

        return response()->json(['message' => 'City removed successfully']);
    }

    public function getUserCities(Request $request)
    {
        return response()->json($request->user()->cities()->with('latestWeather')->orderBy('name')->get());
    }

    public function updateWeatherData(Request $request, WeatherSource $weather)
    {
        $request->user()->cities->each(fn (City $city) => $this->refresh($city, $weather));

        return response()->json(['message' => 'Weather data updated']);
    }

    public function getCityHistory(Request $request, WeatherSource $weather, int $cityId)
    {
        $city = $request->user()->cities()->where('cities.id', $cityId)->first();
        if (! $city) {
            return response()->json(['message' => 'City not found or not authorized'], 404);
        }
        $this->refresh($city, $weather);

        return response()->json($city->weatherData()
            ->where('forecast_time', '>=', $city->pivot->created_at)
            ->orderBy('forecast_time')
            ->get());
    }

    /** When the service does not answer, the weather collected so far is still worth showing. */
    private function refresh(City $city, WeatherSource $weather): void
    {
        try {
            if ($report = $weather->byId($city->openweather_city_id)) {
                $city->remember($report);
            }
        } catch (WeatherUnavailable) {
            return;
        }
    }
}
