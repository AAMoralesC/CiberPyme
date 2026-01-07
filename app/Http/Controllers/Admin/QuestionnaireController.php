<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Questionnaire;
use Inertia\Inertia;

class QuestionnaireController extends Controller
{
    public function index()
    {
        $items = Questionnaire::query()
            ->select('id','title','is_published','created_at')
            ->latest('id')
            ->paginate(10)
            ->through(fn($q) => [
                'id'        => $q->id,
                'title'     => $q->title,
                'published' => (bool) $q->is_published,
                'created'   => $q->created_at?->format('Y-m-d H:i'),
            ]);

        return Inertia::render('Admin/Q/Index', [
            'questionnaires' => $items,
        ]);
    }

    public function edit(\App\Models\Questionnaire $q)
    {
        // cargamos árbol completo (secciones + preguntas + opciones)
        $q->load(['sections.questions.options']);

        return \Inertia\Inertia::render('Admin/Q/Edit', [
            'q' => $q,
            'scaleTemplates' => \App\Models\ScaleTemplate::all(['id','name','items']),
        ]);
    }

    public function publish(\App\Models\Questionnaire $q)
    {
        // (opcional) valida que haya contenido antes de publicar
        $q->load('sections.questions');
        if ($q->sections->flatMap->questions->isEmpty()) {
             return back()->with('error', 'No puedes publicar un cuestionario vacío.');
     }

        $q->update(['is_published' => true]);

        return back()->with('success', 'Cuestionario publicado.');
    }

    public function unpublish(\App\Models\Questionnaire $q)
    {
        $q->update(['is_published' => false]);

        return back()->with('success', 'Cuestionario despublicado.');
    }

}
