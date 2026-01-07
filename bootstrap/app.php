<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Illuminate\Foundation\Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        commands: __DIR__.'/../routes/console.php',
        // api: ...
    )
    ->withMiddleware(function (Middleware $middleware) {
        // ... (lo que ya tengas)

        // 👉 asegúrate de que este middleware esté en el grupo 'web'
        $middleware->appendToGroup('web', [
            \App\Http\Middleware\HandleInertiaRequests::class,
        ]);
    })
    ->withExceptions(function ($exceptions) {
        // ...
    })->create();
