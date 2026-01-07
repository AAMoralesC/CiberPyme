<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('questions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('section_id')->constrained()->cascadeOnDelete();
            $table->string('text');
            $table->enum('type', ['likert','single_choice','multi_choice','text','textarea']);
            $table->unsignedInteger('position')->default(0);
            $table->json('meta')->nullable(); // ej: {"required":true,"scale_template_id":1}
            $table->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('questions');
    }
};

