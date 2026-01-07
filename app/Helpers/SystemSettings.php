<?php

namespace App\Helpers;

use Illuminate\Support\Facades\DB;

class SystemSettings
{
    public static function requireMfa(): bool
    {
        return (bool) DB::table('system_settings')->value('require_mfa');
    }
}
