<?php

namespace App\Jobs;

use App\Models\AiAnalysis;
use App\Models\Client;
use App\Models\QuestionnaireResponse;
use App\Services\Analysis\OpenAiAnalysisService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Throwable;

class RunAiAnalysis implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 2;
    public int $timeout = 180;

    public function __construct(public AiAnalysis $analysis) {}

    public function handle(OpenAiAnalysisService $svc): void
{
    $this->analysis->update(['status' => 'running']);

    try {
        $client = \App\Models\Client::find($this->analysis->client_id);
        $qr     = \App\Models\QuestionnaireResponse::findOrFail($this->analysis->questionnaire_response_id);

        // Si no hay client, intenta resolver por user_id
        if (!$client && $qr?->user_id) {
            $clientId = DB::table('clients')->where('user_id', $qr->user_id)->value('id');
            if ($clientId) {
                $client = \App\Models\Client::find($clientId);
                $this->analysis->update(['client_id' => $clientId]);
            }
        }

        $out = $svc->analyze($client ?? new \App\Models\Client(['name' => '—']), $qr);

        $this->analysis->update([
            'status'          => 'succeeded',
            'score'           => $out['score']           ?? null,
            'model'          => $out['model']          ?? null,
            'risk_level'      => $out['risk_level']      ?? null,
            'summary'         => $out['summary']         ?? null,
            'recommendations' => $out['recommendations'] ?? null,
            'next_steps'      => $out['next_steps']      ?? null,
            'report_markdown' => $out['report_markdown'] ?? null,
            'raw_response'    => $out['_raw']            ?? null,
            'prompt_sent'     => $out['prompt_sent']     ?? null,
        ]);
    } catch (\Throwable $e) {
        Log::error('RunAiAnalysis failed', [
            'analysis_id' => $this->analysis->id,
            'qr_id'       => $this->analysis->questionnaire_response_id,
            'client_id'   => $this->analysis->client_id,
            'msg'         => $e->getMessage(),
        ]);
        $this->analysis->update([
            'status'        => 'failed',
            'error_message' => $e->getMessage(),
        ]);
        throw $e; // para que figure como failed en la cola
    }
}


    public function failed(Throwable $e): void
    {
        $this->analysis->update([
            'status'        => 'failed',
            'error_message' => $e->getMessage(),
        ]);
    }
}
