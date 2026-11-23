<?php

namespace Tests\Feature\Auth;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Inertia\Testing\AssertableInertia as Assert;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as SocialiteUser;
use Mockery;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    public function test_auth_screens_render_inertia_pages(): void
    {
        $this->get('/login')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Auth/Login'));

        $this->get('/register')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Auth/Register'));

        $this->get('/forgot-password')
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Auth/ForgotPassword'));
    }

    public function test_users_redirect_to_role_specific_dashboards_on_login(): void
    {
        $admin = User::factory()->admin()->create(['password' => 'Secret123!']);
        $teacher = User::factory()->teacher()->create(['password' => 'Secret123!']);
        $student = User::factory()->student()->create(['password' => 'Secret123!']);

        $this->post('/login', [
            'email' => $admin->email,
            'password' => 'Secret123!',
        ])->assertRedirect(route('admin.dashboard'));

        $this->assertAuthenticatedAs($admin);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $admin->id,
            'action' => 'auth.login',
        ]);
        $this->assertNotNull($admin->fresh()->last_login_at);

        $this->post('/logout')->assertRedirect(route('login'));
        $this->assertGuest();

        $this->post('/login', [
            'email' => $teacher->email,
            'password' => 'Secret123!',
        ])->assertRedirect(route('teacher.dashboard'));

        $this->post('/logout');

        $this->post('/login', [
            'email' => $student->email,
            'password' => 'Secret123!',
        ])->assertRedirect(route('student.dashboard'));
    }

    public function test_invalid_credentials_fail_and_rate_limiter_triggers(): void
    {
        $student = User::factory()->student()->create(['password' => 'ValidPass123!']);

        for ($i = 0; $i < 5; $i++) {
            $this->post('/login', [
                'email' => $student->email,
                'password' => 'WrongPass999!',
            ])->assertSessionHasErrors('email');
        }

        $response = $this->post('/login', [
            'email' => $student->email,
            'password' => 'ValidPass123!',
        ]);

        $response->assertSessionHasErrors('email');
        $this->assertStringContainsString('Terlalu banyak percobaan masuk', session('errors')->first('email'));
        $this->assertGuest();
    }

    public function test_inactive_user_cannot_login_or_access_authenticated_routes(): void
    {
        $inactive = User::factory()->student()->inactive()->create(['password' => 'Secret123!']);

        $this->post('/login', [
            'email' => $inactive->email,
            'password' => 'Secret123!',
        ])->assertSessionHasErrors('email');

        $this->assertGuest();

        // Jika akun dinonaktifkan saat sudah memiliki sesi aktif, middleware 'active' memaksa logout
        $this->actingAs($inactive)
            ->get(route('student.dashboard'))
            ->assertRedirect(route('login'));

        $this->assertGuest();
    }

    public function test_student_registration_creates_student_user_and_profile(): void
    {
        $response = $this->post('/register', [
            'name' => 'Andi Wijaya',
            'email' => 'andi.wijaya@example.com',
            'phone' => '081234567890',
            'target_instansi' => 'Kementerian Keuangan RI',
            'password' => 'Password123!',
            'password_confirmation' => 'Password123!',
        ]);

        $response->assertRedirect(route('student.dashboard'));
        $this->assertAuthenticated();

        $user = User::query()->with(['role', 'profile'])->where('email', 'andi.wijaya@example.com')->first();
        $this->assertNotNull($user);
        $this->assertSame(UserRole::Siswa, $user->role->name);
        $this->assertSame('081234567890', $user->profile->phone);
        $this->assertSame('Kementerian Keuangan RI', $user->profile->target_instansi);
        $this->assertDatabaseHas('activity_logs', [
            'user_id' => $user->id,
            'action' => 'auth.register',
        ]);
    }

    public function test_password_reset_flow_updates_user_password(): void
    {
        $user = User::factory()->student()->create(['password' => 'OldPass123!']);

        $token = Password::broker()->createToken($user);

        $this->get(route('password.reset', ['token' => $token, 'email' => $user->email]))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page->component('Auth/ResetPassword'));

        $this->post(route('password.store'), [
            'token' => $token,
            'email' => $user->email,
            'password' => 'NewPass456!',
            'password_confirmation' => 'NewPass456!',
        ])->assertRedirect(route('login'));

        $this->assertTrue(Hash::check('NewPass456!', $user->fresh()->password));
    }

    public function test_google_oauth_handles_unconfigured_state_and_successful_callback(): void
    {
        config()->set('services.google.client_id', null);
        config()->set('services.google.client_secret', null);

        $this->get(route('auth.google.redirect'))
            ->assertRedirect(route('login'))
            ->assertSessionHas('warning');

        // Simulasikan credential Google OAuth aktif + callback Socialite
        config()->set('services.google.client_id', 'test-client-id');
        config()->set('services.google.client_secret', 'test-client-secret');

        $mockSocialiteUser = Mockery::mock(SocialiteUser::class);
        $mockSocialiteUser->shouldReceive('getId')->andReturn('google-uid-999');
        $mockSocialiteUser->shouldReceive('getEmail')->andReturn('peserta.google@example.com');
        $mockSocialiteUser->shouldReceive('getName')->andReturn('Peserta Google');
        $mockSocialiteUser->shouldReceive('getAvatar')->andReturn('https://lh3.googleusercontent.com/avatar.png');

        Socialite::shouldReceive('driver')
            ->with('google')
            ->once()
            ->andReturnSelf();
        Socialite::shouldReceive('user')
            ->once()
            ->andReturn($mockSocialiteUser);

        $this->get(route('auth.google.callback'))
            ->assertRedirect(route('student.dashboard'));

        $this->assertAuthenticated();
        $this->assertDatabaseHas('users', [
            'email' => 'peserta.google@example.com',
            'google_id' => 'google-uid-999',
        ]);
    }
}
