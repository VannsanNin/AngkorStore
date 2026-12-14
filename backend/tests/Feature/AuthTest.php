<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\CreatesStoreData;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use CreatesStoreData, RefreshDatabase;

    public function test_a_customer_can_register_and_receives_a_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', [
            'name' => 'New Shopper',
            'email' => 'shopper@example.com',
            'phone' => '+85512345678',
            'password' => 'secret-password',
        ]);

        $response->assertCreated()
            ->assertJsonPath('success', true)
            ->assertJsonPath('data.user.email', 'shopper@example.com')
            ->assertJsonPath('data.user.roles.0', 'customer');

        $this->assertNotEmpty($response->json('data.token'));
        $this->assertDatabaseHas('users', ['email' => 'shopper@example.com', 'status' => 'active']);
    }

    public function test_login_rejects_wrong_password(): void
    {
        User::factory()->create(['email' => 'known@example.com', 'password' => 'right-password']);

        $this->postJson('/api/v1/auth/login', ['email' => 'known@example.com', 'password' => 'wrong-password'])
            ->assertStatus(422)
            ->assertJsonPath('error.code', 'VALIDATION_FAILED');
    }

    public function test_authenticated_user_can_fetch_their_profile(): void
    {
        $user = $this->createUserWithRole('customer');
        $token = $this->tokenFor($user);

        $this->withHeader('Authorization', "Bearer {$token}")
            ->getJson('/api/v1/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', $user->email);
    }

    public function test_logout_revokes_the_token(): void
    {
        $user = $this->createUserWithRole('customer');
        $token = $this->tokenFor($user);

        $this->withHeader('Authorization', "Bearer {$token}")->postJson('/api/v1/auth/logout')->assertOk();

        $this->app['auth']->forgetGuards();

        $this->withHeader('Authorization', "Bearer {$token}")->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_suspended_users_cannot_log_in(): void
    {
        User::factory()->create(['email' => 'suspended@example.com', 'password' => 'secret-password', 'status' => 'suspended']);

        $this->postJson('/api/v1/auth/login', ['email' => 'suspended@example.com', 'password' => 'secret-password'])
            ->assertStatus(422);
    }
}
