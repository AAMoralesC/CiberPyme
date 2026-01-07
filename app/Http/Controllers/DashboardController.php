<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\QuestionnaireResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Inertia\Inertia;
use App\Models\SystemSetting;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        // Normaliza rol a string (enum o string)
        $roleRaw = $user->role;
        $roleStr = is_object($roleRaw)
            ? (property_exists($roleRaw, 'value') ? $roleRaw->value : $roleRaw->name)
            : (string) $roleRaw;

        $isAdmin = in_array(strtolower($roleStr), ['administrador', 'admin'], true);

        $quiz = null;
        $stats = [
            'status'          => null,
            'status_label'    => null,
            'total_questions' => 0,
            'answered_count'  => 0,
            'progress'        => 0,
        ];
        $sectionTitles = [];

        $settings = SystemSetting::first(); // la tabla system_settings



        /**
         * 1) Panel CLIENTE: muestra su propia última respuesta y progreso
         */
        if (!$isAdmin) {
            $response = QuestionnaireResponse::with([
                'questionnaire.sections.questions',
                'answers:id,questionnaire_response_id,question_id',
            ])
                ->where('user_id', $user->id)
                ->orderByDesc('id')
                ->first();

            if ($response) {
                // total de preguntas del cuestionario asignado
                $totalQuestions = 0;
                if ($response->questionnaire && $response->questionnaire->sections) {
                    $totalQuestions = $response->questionnaire->sections->sum(
                        fn ($s) => $s->questions?->count() ?? 0
                    );
                }

                // respondidas
                $answeredCount = $response->answers?->pluck('question_id')->unique()->count() ?? 0;

                // progreso
                $progress = $totalQuestions > 0
                    ? (int) round(($answeredCount / $totalQuestions) * 100)
                    : 0;

                // etiqueta de estado
                $status = $response->status; // 'in_progress' | 'completed'
                $statusLabel = match ($status) {
                    'completed'   => 'Completado',
                    'in_progress' => $answeredCount > 0 ? 'En progreso' : 'Pendiente',
                    default       => 'Pendiente',
                };

                $quiz = [
                    'response_id' => $response->id,
                    'status'      => $status,
                    'current_idx' => (int)($response->current_index ?? 0),
                    'title'       => optional($response->questionnaire)->title ?? 'Cuestionario',
                    'run_url'     => "/cliente/quiz/{$response->id}",
                    'results_url' => "/cliente/quiz/{$response->id}/results",
                ];

                $stats = [
                    'status'          => $status,
                    'status_label'    => $statusLabel,
                    'total_questions' => $totalQuestions,
                    'answered_count'  => $answeredCount,
                    'progress'        => $progress,
                ];

                if ($response->questionnaire && $response->questionnaire->sections) {
                    $sectionTitles = $response->questionnaire->sections
                        ->sortBy('order')
                        ->pluck('title')
                        ->values()
                        ->all();
                }
            }
        }

        /**
         * 2) Panel ADMIN: métricas de TODOS los clientes
         *    - Tomar la ÚLTIMA respuesta por usuario (cliente)
         *    - Completados: clientes cuya última respuesta = 'completed'
         *    - Pendientes: totalClientes - completados
         */
        $totalClientes = Client::count();

        // IDs de la última respuesta por user_id (1 por cliente)
        $latestIds = QuestionnaireResponse::selectRaw('MAX(id) as id')
            ->groupBy('user_id')
            ->pluck('id');

        // Estados de esas últimas respuestas
        $lastRows = QuestionnaireResponse::whereIn('id', $latestIds)
            ->get(['user_id', 'status']);

        $completados = $lastRows->where('status', 'completed')->count();
        $pendientes  = max(0, $totalClientes - $completados); // incluye sin respuesta o en progreso

        /**
         * 3) ACTIVIDAD RECIENTE (admin: global | cliente: propia)
         */
        if ($isAdmin) {
            // a) Últimas respuestas modificadas (completed / in_progress)
            $respEvents = QuestionnaireResponse::with(['user.client'])
                ->whereIn('status', ['completed', 'in_progress'])
                ->latest('updated_at')
                ->take(30)
                ->get()
                ->map(function ($r) {
                    $client = optional($r->user)->client;
                    $name   = $client?->manager ?? optional($r->user)->name ?? 'Usuario';
                    $date   = Carbon::parse($r->updated_at);

                    return [
                        'id'       => "resp-{$r->id}",
                        'name'     => $name,
                        'type'     => 'response',
                        'status'   => $r->status, // completed | in_progress
                        'subtitle' => $r->status === 'completed'
                            ? 'Completó cuestionario'
                            : 'Actualizó su cuestionario',
                        'date_iso' => $date->toIso8601String(),
                        'date_str' => $date->format('Y-m-d'),
                    ];
                });

            // b) Nuevos clientes registrados
            $clientEvents = Client::latest('created_at')
                ->take(30)
                ->get()
                ->map(function ($c) {
                    $date = Carbon::parse($c->created_at);
                    return [
                        'id'       => "client-{$c->id}",
                        'name'     => $c->manager ?: $c->name,
                        'type'     => 'client',
                        'status'   => 'registered',
                        'subtitle' => 'Registrado',
                        'date_iso' => $date->toIso8601String(),
                        'date_str' => $date->format('Y-m-d'),
                    ];
                });

            $recentActivity = $respEvents
                ->merge($clientEvents)
                ->sortByDesc('date_iso')
                ->values()
                ->take(8);
        } else {
            // Actividad propia del cliente actual
            $client = Client::where('user_id', $user->id)->first();

            $respEvents = QuestionnaireResponse::where('user_id', $user->id)
                ->whereIn('status', ['completed', 'in_progress'])
                ->latest('updated_at')
                ->take(20)
                ->get()
                ->map(function ($r) {
                    $date = Carbon::parse($r->updated_at);
                    return [
                        'id'       => "resp-{$r->id}",
                        'name'     => 'Tu cuestionario',
                        'type'     => 'response',
                        'status'   => $r->status,
                        'subtitle' => $r->status === 'completed'
                            ? 'Completaste el cuestionario'
                            : 'Actualizaste tu cuestionario',
                        'date_iso' => $date->toIso8601String(),
                        'date_str' => $date->format('Y-m-d'),
                    ];
                });

            $clientEvents = collect();
            if ($client) {
                $date = Carbon::parse($client->created_at);
                $clientEvents = collect([[
                    'id'       => "client-{$client->id}",
                    'name'     => $client->manager ?: $client->name,
                    'type'     => 'client',
                    'status'   => 'registered',
                    'subtitle' => 'Registro creado',
                    'date_iso' => $date->toIso8601String(),
                    'date_str' => $date->format('Y-m-d'),
                ]]);
            }

            $recentActivity = $respEvents
                ->merge($clientEvents)
                ->sortByDesc('date_iso')
                ->values()
                ->take(8);
        }

        return Inertia::render('Dashboard', [
            'totalClientes'  => $totalClientes,
            'completados'    => $completados,
            'pendientes'     => $pendientes,

            // cliente
            'quiz'           => $quiz,
            'stats'          => $stats,
            'sectionTitles'  => $sectionTitles,

            // NUEVO: lista para pintar
            'recentActivity' => $recentActivity,
            'settings' => $settings,
        ]);

    }

    
}
