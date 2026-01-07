<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void {
        Schema::create('scale_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // "Likert 5: Muy de acuerdo → Muy en desacuerdo"
            $table->json('items');  // [{"label":"Muy de acuerdo","value":5}, ...]
            $table->timestamps();
        });
    }
    public function down(): void {
        Schema::dropIfExists('scale_templates');
    }
};

