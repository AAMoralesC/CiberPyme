<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\Role;
use PragmaRX\Google2FA\Google2FA;
use App\Models\Client;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password as PassRule;
use Illuminate\Support\Facades\DB;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email'    => ['required','email'],
            'password' => ['required','string','min:6'],
            'remember' => ['nullable','boolean'],
        ]);

        $remember = (bool) ($credentials['remember'] ?? false);
        unset($credentials['remember']);

        if (Auth::attempt($credentials, $remember)) {
            // Nueva sesión y limpiar cualquier verificación anterior
            $request->session()->regenerate();
            session()->forget('mfa_verified');

            // 👉 NO decidas enrol/challenge aquí.
            // Deja que el middleware `mfa.verified` redirija a:
            // - /mfa/enroll si es cliente sin MFA
            // - /mfa/challenge si tiene MFA pero no está verificada la sesión
            // - dashboard si corresponde
            return redirect()->intended(route('dashboard'));
        }

        return back()
            ->withErrors(['email' => 'Credenciales inválidas'])
            ->onlyInput('email');
    }

    public function logout(Request $request)
    {
        // Limpia bandera MFA
        session()->forget('mfa_verified');

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();
        return redirect()->route('login');
    }

    public function toggleMfa(Client $client)
    {
        $user = $client->user; // relación clients.user_id
        if (!$user) abort(404);

        if ($user->mfa_enabled) {
            // Desactivar
            $user->update([
                'mfa_enabled' => false,
                'mfa_secret'  => null,
                'mfa_recovery_codes' => null,
                'mfa_enabled_at' => null,
            ]);
        } else {
            // Activar (genera secreto; el usuario deberá completar enrolamiento)
            $google2fa = new Google2FA();
            $secret = $google2fa->generateSecretKey(32);
            $user->update([
                'mfa_secret'  => $secret,
                'mfa_enabled' => true,
                'mfa_enabled_at' => now(),
            ]);
        }

        return back()->with('success','Estado 2FA actualizado.');
    }

    public function updatePassword(Request $request)
    {
        $request->validate([
            'password' => [
                'required', 'string', 'confirmed',
                PassRule::min(8)->mixedCase()->numbers()->symbols(),
            ],
        ], [
            'password.confirmed' => 'Las contraseñas no coinciden.',
        ]);

        $user = $request->user();
        $user->forceFill([
            'password' => Hash::make($request->input('password')),
        ])->save();

        // Cierra todas las sesiones del usuario (driver database)
        try {
            DB::table('sessions')->where('user_id', Auth::id())->delete();
        } catch (\Throwable $e) {
            // si tu tabla de sesiones no tiene user_id, igual forzamos logout de la actual
        }

        // Forzar re-login
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('login')
            ->with('success', 'Contraseña actualizada. Inicia sesión nuevamente.');
    }
}
