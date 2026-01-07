<?php


use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::create('questionnaire_responses', function (Blueprint $t) {
      $t->id();
      $t->foreignId('user_id')->constrained()->cascadeOnDelete();
      $t->foreignId('questionnaire_id')->constrained()->cascadeOnDelete();
      $t->enum('status', ['in_progress','completed'])->default('in_progress');
      $t->unsignedInteger('current_index')->default(0); // índice de pregunta actual
      $t->timestamps();
      $t->unique(['user_id','questionnaire_id']); // 1 respuesta activa por usuario-cuestionario
    });
  }
  public function down(): void { Schema::dropIfExists('questionnaire_responses'); }
};
