<?php

namespace App\Http\Controllers\Student;

use App\Http\Controllers\Controller;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function __construct(
        private readonly ActivityLogger $activityLogger,
    ) {}

    public function edit(Request $request): Response
    {
        $user = $request->user()->load('profile');

        return Inertia::render('Student/Profile/Index', [
            'profile' => [
                'name' => $user->name,
                'email' => $user->email,
                'avatar_url' => $user->avatar_url,
                'has_password' => filled($user->password),
                'phone' => $user->profile?->phone ?? '',
                'nik_or_nip' => $user->profile?->nik_or_nip ?? '',
                'gender' => $user->profile?->gender ?? '',
                'birth_date' => $user->profile?->birth_date?->format('Y-m-d') ?? '',
                'address' => $user->profile?->address ?? '',
                'target_instansi' => $user->profile?->target_instansi ?? '',
                'bio' => $user->profile?->bio ?? '',
            ],
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'phone' => ['nullable', 'string', 'max:30'],
            'nik_or_nip' => ['nullable', 'string', 'max:32'],
            'gender' => ['nullable', Rule::in(['L', 'P'])],
            'birth_date' => ['nullable', 'date', 'before:today'],
            'address' => ['nullable', 'string', 'max:500'],
            'target_instansi' => ['nullable', 'string', 'max:150'],
            'bio' => ['nullable', 'string', 'max:500'],
            'avatar' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ], [
            'avatar.image' => 'Foto profil harus berupa file gambar (JPG, PNG, atau WebP).',
            'avatar.max' => 'Ukuran maksimal foto profil adalah 2 MB.',
        ]);

        $userPayload = ['name' => $validated['name']];

        if ($request->hasFile('avatar')) {
            if ($user->avatar_path && ! str_starts_with($user->avatar_path, 'http') && Storage::disk('public')->exists($user->avatar_path)) {
                Storage::disk('public')->delete($user->avatar_path);
            }
            $userPayload['avatar_path'] = $request->file('avatar')->store('avatars', 'public');
        }

        $user->update($userPayload);

        $user->profile()->updateOrCreate(
            ['user_id' => $user->id],
            [
                'phone' => $validated['phone'] ?? null,
                'nik_or_nip' => $validated['nik_or_nip'] ?? null,
                'gender' => ! empty($validated['gender']) ? $validated['gender'] : null,
                'birth_date' => ! empty($validated['birth_date']) ? $validated['birth_date'] : null,
                'address' => $validated['address'] ?? null,
                'target_instansi' => $validated['target_instansi'] ?? null,
                'bio' => $validated['bio'] ?? null,
            ]
        );

        $this->activityLogger->log(
            action: 'student.profile.updated',
            description: "Siswa {$user->name} memperbarui profil pribadinya.",
            subject: $user,
            request: $request,
        );

        return back()->with('success', 'Profil pribadi Anda berhasil diperbarui.');
    }

    public function updatePassword(Request $request): RedirectResponse
    {
        $user = $request->user();

        $rules = [
            'password' => ['required', 'confirmed', Password::min(8)->letters()->numbers()],
        ];

        if (filled($user->password)) {
            $rules['current_password'] = ['required', 'string'];
        }

        $validated = $request->validate($rules, [
            'current_password.required' => 'Kata sandi saat ini wajib diisi.',
            'password.confirmed' => 'Konfirmasi kata sandi baru tidak cocok.',
        ]);

        if (filled($user->password) && ! Hash::check($validated['current_password'], $user->password)) {
            throw ValidationException::withMessages([
                'current_password' => 'Kata sandi saat ini tidak sesuai.',
            ]);
        }

        $user->update(['password' => $validated['password']]);

        $this->activityLogger->log(
            action: 'student.password.updated',
            description: "Siswa {$user->name} mengubah kata sandi akunnya.",
            subject: $user,
            request: $request,
        );

        return back()->with('success', 'Kata sandi Anda berhasil diperbarui.');
    }
}
