<?php


use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
  public function up(): void {
    Schema::create('answers', function (Blueprint $t) {
      $t->id();
      $t->foreignId('questionnaire_response_id')
         ->constrained()->cascadeOnDelete();
      $t->foreignId('question_id')->constrained()->cascadeOnDelete();
      $t->foreignId('answer_option_id')->nullable()->constrained()->nullOnDelete(); // para single/multi/likert
      $t->text('value')->nullable(); // texto libre (text/textarea) o valor manual
      $t->timestamps();

      $t->unique(['questionnaire_response_id','question_id','answer_option_id'], 'answers_unique'); // evita duplicados
    });
  }
  public function down(): void { Schema::dropIfExists('answers'); }
};
