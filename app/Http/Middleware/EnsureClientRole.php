<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use App\Enums\Role;
use Illuminate\Support\Facades\Auth;

class EnsureClientRole
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();   
        if ($user->role !== Role::CLIENTE) {
            abort(403);
        }
        return $next($request);
    }
}
