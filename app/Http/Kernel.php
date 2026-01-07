<?php

namespace App\Http;

use Illuminate\Foundation\Http\Kernel as HttpKernel;
use Illuminate\Auth\Middleware\Authenticate;
use App\Http\Middleware\AdminOnly;
use Illuminate\Auth\Middleware\AuthenticateWithBasicAuth;
use Illuminate\Auth\Middleware\Authorize;
use Illuminate\Auth\Middleware\EnsureEmailIsVerified;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Routing\Middleware\ValidateSignature;
use Illuminate\Http\Middleware\SetCacheHeaders;
use Illuminate\Foundation\Http\Middleware\HandlePrecognitiveRequests;
use App\Http\Middleware\EnsureClientRole;
use App\Http\Middleware\EnsureMfaIsVerified;
use App\Http\Middleware\RedirectIfAuthenticated;


class Kernel extends HttpKernel
{
    // … tus $middleware y $middlewareGroups (déjalos como los tienes) …

    // 👇 Laravel 12 usa ESTE arreglo (no $routeMiddleware)
    protected array $middlewareAliases = [
        'auth'              => Authenticate::class,
        'auth'              => Authenticate::class,
        'auth.basic'        => AuthenticateWithBasicAuth::class,
        'auth.session'      => \Illuminate\Session\Middleware\AuthenticateSession::class,
        'guest'             => RedirectIfAuthenticated::class,
        'can'               => Authorize::class,
        'password.confirm'  => RequirePassword::class,
        'signed'            => ValidateSignature::class,
        'throttle'          => ThrottleRequests::class,
        'cache.headers'     => SetCacheHeaders::class,
        'precognitive'      => HandlePrecognitiveRequests::class,
        'admin'             => AdminOnly::class,
        'ensure.client'     => EnsureClientRole::class,
        'mfa.verified'      => \App\Http\Middleware\EnsureMfaIsVerified::class,
        'check.mfa.status'  => \App\Http\Middleware\CheckMfaStatus::class,
        

    ];
}
