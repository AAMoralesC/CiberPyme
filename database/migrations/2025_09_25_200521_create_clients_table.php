<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
        $table->id();
        $table->string('name');
        $table->string('logo_path')->nullable();   // ruta del archivo en /storage
        $table->string('address')->nullable();
        $table->string('phone', 30)->nullable();
        $table->string('manager')->nullable();     // responsable
        $table->string('email')->unique();
        $table->string('password');                // hasheada
        $table->string('status')->nullable();;
        $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('clients');
    }
};
