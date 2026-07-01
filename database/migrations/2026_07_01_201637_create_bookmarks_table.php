<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('bookmarks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('convocatoria_id');  // SECOP external ID
            $table->string('convocatoria_title');
            $table->string('convocatoria_entidad');  // issuing agency
            $table->string('convocatoria_estado');   // status (e.g. Convocado, Adjudicado)
            $table->timestamps();

            // One bookmark per convocatoria per user
            $table->unique(['user_id', 'convocatoria_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('bookmarks');
    }
};
