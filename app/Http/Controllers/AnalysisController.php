<?php

namespace App\Http\Controllers;

use App\Jobs\RunAiAnalysis;
use App\Models\AiAnalysis;
use App\Models\QuestionnaireResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use App\Models\Client;

class AnalysisController extends Controller
{
    public function analyze(Request $request, QuestionnaireResponse $qr)
    {
        // $this->authorize('view', $qr); // habilitar luego si tienes Policy

        try {
            // 1) Resolver client_id desde el user_id del response (según tu esquema)
            $clientId = DB::table('clients')->where('user_id', $qr->user_id)->value('id'); // puede ser null

            // 2) Crear o recuperar el análisis (idempotente por unique en questionnaire_response_id)
            $analysis = AiAnalysis::firstOrCreate(
                ['questionnaire_response_id' => $qr->id],
                array_filter([
                    'client_id' => $clientId,  // se omite si es null
                    'status'    => 'queued',
                ], fn($v) => !is_null($v))
            );

            // 3) Si recién creado o estaba failed -> encolar
            if ($analysis->wasRecentlyCreated || $analysis->status === 'failed') {
                dispatch(new RunAiAnalysis($analysis));
            }

            return response()->json([
                'status'      => $analysis->status,
                'analysis_id' => $analysis->id,
            ], 202);
        }
        catch (\Throwable $e) {
            Log::error('Analyze endpoint failed', [
                'qr_id'      => $qr->id,
                'user_id'    => $qr->user_id,
                'client_id'  => $clientId ?? null,
                'exception'  => $e->getMessage(),
                'trace'      => $e->getTraceAsString(),
            ]);
            return response()->json([
                'message' => 'Error al iniciar el análisis',
            ], 500);
        }
    }

    public function status(QuestionnaireResponse $qr)
    {
        $analysis = AiAnalysis::where('questionnaire_response_id', $qr->id)->first();

        return response()->json([
            'exists' => (bool) $analysis,
            'status' => $analysis->status ?? null,
        ]);
    }

    public function show(QuestionnaireResponse $qr)
    {
        $analysis = AiAnalysis::where('questionnaire_response_id', $qr->id)->firstOrFail();

         $client = Client::where('user_id', $qr->user_id)->first();

        return Inertia::render('Admin/Results/AnalysisShow', [
            'analysis' => [
                'id'              => $analysis->id,
                'status'          => $analysis->status,
                'score'           => $analysis->score,
                'risk_level'      => $analysis->risk_level,
                'summary'         => $analysis->summary,
                'recommendations' => $analysis->recommendations,
                'next_steps'      => $analysis->next_steps,
                'report_markdown' => $analysis->report_markdown,
                'updated_at'      => $analysis->updated_at?->format('Y-m-d H:i:s'),
            ],
            'company' => $client ? [
                'name'     => $client->name,
                'address'  => $client->address,
                'phone'    => $client->phone,
                'manager'  => $client->manager,
                'email'    => $client->email,
                'logo_url' => $client->logo_url, // viene del accessor
            ] : null,
        'site' => [
            'logo_url' => asset('images/logo.svg'), // tu logo del login
            ]
        ]);

        
    }
}
