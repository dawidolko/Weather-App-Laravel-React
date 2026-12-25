<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Carbon;

/** The weather of a city at one moment, in the zone of the application. */
class WeatherData extends Model
{
    use HasFactory;

    protected $fillable = [
        'city_id',
        'forecast_time',
        'temperature',
        'feels_like',
        'pressure',
        'humidity',
        'clouds',
        'wind_speed',
        'wind_deg',
        'visibility',
        'rain',
        'snow',
        'weather_main',
        'weather_description',
    ];

    public $timestamps = false;

    protected $casts = [
        'forecast_time' => 'datetime',
    ];

    public function city()
    {
        return $this->belongsTo(City::class);
    }

    public static function fromMoment(array $moment, Carbon $time): array
    {
        return [
            'forecast_time' => $time,
            'temperature' => $moment['main']['temp'],
            'feels_like' => $moment['main']['feels_like'],
            'pressure' => $moment['main']['pressure'],
            'humidity' => $moment['main']['humidity'],
            'clouds' => $moment['clouds']['all'] ?? null,
            'wind_speed' => $moment['wind']['speed'],
            'wind_deg' => $moment['wind']['deg'],
            'visibility' => $moment['visibility'] ?? null,
            'rain' => $moment['rain']['1h'] ?? null,
            'snow' => $moment['snow']['1h'] ?? null,
            'weather_main' => $moment['weather'][0]['main'],
            'weather_description' => $moment['weather'][0]['description'],
        ];
    }
}
