<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Questionnaire;
use Inertia\Inertia;

class QuestionnairePreviewController extends Controller
{
    // Renderiza el cuestionario en modo "preview" (sin guardar)
    public function adminPreview(Questionnaire $q)
    {
        $q->load([
            'sections.questions.answerOptions'
        ]);

        return Inertia::render('Clients/Quiz/Run', [
            'preview' => true, // <-- bandera de preview
            'response' => [
                'id' => 0,
                'status' => 'in_progress',
                'current_index' => 0,
            ],
            'questionnaire' => [
                'id' => $q->id,
                'title' => $q->title,
                'sections' => $q->sections->sortBy('order')->map(function ($s) {
                    return [
                        'id' => $s->id,
                        'title' => $s->title,
                        'description' => $s->description,
                        'questions' => $s->questions->sortBy('order')->map(function ($qq) {
                            return [
                                'id' => $qq->id,
                                'text' => $qq->text,
                                'help' => $qq->help,
                                'type' => $qq->type, // 'likert' | 'single' | 'bool' | 'text'...
                                'options' => $qq->answerOptions->sortBy('order')->map(fn($op) => [
                                    'id' => $op->id,
                                    'label' => $op->label,
                                    'value' => (string) $op->value,
                                ])->values(),
                            ];
                        })->values(),
                    ];
                })->values(),
            ],
            'answers' => [], // en preview no hay respuestas previas
        ]);
    }
}
