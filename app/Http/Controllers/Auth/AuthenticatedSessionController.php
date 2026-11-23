<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class AuthenticatedSessionController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function create(Request $request): Response
    {
        return Inertia::render('Auth/Login', [
            'status' => $request->session()->get('status'),
        ]);
    }

    public function store(LoginRequest $request): RedirectResponse
    {
        $user = $request->authenticate();
        $user->loadMissing('role');

        $request->session()->regenerate();

        $user->forceFill(['last_login_at' => now()])->save();

        $this->activityLogger->log(
            action: 'auth.login',
            description: "Pengguna {$user->name} ({$user->role?->label}) masuk ke platform.",
            user: $user,
            subject: $user,
            request: $request,
        );

        return redirect()
            ->intended(route($user->dashboardRoute()))
            ->with('success', "Selamat datang kembali, {$user->name}.");
    }

    public function destroy(Request $request): RedirectResponse
    {
        $user = $request->user();

        if ($user) {
            $this->activityLogger->log(
                action: 'auth.logout',
                description: "Pengguna {$user->name} keluar dari platform.",
                user: $user,
                subject: $user,
                request: $request,
            );
        }

        Auth::guard('web')->logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()
            ->route('login')
            ->with('info', 'Anda telah keluar dari sesi dengan aman.');
    }
}
