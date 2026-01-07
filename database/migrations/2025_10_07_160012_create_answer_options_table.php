<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('answer_options', function (Blueprint $table) {
            $table->id();
            $table->foreignId('question_id')->constrained()->cascadeOnDelete();
            $table->string('label');           // "Muy de acuerdo"
            $table->integer('value')->nullable(); // 1..5, 1..7, etc
            $table->unsignedInteger('position')->default(0);
            $table->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('answer_options');
    }
};

