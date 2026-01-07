<?php

// app/Models/AiAnalysis.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class AiAnalysis extends Model
{
    protected $table = 'ai_analyses'; // explícito, por claridad

    protected $fillable = [
        'client_id',
        'questionnaire_response_id',
        'model',
        'status',               // queued|running|succeeded|failed
        'score',
        'risk_level',
        'summary',
        'recommendations',
        'next_steps',
        'report_markdown',
        'raw_response',
        'error_message',
        'prompt_sent',
    ];

    protected $casts = [
        'recommendations' => 'array',
        'next_steps'      => 'array',
    ];

    public function client() {
        return $this->belongsTo(Client::class);
    }

public function questionnaireResponse() {
    return $this->belongsTo(\App\Models\QuestionnaireResponse::class, 'questionnaire_response_id');
}

    public function scopeSucceeded($q) {
        return $q->where('status', 'succeeded');
    }
}
