<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\ContactRequest;

class ContactController extends Controller
{
    public function store(Request $request)
    {
        $data = $request->validate([
            'empresa' => 'required|string|max:255',
            'cliente' => 'required|string|max:255',
            'email' => 'required|email',
            'telefono' => 'required|string|max:20',
            'mensaje' => 'nullable|string',
        ]);

        ContactRequest::create($data);

        return redirect()->back()->with('success', 'Gracias, nos contactaremos contigo en breve.');

    }
}
