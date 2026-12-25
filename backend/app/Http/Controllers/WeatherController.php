<?php

namespace App\Http\Controllers;

use App\Models\City;
use App\Weather\WeatherSource;
use Illuminate\Http\Request;

/** The weather of a city by its name, of the visitor's own position, and the forecast for a point. */
class WeatherController extends Controller
{
    public function searchCity(Request $request, WeatherSource $weather)
    {
        $name = trim((string) $request->query('q'));
        if (mb_strlen($name) < 2 || mb_strlen($name) > 80) {
            return response()->json(['message' => 'Enter the name of a city.'], 400);
        }

        $report = $weather->find($name);
        if (! $report) {
            return response()->json(['message' => 'City not found'], 404);
        }

        $city = City::fromReport($report);
        $city->remember($report);
        unset($report['past']);

        return response()->json([...$report, 'city_db_id' => $city->id, 'credit' => $weather->credit()]);
    }

    /** The position comes in the body, so it stays out of the server logs, and nothing about it is stored. */
    public function here(Request $request, WeatherSource $weather)
    {
        $place = $request->validate([
            'lat' => 'required|numeric|between:-90,90',
            'lon' => 'required|numeric|between:-180,180',
        ]);
        $report = $weather->at(round($place['lat'], 2), round($place['lon'], 2));
        unset($report['past'], $report['id']);

        return response()->json([...$report, 'name' => 'Your location', 'credit' => $weather->credit()])->header('Cache-Control', 'no-store');
    }

    public function forecast(Request $request, WeatherSource $weather)
    {
        $place = $request->validate([
            'lat' => 'required|numeric|between:-90,90',
            'lon' => 'required|numeric|between:-180,180',
        ]);

        return response()->json(['list' => $weather->forecast((float) $place['lat'], (float) $place['lon'])]);
    }
}
