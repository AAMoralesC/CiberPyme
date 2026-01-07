<?php
namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Models\SystemSetting;

class CheckMfaStatus
{
    public function handle(Request $request, Closure $next)
    {
        $settings = SystemSetting::first();
        $requireMfa = $settings?->require_mfa ?? true;

        // Si el MFA está deshabilitado globalmente, saltamos verificación
        if (!$requireMfa) {
            session(['mfa_bypass' => true]);
        }

        return $next($request);
    }
}


?>