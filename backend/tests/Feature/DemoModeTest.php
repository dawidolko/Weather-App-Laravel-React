<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

/** What the public demo changes (config/demo.php). */
class DemoModeTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_click_makes_a_guest_with_cities_and_their_past(): void
    {
        config(['demo.enabled' => true]);
        $this->fakeWeather();

        $first = $this->postJson('/api/demo/login')->assertOk()->assertHeader('X-Robots-Tag', 'noindex, nofollow')->json();
        $second = $this->postJson('/api/demo/login')->assertOk()->json();
        $this->assertNotSame($first['user']['id'], $second['user']['id']);

        $cities = $this->withToken($first['token'])->getJson('/api/user/cities')->assertOk()->assertJsonCount(3)->json();
        $this->assertGreaterThanOrEqual(15, count($this->getJson('/api/city-history/'.$cities[0]['id'])->assertOk()->json()));
        $this->postJson('/api/user/remove-city', ['city_id' => $cities[0]['openweather_city_id']])->assertOk();
        $this->assertSame(3, User::find($second['user']['id'])->cities()->count());
    }

    public function test_a_guest_gets_in_when_the_weather_service_is_silent(): void
    {
        config(['demo.enabled' => true]);
        Http::fake(fn () => Http::response('', 500));

        $this->postJson('/api/demo/login')->assertOk()->assertJsonPath('user.name', 'Guest');
    }

    public function test_nothing_personal_can_be_left(): void
    {
        config(['demo.enabled' => true]);
        $user = User::factory()->create();

        $this->postJson('/api/register', ['name' => 'A', 'email' => 'a@example.com', 'password' => 'secret1', 'password_confirmation' => 'secret1'])->assertForbidden();
        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertForbidden();
        $this->actingAs($user)->postJson('/api/user/update', ['name' => 'New'])->assertForbidden();
        $this->assertSame(1, User::count());
    }

    public function test_a_new_guest_brings_no_new_quota_to_an_address(): void
    {
        config(['demo.enabled' => true]);
        $this->fakeWeather();
        foreach (range(1, 40) as $call) {
            $this->actingAs(User::factory()->create())->getJson('/api/user/cities')->assertOk();
        }

        $this->actingAs(User::factory()->create())->getJson('/api/user/cities')->assertTooManyRequests();
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.9'])->getJson('/api/user/cities')->assertOk();
    }

    public function test_an_address_opens_twenty_guest_accounts_a_day(): void
    {
        config(['demo.enabled' => true]);
        $this->fakeWeather();
        foreach (range(1, 20) as $guest) {
            $this->postJson('/api/demo/login')->assertOk();
            $this->travel(1)->minutes();
        }

        $this->postJson('/api/demo/login')->assertTooManyRequests()->assertJsonPath('message', 'Too many guest accounts from your network today. Come back tomorrow.');
        $this->assertSame(20, User::count());
        $this->travel(1)->days();
        $this->postJson('/api/demo/login')->assertOk();
    }

    public function test_the_demo_sign_in_does_not_exist_outside_the_demo(): void
    {
        $this->postJson('/api/demo/login')->assertNotFound();
        $this->artisan('app:reset-demo')->assertFailed();
    }
}
