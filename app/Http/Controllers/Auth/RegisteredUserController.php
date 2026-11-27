<?php

namespace App\Http\Controllers\Auth;

use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\RegisterRequest;
use App\Models\Role;
use App\Models\Setting;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class RegisteredUserController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function create(): Response|RedirectResponse
    {
        if (! Setting::getBool('allow_student_registration', true)) {
            return redirect()
                ->route('login')
                ->with('warning', 'Pendaftaran akun peserta mandiri saat ini sedang ditutup oleh Administrator.');
        }

        return Inertia::render('Auth/Register');
    }

    public function store(RegisterRequest $request): RedirectResponse
    {
        if (! Setting::getBool('allow_student_registration', true)) {
            return redirect()
                ->route('login')
                ->with('error', 'Pendaftaran akun peserta mandiri sedang dinonaktifkan oleh Administrator.');
        }

        $validated = $request->validated();

        $user = DB::transaction(function () use ($validated): User {
            $studentRole = Role::query()->firstOrCreate(
                ['name' => UserRole::Siswa->value],
                [
                    'label' => UserRole::Siswa->label(),
                    'description' => 'Peserta pembelajaran LMS dan simulasi ujian CAT CPNS.',
                ]
            );

            $user = User::query()->create([
                'role_id' => $studentRole->id,
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'is_active' => true,
                'last_login_at' => now(),
            ]);

            $user->profile()->create([
                'phone' => $validated['phone'] ?? null,
                'target_instansi' => $validated['target_instansi'] ?? null,
            ]);

            return $user;
        });

        event(new Registered($user));

        Auth::login($user);
        $request->session()->regenerate();

        $this->activityLogger->log(
            action: 'auth.register',
            description: "Peserta baru {$user->name} mendaftar akun Siswa.",
            user: $user,
            subject: $user,
            request: $request,
        );

        return redirect()
            ->route('student.dashboard')
            ->with('success', 'Pendaftaran berhasil! Selamat memulai persiapan CPNS bersama AbdiPraja.');
    }
}
