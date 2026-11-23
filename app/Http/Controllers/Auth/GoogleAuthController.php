<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Laravel\Socialite\Facades\Socialite;
use Throwable;

class GoogleAuthController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function redirect(): RedirectResponse
    {
        if (! $this->isConfigured()) {
            return redirect()
                ->route('login')
                ->with('warning', 'Google OAuth belum dikonfigurasi pada environment server (.env). Silakan masuk menggunakan email dan kata sandi.');
        }

        return Socialite::driver('google')->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        if (! $this->isConfigured()) {
            return redirect()
                ->route('login')
                ->with('warning', 'Google OAuth belum dikonfigurasi pada environment server.');
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (Throwable) {
            return redirect()
                ->route('login')
                ->with('error', 'Autentikasi akun Google gagal atau dibatalkan. Silakan coba lagi.');
        }

        $email = $googleUser->getEmail();
        if (! $email) {
            return redirect()
                ->route('login')
                ->with('error', 'Akun Google Anda tidak menyediakan alamat email yang dapat diverifikasi.');
        }

        $user = DB::transaction(function () use ($googleUser, $email): User {
            $existing = User::query()
                ->where('google_id', $googleUser->getId())
                ->orWhere('email', $email)
                ->first();

            if ($existing) {
                $existing->forceFill([
                    'google_id' => $existing->google_id ?: $googleUser->getId(),
                    'avatar_path' => $existing->avatar_path ?: $googleUser->getAvatar(),
                    'email_verified_at' => $existing->email_verified_at ?: now(),
                    'last_login_at' => now(),
                ])->save();

                return $existing;
            }

            $studentRole = Role::query()->firstOrCreate(
                ['name' => UserRole::Siswa->value],
                [
                    'label' => UserRole::Siswa->label(),
                    'description' => 'Peserta pembelajaran LMS dan simulasi ujian CAT CPNS.',
                ]
            );

            $newUser = User::query()->create([
                'role_id' => $studentRole->id,
                'name' => $googleUser->getName() ?: explode('@', $email)[0],
                'email' => $email,
                'google_id' => $googleUser->getId(),
                'avatar_path' => $googleUser->getAvatar(),
                'email_verified_at' => now(),
                'password' => null,
                'is_active' => true,
                'last_login_at' => now(),
            ]);

            $newUser->profile()->create([]);

            return $newUser;
        });

        if (! $user->is_active) {
            return redirect()
                ->route('login')
                ->with('error', 'Akun Anda sedang dinonaktifkan oleh Administrator.');
        }

        $user->loadMissing('role');

        Auth::login($user, true);
        $request->session()->regenerate();

        $this->activityLogger->log(
            action: 'auth.google_login',
            description: "Pengguna {$user->name} masuk menggunakan Google OAuth.",
            user: $user,
            subject: $user,
            request: $request,
        );

        return redirect()
            ->intended(route($user->dashboardRoute()))
            ->with('success', "Berhasil masuk dengan akun Google sebagai {$user->name}.");
    }

    private function isConfigured(): bool
    {
        return filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'));
    }
}
