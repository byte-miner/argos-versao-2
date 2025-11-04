<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('agenda_events', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuid('tenant_id');
            $table->string('title');
            $table->timestamp('start')->useCurrent();
            $table->timestamp('end')->useCurrent();
            $table->enum('type', ['Reunião', 'Audiência', 'Prazo', 'Pessoal']);
            $table->uuid('case_id')->nullable();
            $table->string('description')->nullable();
            $table->string('assignee');
            $table->timestamps();

            $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
            $table->foreign('case_id')->references('id')->on('cases')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('agenda_events');
    }
};
