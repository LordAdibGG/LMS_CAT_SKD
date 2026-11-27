<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Password;
use Inertia\Inertia;
use Inertia\Response;

class PasswordResetLinkController extends Controller
{
    public function create(Request $request): Response
    {
        return Inertia::render('Auth/ForgotPassword', [
            'status' => $request->session()->get('status'),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $request->validate([
            'email' => ['required', 'email', 'max:180'],
        ], [
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
        ]);

        // Kirim tautan jika email terdaftar, namun selalu kembalikan respons netral (anti-account-enumeration)
        Password::sendResetLink($request->only('email'));

        return back()->with(
            'status',
            'Jika alamat email tersebut terdaftar pada sistem kami, tautan atur ulang kata sandi telah dikirim.',
        );
    }
}
