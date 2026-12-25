<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\WeatherData;
use App\Weather\AddressRefused;
use App\Weather\Budget;
use Illuminate\Cache\ArrayStore;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Process;
use Mockery;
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
        $this->getJson('/api/weather?q=London')->assertStatus(503)->assertJsonPath('message', fn (string $message) => str_contains($message, 'used up for today'));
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

    public function test_an_address_pays_for_what_its_requests_cost(): void
    {
        $this->fakeWeather();
        config(['services.weather.address_limits' => ['weather' => 5, 'places' => 1]]);

        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        $this->getJson('/api/weather?q=London')->assertStatus(503);
        $this->getJson('/api/places?q=Lond')->assertOk();
        $this->getJson('/api/places?q=Berl')->assertStatus(503);
        $this->assertSame([5, 1], [Budget::used(Budget::WEATHER), Budget::used(Budget::PLACES)]);

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->getJson('/api/places?q=Berl')->assertOk();
        $this->assertSame([2, 1], [Budget::used(Budget::PLACES), Budget::used(Budget::PLACES, '203.0.113.9')]);
    }

    public function test_a_refused_address_leaves_the_weather_of_the_others_fresh(): void
    {
        $this->travelTo('2026-12-25 08:00:00');
        $this->fakeWeather();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        config(['services.weather.address_limits.weather' => 5]);
        $this->travel(1)->hours();

        $this->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', true);
        Http::assertSentCount(2);
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', false);
        Http::assertSentCount(3);
        $this->withServerVariables(['REMOTE_ADDR' => '127.0.0.1'])->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', false);
    }

    public function test_after_an_outage_everybody_gets_the_last_answer_for_five_minutes(): void
    {
        $this->travelTo('2026-12-25 08:00:00');
        $this->fakeWeather();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk();
        config(['services.weather.daily_limits.weather' => 5]);
        $this->travel(1)->hours();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', true);
        config(['services.weather.daily_limits.weather' => 100]);

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', true);
        $this->travel(6)->minutes();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', false);
    }

    public function test_the_counters_start_again_with_the_day_and_expire(): void
    {
        $this->travelTo('2026-12-25 23:59:00');
        Budget::spend(Budget::PLACES, 4, '203.0.113.9');
        $this->assertSame(4, Budget::used(Budget::PLACES));
        $this->travelTo('2026-12-26 00:00:01');
        $this->assertSame(0, Budget::used(Budget::PLACES));
        $this->travelTo('2026-12-25 23:59:59.999999');
        $this->travel(1)->seconds();
        $this->assertSame(0, Budget::used(Budget::PLACES, '203.0.113.9'));
    }

    public function test_a_lock_that_cannot_be_had_never_counts_as_a_pass(): void
    {
        config(['services.weather.lock_wait' => 0]);
        $held = Cache::store('counters')->lock('budget:places', 10);
        $this->assertTrue($held->get());

        try {
            Budget::spend(Budget::PLACES, 1, '203.0.113.9');
            $this->fail('The budget was spent without the lock.');
        } catch (AddressRefused) {
            $this->assertSame(0, Budget::used(Budget::PLACES));
        }
        $held->release();
        Budget::spend(Budget::PLACES, 1, '203.0.113.9');
        $this->assertSame(1, Budget::used(Budget::PLACES));
    }

    /** Four processes on one database file, like the one of the demo, ask for more than there is. */
    public function test_processes_side_by_side_never_spend_more_than_the_budget(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'counters');
        config(['database.connections.counters.database' => $file]);
        $this->artisan('migrate', ['--database' => 'counters', '--path' => 'database/migrations/2026_12_25_000000_create_counters_table.php', '--force' => true])->assertSuccessful();
        $code = 'require "vendor/autoload.php"; $app = require "bootstrap/app.php"; $app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();'
            .'config(["services.weather.lock_wait" => 20, "services.weather.daily_limits.places" => 50]);'
            .'$won = 0; for ($i = 0; $i < 25; $i++) { Illuminate\Support\Facades\RateLimiter::hit("side", 600); try { App\Weather\Budget::spend("places", 1, "visitor $argv[1]"); $won++; } catch (App\Weather\WeatherUnavailable) {} } echo $won;';
        $env = ['COUNTERS_DRIVER' => 'database', 'COUNTERS_CONNECTION' => 'counters', 'COUNTERS_DATABASE' => $file];
        $runs = array_map(fn (int $number) => Process::path(base_path())->env($env)->start([PHP_BINARY, '-r', $code, '--', (string) $number]), range(1, 4));
        $won = array_map(fn ($run) => (int) $run->wait()->output(), $runs);

        config(['cache.stores.counters.driver' => 'database', 'cache.stores.counters.connection' => 'counters']);
        Cache::purge('counters');
        $this->assertSame(50, array_sum($won));
        $this->assertSame(50, Budget::used(Budget::PLACES));
        $this->assertSame(100, (int) Cache::store('counters')->get('side'));
        File::delete($file);
    }

    public function test_a_count_that_cannot_be_written_is_a_refusal(): void
    {
        $store = Mockery::mock(new ArrayStore)->makePartial();
        $store->shouldReceive('put')->andReturnFalse();
        Cache::extend('broken', fn () => Cache::repository($store));
        config(['cache.stores.counters' => ['driver' => 'broken']]);
        Cache::purge('counters');

        $this->expectException(AddressRefused::class);
        Budget::spend(Budget::PLACES, 1, '203.0.113.9');
    }

    public function test_a_refresh_asks_for_the_oldest_three_cities_only(): void
    {
        $this->fakeWeather();
        $user = User::factory()->create();
        foreach (range(1, 5) as $id) {
            $this->actingAs($user)->postJson('/api/user/add-city', ['city_id' => $id])->assertOk();
        }
        $this->getJson('/api/user/update-weather')->assertOk()->assertJsonPath('left', 0);
        $this->travel(31)->minutes();
        $before = Budget::used(Budget::WEATHER);

        $this->getJson('/api/user/update-weather')->assertOk()->assertJsonPath('left', 2);
        $this->assertLessThanOrEqual(12, Budget::used(Budget::WEATHER) - $before);
        $this->assertCount(2, array_filter($this->getJson('/api/user/cities')->json(), fn (array $city) => now()->diffInMinutes($city['latest_weather']['forecast_time'], true) > 30));
        $this->getJson('/api/user/update-weather')->assertOk()->assertJsonPath('left', 0);
    }

    public function test_an_old_answer_is_marked_and_is_not_kept_as_a_reading(): void
    {
        $this->travelTo('2026-12-25 08:00:00');
        $this->fakeWeather();
        $this->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', false);
        config(['services.weather.daily_limits.weather' => 5]);
        $this->travel(2)->hours();

        $this->getJson('/api/weather?q=Rzeszów')->assertOk()->assertJsonPath('stale', true);
        $this->assertSame(1, WeatherData::count());
    }
}
