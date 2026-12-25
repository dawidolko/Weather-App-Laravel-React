<?php

namespace Tests\Feature;

use App\Models\City;
use App\Models\WeatherData;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** The weather of a city and of a position, from Open-Meteo and from OpenWeather. */
class WeatherTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_city_answers_in_the_shape_the_pages_read(): void
    {
        $this->fakeWeather();

        $answer = $this->getJson('/api/weather?q=Rzeszów')->assertOk()
            ->assertJsonPath('name', 'Rzeszów')->assertJsonPath('sys.country', 'PL')->assertJsonPath('main.temp', 4.7)
            ->assertJsonPath('weather.0.description', 'moderate rain')->assertJsonPath('weather.0.icon', '10d')
            ->assertJsonPath('credit.name', 'Open-Meteo.com')->assertJsonMissingPath('past')->assertJsonCount(40, 'list');
        $this->assertStringEndsWith(':00:00', $answer->json('list.0.dt_txt'));
        $this->assertSame(10800, $answer->json('list.1.dt') - $answer->json('list.0.dt'));
        $this->assertSame(City::first()->id, $answer->json('city_db_id'));
    }

    public function test_answers_are_kept_and_the_history_grows_once_in_half_an_hour(): void
    {
        $this->fakeWeather();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        $this->getJson('/api/weather?q=rzeszów')->assertOk();

        Http::assertSentCount(2);
        $this->assertSame(1, WeatherData::count());

        $this->travel(31)->minutes();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        Http::assertSentCount(3);
        $this->assertSame(2, WeatherData::count());
    }

    public function test_an_unknown_city_and_an_empty_name_are_refused(): void
    {
        $this->fakeWeather();
        $this->getJson('/api/weather?q=Nowhere')->assertNotFound();
        $this->getJson('/api/weather?q=')->assertStatus(400);
        $this->assertSame(0, City::count());
    }

    public function test_the_position_of_a_visitor_leaves_no_trace(): void
    {
        $this->fakeWeather();
        $before = Cache::getStore();

        $this->postJson('/api/weather/here', ['lat' => 50.123456, 'lon' => 21.987654])->assertOk()
            ->assertJsonPath('name', 'Your location')->assertJsonPath('coord.lat', 50.12)->assertJsonMissingPath('id');

        $this->assertSame(0, City::count() + WeatherData::count());
        $this->assertFalse($before->get('weather:50.12:21.99') !== null);
        $this->postJson('/api/weather/here', ['lat' => 95, 'lon' => 0])->assertUnprocessable();
    }

    public function test_a_silent_service_and_a_used_up_limit_answer_503(): void
    {
        Http::fake(fn () => Http::response('', 500));
        $this->getJson('/api/weather?q=Rzeszów')->assertStatus(503)->assertJsonStructure(['message']);

        config(['services.weather.daily_limit' => 1]);
        $this->getJson('/api/weather?q=Kraków')->assertStatus(503);
        Http::assertSentCount(1);
    }

    public function test_openweather_is_used_when_there_is_a_key(): void
    {
        config(['services.weather.provider' => 'openweather', 'services.weather.key' => 'test']);
        $moment = ['main' => ['temp' => 5, 'feels_like' => 3, 'pressure' => 1000, 'humidity' => 80], 'wind' => ['speed' => 2, 'deg' => 10], 'weather' => [['main' => 'Clouds', 'description' => 'few clouds', 'icon' => '02d']]];
        Http::fake([
            'api.openweathermap.org/data/2.5/weather*' => Http::response([...$moment, 'id' => 7, 'name' => 'London', 'coord' => ['lat' => 51.5, 'lon' => -0.1], 'sys' => ['country' => 'GB']]),
            'api.openweathermap.org/data/2.5/forecast*' => Http::response(['list' => [[...$moment, 'dt' => 1, 'dt_txt' => '2026-12-25 12:00:00']]]),
        ]);

        $this->getJson('/api/weather?q=London')->assertOk()->assertJsonPath('name', 'London')->assertJsonCount(1, 'list');
    }
}
