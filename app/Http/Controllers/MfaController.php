<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use PragmaRX\Google2FA\Google2FA;

class MfaController extends Controller
{
    public function enroll(Request $request)
    {
        $user = $request->user();
        $g2fa = new Google2FA();

        $secret = $user->mfa_secret ?: $g2fa->generateSecretKey(32);
        if (!$user->mfa_secret) {
            $user->forceFill(['mfa_secret' => $secret])->save();
        }

        $otpauth = $g2fa->getQRCodeUrl(config('app.name', 'App'), $user->email, $secret);

        return Inertia::render('Auth/Mfa/Enroll', [
            'otpauth' => $otpauth,
            'secret'  => substr($secret, 0, 4) . str_repeat('*', max(0, strlen($secret)-4)),
            'message' => session('info'),
        ]);
    }

    public function showChallenge()
    {
        return Inertia::render('Auth/Mfa/Challenge');
    }

    public function enable(Request $request)
    {
        $request->validate(['code' => ['required','digits:6']]);

        $user = $request->user();
        $g2fa = new Google2FA();

        $valid = $g2fa->verifyKey($user->mfa_secret, $request->input('code'), 4);
        if (!$valid) {
            return back()->withErrors(['code' => 'Código TOTP inválido.']);
        }

        $user->forceFill(['mfa_enabled' => true, 'mfa_enabled_at' => now()])->save();
        session(['mfa_verified' => true]);

        return redirect()->intended(route('dashboard'))->with('success','MFA activada.');
    }

    public function verify(Request $request)
    {
        $request->validate(['code' => ['required','digits:6']]);

        $user = $request->user();
        if (!$user->mfa_enabled || !$user->mfa_secret) {
            return redirect()->route('mfa.enroll');
        }

        $g2fa = new Google2FA();
        $valid = $g2fa->verifyKey($user->mfa_secret, $request->input('code'), 4);

        if (!$valid) {
            return back()->withErrors(['code' => 'Código inválido o expirado.']);
        }

        session(['mfa_verified' => true]);
        return redirect()->intended(route('dashboard'))->with('success','Autenticación verificada.');
    }
}
