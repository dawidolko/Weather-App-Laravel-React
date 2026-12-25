<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

/** Accounts and the saved cities. */
class AccountTest extends TestCase
{
    use RefreshDatabase;

    public function test_signing_in_needs_the_right_password(): void
    {
        $user = User::factory()->create();

        $this->postJson('/api/login', ['email' => $user->email, 'password' => 'wrong'])->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->postJson('/api/login', ['email' => 'nobody@example.com', 'password' => 'wrong'])->assertUnprocessable()
            ->assertJsonPath('errors.email.0', 'The provided credentials are incorrect.');
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk()->json('token');

        $this->withToken($token)->getJson('/api/user')->assertOk()->assertJsonPath('email', $user->email)->assertJsonMissingPath('password');
    }

    public function test_sign_in_attempts_are_limited(): void
    {
        foreach (range(1, 6) as $attempt) {
            $this->postJson('/api/login', ['email' => 'a@example.com', 'password' => 'x'])->assertUnprocessable();
        }
        $this->postJson('/api/login', ['email' => 'a@example.com', 'password' => 'x'])->assertTooManyRequests();
    }

    public function test_cities_are_saved_up_to_ten_and_removed(): void
    {
        $this->fakeWeather();
        $user = User::factory()->create();

        foreach (range(1, 10) as $id) {
            $this->actingAs($user)->postJson('/api/user/add-city', ['city_id' => $id])->assertOk();
        }
        $this->postJson('/api/user/add-city', ['city_id' => 11])->assertStatus(400);
        $this->postJson('/api/user/add-city', ['city_id' => 3])->assertOk()->assertJsonPath('message', 'City already added.');
        $this->postJson('/api/user/remove-city', ['city_id' => 3])->assertOk();
        $this->getJson('/api/user/cities')->assertOk()->assertJsonCount(9)->assertJsonPath('0.latest_weather.temperature', 4.7)->assertJsonPath('0.weather_data.0.temperature', 4.7);
        $history = $this->getJson('/api/city-history/'.$user->cities()->first()->id)->assertOk()->json();
        $this->assertGreaterThan(15, count($history));
        $this->assertEqualsWithDelta(48, now()->diffInHours($history[0]['forecast_time'], true), 3);
        $this->actingAs(User::factory()->create())->getJson('/api/city-history/'.$user->cities()->first()->id)->assertNotFound();
    }

    public function test_a_new_password_needs_the_current_one_and_ends_the_other_sessions(): void
    {
        $user = User::factory()->create();
        $other = $user->createToken('web')->plainTextToken;
        $token = $this->postJson('/api/login', ['email' => $user->email, 'password' => 'password'])->assertOk()->json('token');
        $new = ['name' => 'New', 'password' => 'another-one', 'password_confirmation' => 'another-one'];

        $this->withToken($token)->postJson('/api/user/update', $new)->assertUnprocessable()->assertJsonValidationErrors('current_password');
        $this->postJson('/api/user/update', [...$new, 'current_password' => 'wrong'])->assertUnprocessable()->assertJsonValidationErrors('current_password');
        $this->assertTrue(Hash::check('password', $user->refresh()->password));

        $this->postJson('/api/user/update', ['name' => 'Only the name'])->assertOk()->assertJsonPath('user.name', 'Only the name');
        $this->assertSame(2, $user->tokens()->count());

        $this->postJson('/api/user/update', [...$new, 'current_password' => 'password'])->assertOk();
        $this->assertTrue(Hash::check('another-one', $user->refresh()->password));
        $this->getJson('/api/user')->assertOk();
        $this->app['auth']->forgetGuards();
        $this->withToken($other)->getJson('/api/user')->assertUnauthorized();
    }

    public function test_a_session_ends_after_thirty_days(): void
    {
        $fields = ['name' => 'A', 'email' => 'a@example.com', 'password' => 'secret1', 'password_confirmation' => 'secret1'];
        $token = $this->postJson('/api/register', $fields)->assertOk()->json('token');

        $this->travel(29)->days();
        $this->withToken($token)->getJson('/api/user')->assertOk();
        $this->travel(2)->days();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_a_password_of_spaces_is_refused_and_changes_nothing(): void
    {
        $user = User::factory()->create();
        $this->withToken($user->createToken('web')->plainTextToken)->withoutMiddleware(ThrottleRequests::class);

        foreach ([' ', '        ', [' '], ['another-one'], []] as $password) {
            foreach ([[], ['current_password' => null], ['current_password' => 'password']] as $current) {
                $this->postJson('/api/user/update', ['name' => 'New', 'password' => $password, 'password_confirmation' => $password, ...$current]);
                $this->assertTrue(Hash::check('password', $user->refresh()->password), json_encode([$password, $current]));
            }
        }

        $this->postJson('/api/user/update', ['name' => 'New', 'password' => '        ', 'password_confirmation' => '        '])
            ->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->postJson('/api/user/update', ['name' => 'Only the name', 'password' => '', 'password_confirmation' => ''])->assertOk();
    }
}
