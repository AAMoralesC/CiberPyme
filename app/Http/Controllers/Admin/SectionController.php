<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Questionnaire;
use App\Models\Section;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class SectionController extends Controller
{
    public function store(Request $request, Questionnaire $q)
    {
        $data = $request->validate([
            'title'       => ['required','string','max:160'],
            'description' => ['nullable','string'],
        ]);

        $next = (int) $q->sections()->max('position') + 1;

        $q->sections()->create($data + ['position' => $next]);

        return back()->with('success', 'Sección creada');
    }

    public function update(Request $request, Section $section)
    {
        $data = $request->validate([
            'title'       => ['required','string','max:160'],
            'description' => ['nullable','string'],
        ]);

        $section->update($data);

        return back()->with('success', 'Sección actualizada');
    }

    public function destroy(Section $section)
    {
        $section->delete();

        return back()->with('success', 'Sección eliminada');
    }

    public function reorder(Request $request, Questionnaire $q)
    {
        $order = $request->validate([
            'order'   => ['required','array'],
            'order.*' => ['integer'],
        ])['order'];

        DB::transaction(function () use ($order, $q) {
            foreach ($order as $pos => $id) {
                Section::where('questionnaire_id', $q->id)
                    ->where('id', $id)
                    ->update(['position' => $pos]);
            }
        });

        return back()->with('success', 'Secciones reordenadas');
    }
}
