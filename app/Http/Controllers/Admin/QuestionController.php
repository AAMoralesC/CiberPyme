<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Question;
use App\Models\Questionnaire;
use App\Models\Section;
use App\Models\ScaleTemplate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class QuestionController extends Controller
{
    // Crear pregunta en una sección
    public function store(Request $request, Section $section)
    {
        $data = $request->validate([
            'text'  => ['required','string','max:500'],
            'type'  => ['required','in:likert,single_choice,multi_choice,text,textarea'],
            'meta'  => ['nullable','array'], // p.ej. ['required'=>true,'scale_template_id'=>1]
        ]);

        $next = (int) $section->questions()->max('position') + 1;

        $q = $section->questions()->create($data + ['position' => $next]);

        // Si es likert y viene plantilla, popular opciones
        if ($q->type === 'likert' && !empty($data['meta']['scale_template_id'])) {
            $tpl = ScaleTemplate::find($data['meta']['scale_template_id']);
            if ($tpl) {
                foreach (collect($tpl->items) as $i => $item) {
                    $q->options()->create([
                        'label' => $item['label'],
                        'value' => $item['value'] ?? null,
                        'position' => $i,
                    ]);
                }
            }
        }

        return back()->with('success', 'Pregunta creada');
    }

    // Actualizar (texto, tipo, meta)
    public function update(Request $request, Question $question)
    {
        $data = $request->validate([
            'text'  => ['sometimes','required','string','max:500'],
            'type'  => ['sometimes','required','in:likert,single_choice,multi_choice,text,textarea'],
            'meta'  => ['nullable','array'],
        ]);

        $question->update($data);

        // Si cambiamos a likert con plantilla, reemplazar opciones
        if (isset($data['type']) && $data['type'] === 'likert' && !empty($data['meta']['scale_template_id'])) {
            $tpl = ScaleTemplate::find($data['meta']['scale_template_id']);
            if ($tpl) {
                $question->options()->delete();
                foreach (collect($tpl->items) as $i => $item) {
                    $question->options()->create([
                        'label' => $item['label'],
                        'value' => $item['value'] ?? null,
                        'position' => $i,
                    ]);
                }
            }
        }

        return back()->with('success', 'Pregunta actualizada');
    }

    public function destroy(Question $question)
    {
        $question->delete();
        return back()->with('success', 'Pregunta eliminada');
    }

    // Reordenar dentro de la sección
    public function reorder(Request $request, Section $section)
    {
        $order = $request->validate([
            'order'   => ['required','array'],
            'order.*' => ['integer'],
        ])['order'];

        DB::transaction(function () use ($order, $section) {
            foreach ($order as $pos => $id) {
                Question::where('section_id', $section->id)
                    ->where('id', $id)
                    ->update(['position' => $pos]);
            }
        });

        return back()->with('success', 'Preguntas reordenadas');
    }
}
