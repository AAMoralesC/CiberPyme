<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::table('answers', function (Blueprint $table) {
            // ajusta el nombre de la tabla de opciones si no es 'answer_options'
            $table->foreignId('option_id')
                  ->nullable()
                  ->after('question_id')
                  ->constrained('answer_options')
                  ->nullOnDelete();
        });
    }

    public function down(): void {
        Schema::table('answers', function (Blueprint $table) {
            $table->dropConstrainedForeignId('option_id');
        });
    }
};
