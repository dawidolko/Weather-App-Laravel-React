<?php

namespace App\Http\Controllers;

use App\Models\City;
use App\Models\User;
use App\Weather\WeatherSource;
use App\Weather\WeatherUnavailable;
use Illuminate\Support\Str;

/**
 * The one-click sign-in of the public demo. Every click makes a guest of its
 * own, so visitors do not meet each other's cities, with three cities and the
 * real weather of their last two days. The nightly reset deletes the guests.
 * Outside the demo the address does not exist.
 */
class DemoController extends Controller
{
    public function login(WeatherSource $weather)
    {
        abort_unless(config('demo.enabled'), 404);

        $guest = User::create(['name' => 'Guest', 'email' => Str::uuid().'@demo.invalid', 'password' => Str::random(48)]);
        foreach (config('demo.cities') as $id) {
            $this->give($guest, $id, $weather);
        }

        return ['user' => $guest, 'token' => $guest->createToken('demo', ['*'], now()->addDay())->plainTextToken];
    }

    private function give(User $guest, int $id, WeatherSource $weather): void
    {
        try {
            $report = $weather->byId($id);
        } catch (WeatherUnavailable) {
            return;
        }
        if ($report) {
            $city = City::fromReport($report);
            $city->rememberPast($report);
            $guest->cities()->attach($city->id, ['created_at' => now()->subDays(2), 'updated_at' => now()]);
        }
    }
}
