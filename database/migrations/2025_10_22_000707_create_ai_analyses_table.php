<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('ai_analyses', function (Blueprint $t) {
            $t->id();
            $t->foreignId('client_id')->constrained()->cascadeOnDelete();
            $t->foreignId('questionnaire_response_id')->constrained()->cascadeOnDelete();
            $t->string('model')->default('gpt-4o-mini');
            $t->enum('status', ['queued','running','succeeded','failed'])->index()->default('queued');
            $t->unsignedTinyInteger('score')->nullable(); // 0-100
            $t->string('risk_level')->nullable();         // Bajo/Medio/Alto
            $t->string('summary', 1024)->nullable();      // resumen ejecutivo
            $t->json('recommendations')->nullable();      // array
            $t->json('next_steps')->nullable();           // array
            $t->longText('report_markdown')->nullable();  // informe completo
            $t->longText('raw_response')->nullable();     // auditoría (opcional)
            $t->text('error_message')->nullable();
            $t->timestamps();

            $t->unique(['questionnaire_response_id']);    // 1 análisis por respuesta
        });
    }

    public function down(): void {
        Schema::dropIfExists('ai_analyses');
    }
};
