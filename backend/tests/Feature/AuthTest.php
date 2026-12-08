<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_register_with_email_and_password(): void
    {
        $response = $this->postJson('/api/auth/register', [
            'email' => '  New@Example.com ',
            'password' => 'secret123',
            'password_confirmation' => 'secret123',
        ]);

        $response->assertCreated()
            ->assertJsonPath('user.email', 'new@example.com')
            ->assertJsonStructure(['token', 'user' => ['id', 'email']]);

        $this->assertDatabaseHas('users', ['email' => 'new@example.com']);
        $this->assertNotSame('secret123', User::first()->password);
    }

    public function test_registration_validates_input(): void
    {
        User::factory()->create(['email' => 'taken@example.com']);

        $this->postJson('/api/auth/register', [
            'email' => 'taken@example.com',
            'password' => 'short',
            'password_confirmation' => 'different',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'password']);

        $this->postJson('/api/auth/register', [
            'email' => 'not-an-email',
            'password' => 'secret123',
            'password_confirmation' => 'secret124',
        ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email'])
            ->assertJsonPath('errors.password.0', 'The passwords do not match.');
    }

    public function test_user_can_log_in_and_fetch_their_account(): void
    {
        User::factory()->create(['email' => 'me@example.com', 'password' => 'secret123']);

        $token = $this->postJson('/api/auth/login', ['email' => 'ME@example.com', 'password' => 'secret123'])
            ->assertOk()
            ->assertJsonPath('user.email', 'me@example.com')
            ->json('token');

        $this->withToken($token)->getJson('/api/auth/user')
            ->assertOk()
            ->assertJsonPath('data.email', 'me@example.com');
    }

    public function test_login_rejects_wrong_password_and_unknown_email_the_same_way(): void
    {
        User::factory()->create(['email' => 'me@example.com', 'password' => 'secret123']);

        foreach ([['me@example.com', 'wrong-pass1'], ['nobody@example.com', 'secret123']] as [$email, $password]) {
            $this->postJson('/api/auth/login', ['email' => $email, 'password' => $password])
                ->assertUnprocessable()
                ->assertJsonPath('errors.email.0', 'The email or password is incorrect.');
        }
    }

    public function test_logout_revokes_the_token(): void
    {
        User::factory()->create(['email' => 'me@example.com', 'password' => 'secret123']);
        $token = $this->postJson('/api/auth/login', ['email' => 'me@example.com', 'password' => 'secret123'])->json('token');

        $this->withToken($token)->postJson('/api/auth/logout')->assertNoContent();

        $this->assertDatabaseCount('personal_access_tokens', 0);
        $this->app['auth']->forgetGuards();
        $this->withToken($token)->getJson('/api/auth/user')->assertUnauthorized();
    }

    public function test_account_endpoint_requires_a_token(): void
    {
        $this->getJson('/api/auth/user')->assertUnauthorized();
    }

    public function test_login_attempts_are_rate_limited(): void
    {
        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/auth/login', ['email' => 'x@example.com', 'password' => 'nope']);
        }

        $this->postJson('/api/auth/login', ['email' => 'x@example.com', 'password' => 'nope'])->assertTooManyRequests();
    }
}
