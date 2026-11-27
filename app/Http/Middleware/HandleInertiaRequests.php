<?php

namespace App\Http\Middleware;

use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();
        if ($user) {
            $user->loadMissing('role');
        }

        return [
            ...parent::share($request),
            'app' => [
                'name' => config('app.name', 'AbdiPraja'),
                'timezone' => config('app.timezone', 'Asia/Jakarta'),
                'locale' => config('app.locale', 'id'),
            ],
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role?->name?->value,
                    'role_label' => $user->role?->label,
                    'avatar_url' => $user->avatar_url,
                    'is_active' => $user->is_active,
                    'dashboard_url' => route($user->dashboardRoute()),
                ] : null,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'warning' => fn () => $request->session()->get('warning'),
                'info' => fn () => $request->session()->get('info'),
            ],
            'features' => [
                'googleOAuth' => Setting::getBool('google_oauth_enabled', true)
                    && filled(config('services.google.client_id'))
                    && filled(config('services.google.client_secret')),
                'studentRegistration' => Setting::getBool('allow_student_registration', true),
            ],
        ];
    }
}
