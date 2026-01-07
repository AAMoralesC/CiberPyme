<?php
namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\SystemSetting;

class SettingsController extends Controller
{
    public function updateMfa(Request $request)
    {
        $validated = $request->validate([
            'require_mfa' => 'required|boolean',
        ]);

        $settings = SystemSetting::first();
        if (!$settings) {
            $settings = SystemSetting::create(['require_mfa' => true]);
        }

        $settings->require_mfa = $validated['require_mfa'];
        $settings->save();

        return response()->json(['success' => true, 'require_mfa' => $settings->require_mfa]);
    }
}

?>