<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Setting;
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
        if (! $this->isEnabledAndConfigured()) {
            return redirect()
                ->route('login')
                ->with('warning', 'Google OAuth belum diaktifkan atau belum dikonfigurasi pada server. Silakan masuk menggunakan email dan kata sandi.');
        }

        return Socialite::driver('google')->redirect();
    }

    public function callback(Request $request): RedirectResponse
    {
        if (! $this->isEnabledAndConfigured()) {
            return redirect()
                ->route('login')
                ->with('warning', 'Google OAuth belum diaktifkan atau belum dikonfigurasi pada server.');
        }

        try {
            $googleUser = Socialite::driver('google')->user();
        } catch (Throwable) {
            return redirect()
                ->route('login')
                ->with('error', 'Autentikasi akun Google gagal atau dibatalkan. Silakan coba lagi.');
        }

        $email = strtolower(trim((string) $googleUser->getEmail()));
        if ($email === '') {
            return redirect()
                ->route('login')
                ->with('error', 'Akun Google Anda tidak menyediakan alamat email yang dapat diverifikasi.');
        }

        // Pastikan klaim email_verified dari Google tidak bernilai false
        $rawUser = property_exists($googleUser, 'user') && is_array($googleUser->user) ? $googleUser->user : [];
        if (
            (array_key_exists('email_verified', $rawUser) && $rawUser['email_verified'] === false)
            || (array_key_exists('verified_email', $rawUser) && $rawUser['verified_email'] === false)
        ) {
            return redirect()
                ->route('login')
                ->with('error', 'Alamat email pada akun Google Anda belum terverifikasi.');
        }

        $googleId = (string) $googleUser->getId();

        // Cek termasuk akun soft-deleted agar tidak memicu 500 UniqueConstraintViolation
        $existingWithTrashed = User::withTrashed()
            ->where(function ($q) use ($googleId, $email): void {
                $q->where('google_id', $googleId)
                    ->orWhere('email', $email);
            })
            ->first();

        if ($existingWithTrashed && $existingWithTrashed->trashed()) {
            return redirect()
                ->route('login')
                ->with('error', 'Akun yang terhubung dengan alamat email ini telah dinonaktifkan/dihapus oleh Administrator.');
        }

        if (! $existingWithTrashed && ! Setting::getBool('allow_student_registration', true)) {
            return redirect()
                ->route('login')
                ->with('warning', 'Pendaftaran akun peserta baru saat ini sedang ditutup oleh Administrator.');
        }

        $user = DB::transaction(function () use ($existingWithTrashed, $googleUser, $googleId, $email): User {
            if ($existingWithTrashed) {
                $existingWithTrashed->forceFill([
                    'google_id' => $existingWithTrashed->google_id ?: $googleId,
                    'avatar_path' => $existingWithTrashed->avatar_path ?: $googleUser->getAvatar(),
                    'email_verified_at' => $existingWithTrashed->email_verified_at ?: now(),
                    'last_login_at' => now(),
                ])->save();

                return $existingWithTrashed;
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
                'google_id' => $googleId,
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

    private function isEnabledAndConfigured(): bool
    {
        return Setting::getBool('google_oauth_enabled', true)
            && filled(config('services.google.client_id'))
            && filled(config('services.google.client_secret'));
    }
}
