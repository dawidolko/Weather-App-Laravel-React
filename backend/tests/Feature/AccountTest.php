<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
        $this->getJson('/api/user/cities')->assertOk()->assertJsonCount(9);
        $this->getJson('/api/city-history/'.$user->cities()->first()->id)->assertOk()->assertJsonCount(1);
        $this->actingAs(User::factory()->create())->getJson('/api/city-history/'.$user->cities()->first()->id)->assertNotFound();
    }
}
