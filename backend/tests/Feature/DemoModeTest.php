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

    public function test_the_demo_sign_in_does_not_exist_outside_the_demo(): void
    {
        $this->postJson('/api/demo/login')->assertNotFound();
        $this->artisan('app:reset-demo')->assertFailed();
    }
}
