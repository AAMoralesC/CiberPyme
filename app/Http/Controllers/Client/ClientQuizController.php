<?php

// app/Http/Controllers/Client/ClientQuizController.php
namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\QuestionnaireResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Gate;

class ClientQuizController extends Controller
{
    // Busca el QuestionnaireResponse in_progress del usuario y entra
    public function entry(Request $request)
    {
        $response = QuestionnaireResponse::with(['questionnaire'])
            ->where('user_id', $request->user()->id)
            ->latest('id')
            ->firstOrFail();

        return redirect()->route('cliente.quiz.show', $response);
    }

    // Renderiza la ejecución completa (todas las secciones) en un solo flujo
    public function show(QuestionnaireResponse $response)
    {
        $this->authorize('view', $response); // política: solo dueño

        $response->load([
            'questionnaire.sections.questions.options' // carga profunda
        ]);

        return Inertia::render('Clients/Quiz/Run', [
            'response' => [
                'id' => $response->id,
                'status' => $response->status,
                'current_index' => $response->current_index,
            ],
            'questionnaire' => [
                'id' => $response->questionnaire->id,
                'title' => $response->questionnaire->title,
                'sections' => $response->questionnaire->sections
                    ->sortBy('order')
                    ->map(function ($s) {
                        return [
                            'id' => $s->id,
                            'title' => $s->title,
                            'description' => $s->description,
                            'questions' => $s->questions->sortBy('order')->map(function ($q) {
                                return [
                                    'id' => $q->id,
                                    'text' => $q->text,
                                    'help' => $q->help,
                                    'type' => $q->type, // 'likert', 'bool', 'text', etc.
                                    'options' => $q->options->sortBy('order')->map(fn($o) => [
                                        'id' => $o->id,
                                        'label' => $o->label,
                                        'value' => $o->value, // 1..5 si es likert
                                    ])->values(),
                                ];
                            })->values(),
                        ];
                    })->values(),
            ],
            // respuestas previas para re-hidratar el formulario
            'answers' => $response->answers()
                ->get(['question_id','value','option_id','free_text'])
                ->mapWithKeys(fn($a) => [
                    $a->question_id => [
                        'value' => $a->value,
                        'option_id' => $a->option_id,
                        'free_text' => $a->free_text,
                    ]
                ]),
        ]);
    }

    // Guarda progreso parcial
    public function save(Request $request, QuestionnaireResponse $response)
    {
        $this->authorize('update', $response);

        $data = $request->validate([
            'current_index' => ['nullable','integer','min:0'],
            'answers' => ['required','array'],
            'answers.*.question_id' => ['required','integer'],
            'answers.*.value' => ['nullable'],      // numérico/boolean/string según tipo
            'answers.*.option_id' => ['nullable','integer'],
            'answers.*.free_text' => ['nullable','string','max:5000'],
        ]);

        foreach ($data['answers'] as $a) {
            $response->answers()->updateOrCreate(
                ['question_id' => $a['question_id']],
                [
                    'value' => $a['value'] ?? null,
                    'option_id' => $a['option_id'] ?? null,
                    'free_text' => $a['free_text'] ?? null,
                ]
            );
        }

        if (isset($data['current_index'])) {
            $response->current_index = $data['current_index'];
            $response->save();
        }

        return back()->with('success', 'Progreso guardado');
    }

    // Finaliza
    public function submit(Request $request, QuestionnaireResponse $response)
    {
        $this->authorize('update', $response);

        // Validaciones extras opcionales: todas respondidas, etc.
        $response->status = 'completed';
        $response->save();

        return redirect()->route('dashboard') // o a una página de gracias
            ->with('success', '¡Cuestionario enviado con éxito!');
    }

    public function results(QuestionnaireResponse $response)
    {
      // solo el dueño puede ver
      Gate::authorize('view', $response);

      // (opcional) mostrar resultados solo si está completado
      // if ($response->status !== 'completed') {
      //     return redirect("/cliente/quiz/{$response->id}");
      // }

      $response->load([
        'questionnaire.sections.questions.answerOptions',
        'answers',
      ]);

      $answerMap = $response->answers->keyBy('question_id');

      $sections = $response->questionnaire->sections
        ->sortBy('order')->values()->map(function ($s) use ($answerMap) {
          return [
            'id'    => $s->id,
            'title' => $s->title,
            'questions' => $s->questions->sortBy('order')->values()->map(function ($q) use ($answerMap) {
              $a = $answerMap->get($q->id);
              $selected = null;

              if ($a) {
                if (in_array($q->type, ['likert','single','single_choice'])) {
                  $opt = $q->answerOptions->firstWhere('id', $a->option_id);
                  $selected = $opt ? [
                    'id'    => $opt->id,
                    'label' => $opt->label,
                    'value' => (string) $opt->value,
                  ] : null;
                } elseif ($q->type === 'bool') {
                  $selected = [
                    'label' => $a->value === '1' ? 'Sí' : 'No',
                    'value' => $a->value,
                  ];
                } elseif ($q->type === 'text') {
                  $selected = [
                    'label' => $a->free_text,
                    'value' => null,
                  ];
                } else {
                  $selected = [
                    'label' => (string)($a->value ?? ''),
                    'value' => $a->value,
                  ];
                }
              }

              return [
                'id'       => $q->id,
                'text'     => $q->text,
                'type'     => $q->type,
                'selected' => $selected,
              ];
            }),
          ];
        });

      return Inertia::render('Clients/Quiz/Results', [
        'response' => [
          'id' => $response->id,
          'status' => $response->status,
          'completed_at' => optional($response->updated_at)->toDateTimeString(),
        ],
        'questionnaire' => [
          'id' => $response->questionnaire->id,
          'title' => $response->questionnaire->title,
        ],
        'sections' => $sections,
      ]);
    }
}
