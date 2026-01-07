<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Models\SystemSetting;
use App\Helpers\SystemSettings;

class EnsureMfaIsVerified
{
    public function handle(Request $request, Closure $next): Response
    {
            $user = $request->user();
            if (!$user) return $next($request);

            // Si el administrador desactivó MFA global → no pedir MFA en ninguna ruta
            if (!SystemSettings::requireMfa()) {
            session()->forget('mfa_verified');
            return $next($request);
        }

            $onMfaRoute = $request->routeIs('mfa.*');

            // 1) Usuario sin MFA habilitado → pedir enrolamiento
            if (!$user->mfa_enabled && !$onMfaRoute) {
                return redirect()->route('mfa.enroll')
                    ->with('info', 'Activa la autenticación en dos pasos para continuar.');
            }

            // 2) Usuario con MFA pero sesión NO verificada → pedir código
            if ($user->mfa_enabled && !session('mfa_verified') && !$onMfaRoute) {
                return redirect()->route('mfa.challenge.show');
            }

            return $next($request);
            }
}
