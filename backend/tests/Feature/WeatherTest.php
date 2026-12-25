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

    public function test_the_answer_has_the_coming_hours_and_days(): void
    {
        $this->fakeWeather();
        $now = now()->startOfHour()->timestamp;

        $answer = $this->getJson('/api/weather?q=Rzeszów')->assertOk()
            ->assertJsonPath('yesterday', 4.7)->assertJsonCount(7, 'days')
            ->assertJsonPath('hours.0.water', 0.5)->assertJsonPath('hours.0.chance', 70)->assertJsonPath('hours.0.gust', 6.1)->assertJsonPath('hours.0.icon', '10d')
            ->assertJsonPath('days.0.min', -1.2)->assertJsonPath('days.0.max', 6.4)->assertJsonPath('days.0.water', 3.4)->assertJsonPath('days.0.description', 'light rain');
        $this->assertGreaterThanOrEqual($now - 3600, $answer->json('hours.0.time'));
        $this->assertSame(3600, $answer->json('hours.1.time') - $answer->json('hours.0.time'));
        $this->assertSame(now()->startOfDay()->timestamp, $answer->json('days.0.time'));
        $this->assertSame(29000, $answer->json('days.0.sunset') - $answer->json('days.0.sunrise'));
    }

    public function test_places_are_suggested_and_opened_by_their_id(): void
    {
        $this->fakeWeather();

        $this->getJson('/api/places?q=Rzesz')->assertOk()
            ->assertExactJson([['id' => 759734, 'name' => 'Rzeszów', 'state' => 'Subcarpathia', 'country' => 'PL']]);
        $this->getJson('/api/places?q=rzesz')->assertOk()->assertJsonCount(1);
        Http::assertSentCount(1);
        $this->getJson('/api/places?q=R')->assertOk()->assertExactJson([]);
        $this->getJson('/api/places?q=Nowhere')->assertOk()->assertExactJson([]);
        $this->assertSame(0, City::count());

        $this->getJson('/api/weather/city/759734')->assertOk()->assertJsonPath('id', 759734)->assertJsonPath('name', 'City 759734');
        $this->getJson('/api/weather/city/abc')->assertNotFound();
    }

    public function test_a_weather_request_weighs_more_against_the_daily_limit(): void
    {
        $this->fakeWeather();
        config(['services.weather.daily_limit' => 5]);

        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        $this->getJson('/api/places?q=London')->assertStatus(503);
        Http::assertSentCount(2);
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

        $this->getJson('/api/weather?q=London')->assertOk()->assertJsonPath('name', 'London')->assertJsonCount(1, 'list')
            ->assertJsonCount(1, 'hours')->assertJsonPath('hours.0.temp', 5)->assertJsonPath('days.0.max', 5)->assertJsonPath('days.0.chance', null)->assertJsonPath('yesterday', null);
    }
}
