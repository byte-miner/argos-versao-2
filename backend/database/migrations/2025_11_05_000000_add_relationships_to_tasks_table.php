<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->uuid('contact_id')->nullable()->after('case_id')->index();
            $table->uuid('atendimento_id')->nullable()->after('contact_id')->index();

            $table->foreign('contact_id')->references('id')->on('contacts')->nullOnDelete();
            $table->foreign('atendimento_id')->references('id')->on('atendimentos')->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->dropForeign(['contact_id']);
            $table->dropForeign(['atendimento_id']);
            $table->dropColumn(['contact_id', 'atendimento_id']);
        });
    }
};
