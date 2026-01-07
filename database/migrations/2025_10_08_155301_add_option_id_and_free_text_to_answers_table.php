<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('answers', function (Blueprint $table) {
            // FK a answer_options (ajusta el nombre de la tabla si usas otro)
            if (!Schema::hasColumn('answers', 'option_id')) {
                $table->foreignId('option_id')
                      ->nullable()
                      ->after('question_id')
                      ->constrained('answer_options')
                      ->nullOnDelete();
            }

            if (!Schema::hasColumn('answers', 'free_text')) {
                $table->text('free_text')->nullable()->after('value');
            }
        });
    }

    public function down(): void
    {
        Schema::table('answers', function (Blueprint $table) {
            if (Schema::hasColumn('answers', 'option_id')) {
                // según versión de MySQL, una de estas dos funciona:
                $table->dropConstrainedForeignId('option_id');
                // $table->dropForeign(['option_id']); $table->dropColumn('option_id');
            }
            if (Schema::hasColumn('answers', 'free_text')) {
                $table->dropColumn('free_text');
            }
        });
    }
};
