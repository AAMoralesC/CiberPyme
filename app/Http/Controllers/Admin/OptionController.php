<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AnswerOption;
use App\Models\Question;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OptionController extends Controller
{
    public function store(Request $request, Question $question)
    {
        $data = $request->validate([
            'label'    => ['required','string','max:160'],
            'value'    => ['nullable','integer'],
        ]);

        $next = (int) $question->options()->max('position') + 1;

        $question->options()->create($data + ['position' => $next]);

        return back()->with('success', 'Opción agregada');
    }

    public function update(Request $request, AnswerOption $option)
    {
        $data = $request->validate([
            'label' => ['required','string','max:160'],
            'value' => ['nullable','integer'],
        ]);

        $option->update($data);

        return back()->with('success', 'Opción actualizada');
    }

    public function destroy(AnswerOption $option)
    {
        $option->delete();
        return back()->with('success', 'Opción eliminada');
    }

    public function reorder(Request $request, Question $question)
    {
        $order = $request->validate([
            'order'   => ['required','array'],
            'order.*' => ['integer'],
        ])['order'];

        DB::transaction(function () use ($order, $question) {
            foreach ($order as $pos => $id) {
                AnswerOption::where('question_id', $question->id)
                    ->where('id', $id)
                    ->update(['position' => $pos]);
            }
        });

        return back()->with('success', 'Opciones reordenadas');
    }
}
