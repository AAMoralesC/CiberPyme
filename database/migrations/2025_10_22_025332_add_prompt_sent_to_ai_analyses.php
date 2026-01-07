<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('ai_analyses', function (Blueprint $table) {
            // longText por si el prompt crece bastante
            $table->longText('prompt_sent')->nullable()->after('raw_response');
        });
    }

    public function down(): void
    {
        Schema::table('ai_analyses', function (Blueprint $table) {
            $table->dropColumn('prompt_sent');
        });
    }
};
