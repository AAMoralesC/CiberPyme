<?php

namespace App\Exceptions;

use Illuminate\Foundation\Exceptions\Handler as ExceptionHandler;
use Illuminate\Session\TokenMismatchException;
use Illuminate\Auth\AuthenticationException;
use Throwable;

class Handler extends ExceptionHandler
{
    public function register(): void
    {
        // 419 CSRF / sesión expirada
        $this->renderable(function (TokenMismatchException $e, $request) {
            // Si es petición AJAX/JSON (Inertia/axios)
            if ($request->expectsJson()) {
                // opcional: devolver JSON y que el front redirija
                return response()->json(['message' => 'Sesión expirada'], 419);
            }
            // Peticiones normales -> login con flash
            return redirect()
                ->route('login')
                ->with('error', 'Tu sesión expiró. Por favor, inicia sesión nuevamente.');
        });
    }

    // (opcional) Asegura que 401 también vaya al login
    protected function unauthenticated($request, AuthenticationException $exception)
    {
        return $request->expectsJson()
            ? response()->json(['message' => 'Unauthenticated'], 401)
            : redirect()->guest(route('login'));
    }
}
