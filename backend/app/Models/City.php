<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/** A city somebody looked up, with the weather collected for it. Its id outside is the one of OpenWeather and GeoNames.
   remember: Keeps the current weather, at most once in half an hour. An old answer of a silent service is no
   reading.
   rememberPast: Fills the last two days in from the past moments of a report, without touching what is there. */
class City extends Model
{
    use HasFactory;

    protected $fillable = [
        'openweather_city_id',
        'name',
        'state',
        'country_code',
        'lat',
        'lon',
        'timezone',
        'population',
    ];

    public function users()
    {
        return $this->belongsToMany(User::class, 'user_cities')->withTimestamps();
    }

    public function weatherData()
    {
        return $this->hasMany(WeatherData::class);
    }

    public function latestWeather()
    {
        return $this->hasOne(WeatherData::class)->latestOfMany('forecast_time');
    }

    public static function fromReport(array $report): self
    {
        return self::updateOrCreate(['openweather_city_id' => $report['id']], [
            'name' => $report['name'],
            'state' => $report['state'] ?? null,
            'country_code' => $report['sys']['country'] ?? null,
            'lat' => $report['coord']['lat'],
            'lon' => $report['coord']['lon'],
            'timezone' => $report['timezone'] ?? null,
            'population' => $report['population'] ?? null,
        ]);
    }

    public function remember(array $report, bool $always = false): void
    {
        if ($report['stale'] ?? false) {
            return;
        }
        if ($always || ! $this->weatherData()->where('forecast_time', '>', now()->subMinutes(30))->exists()) {
            $this->weatherData()->create(WeatherData::fromMoment($report, now()));
        }
    }

    public function rememberPast(array $report): void
    {
        foreach ($report['past'] as $moment) {
            $this->weatherData()->firstOrCreate(
                ['forecast_time' => Carbon::createFromTimestamp($moment['dt'])],
                WeatherData::fromMoment($moment, Carbon::createFromTimestamp($moment['dt'])),
            );
        }
    }
}
