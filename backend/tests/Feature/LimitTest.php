<?php

namespace Tests\Feature;

use App\Weather\Budget;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** One visitor cannot use up the day of the weather service, and typing in the search field cannot use up the forecasts. */
class LimitTest extends TestCase
{
    use RefreshDatabase;

    public function test_suggestions_never_touch_the_budget_of_the_weather(): void
    {
        $this->fakeWeather();
        config(['services.weather.daily_limits.places' => 2]);

        $this->getJson('/api/places?q=Lond')->assertOk();
        $this->getJson('/api/places?q=Londo')->assertOk();
        $this->getJson('/api/places?q=Berl')->assertStatus(503)->assertJsonPath('message', 'The suggestions are used up for today. Type the whole name of the city and press Enter.');
        $this->getJson('/api/places?q='.urlencode('  LOND '))->assertOk()->assertJsonCount(1);
        Http::assertSentCount(2);
        $this->assertSame([2, 0], [Budget::used(Budget::PLACES), Budget::used(Budget::WEATHER)]);

        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        $this->assertSame([2, 5], [Budget::used(Budget::PLACES), Budget::used(Budget::WEATHER)]);
    }

    public function test_both_budgets_together_stay_below_the_free_limit(): void
    {
        $this->assertLessThan(10000, array_sum(config('services.weather.daily_limits')));
    }

    public function test_the_last_answer_is_given_again_when_the_budget_is_used_up(): void
    {
        $this->travelTo('2026-12-25 08:00:00');
        $this->fakeWeather();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        config(['services.weather.daily_limits.weather' => 5]);
        $this->travel(2)->hours();

        $this->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('main.temp', 4.7);
        Http::assertSentCount(2);
        $this->getJson('/api/weather?q=London')->assertStatus(503)->assertJsonPath('message', fn (string $message) => str_contains($message, 'used up its weather requests for today'));
        $this->travel(11)->hours();
        $this->getJson('/api/weather?q=Rzeszów')->assertStatus(503);
    }

    public function test_an_address_has_a_limit_for_a_minute_and_for_a_day(): void
    {
        $this->fakeWeather();
        foreach ([['/api/places?q=Lond', 60, 300, 'suggestions'], ['/api/weather?q=Rzeszów', 40, 600, 'weather requests']] as [$url, $minute, $day, $what]) {
            foreach (range(1, $day) as $call) {
                $this->getJson($url)->assertOk();
                if ($call === $minute) {
                    $this->getJson($url)->assertTooManyRequests();
                }
                if ($call % $minute === 0) {
                    $this->travel(61)->seconds();
                }
            }
            $this->getJson($url)->assertTooManyRequests()->assertJsonPath('message', "Your network has used up its $what for today. Come back tomorrow.");
            $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->getJson($url)->assertOk();
            $this->withServerVariables(['REMOTE_ADDR' => '127.0.0.1']);
        }
        $this->travel(1)->days();
        $this->getJson('/api/places?q=Lond')->assertOk();
    }

    public function test_the_counted_address_is_the_visitor_and_cannot_be_forged(): void
    {
        config(['trustedproxy.proxies' => '127.0.0.1,172.16.0.0/12']);
        $this->fakeWeather();
        $ask = fn (string $from, string $forwarded) => $this->withServerVariables(['REMOTE_ADDR' => $from])
            ->getJson('/api/places?q=Lond', ['X-Forwarded-For' => $forwarded]);

        foreach (range(1, 60) as $call) {
            $ask('172.18.0.2', '203.0.113.5')->assertOk();
        }
        $ask('172.18.0.2', '203.0.113.5')->assertTooManyRequests();
        $ask('172.18.0.2', '198.51.100.7, 203.0.113.5')->assertTooManyRequests();
        $ask('172.18.0.2', '203.0.113.6')->assertOk();

        foreach (range(1, 60) as $call) {
            $ask('198.51.100.20', "203.0.113.$call")->assertOk();
        }
        $ask('198.51.100.20', '203.0.113.200')->assertTooManyRequests();

        foreach (range(1, 60) as $call) {
            $ask('172.18.0.2', '2001:db8:1:2::'.dechex($call))->assertOk();
        }
        $ask('172.18.0.2', '2001:db8:1:2:ffff::1')->assertTooManyRequests();
        $ask('172.18.0.2', '2001:db8:1:3::1')->assertOk();
    }
}
