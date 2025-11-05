<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            if (! Schema::hasColumn('tasks', 'assignee_id')) {
                $table->foreignId('assignee_id')
                    ->nullable()
                    ->after('related_case')
                    ->constrained('users')
                    ->nullOnDelete();
            }
        });

        $tasks = DB::table('tasks')
            ->select('id', 'tenant_id', 'assignee')
            ->get();

        if ($tasks->isEmpty()) {
            return;
        }

        $usersByTenant = DB::table('users')
            ->select('id', 'tenant_id', 'name')
            ->get()
            ->groupBy('tenant_id');

        $tasks->each(function ($task) use ($usersByTenant): void {
            /** @var Collection<int, object> $tenantUsers */
            $tenantUsers = $usersByTenant->get($task->tenant_id, collect());

            if ($tenantUsers->isEmpty()) {
                return;
            }

            $matchedUser = $tenantUsers->first(function ($user) use ($task) {
                $assignee = $task->assignee ?? '';

                return $assignee !== '' && mb_strtolower($user->name) === mb_strtolower($assignee);
            });

            $selectedUser = $matchedUser ?? $tenantUsers->first();

            if (! $selectedUser) {
                return;
            }

            DB::table('tasks')
                ->where('id', $task->id)
                ->update([
                    'assignee_id' => $selectedUser->id,
                    'assignee' => $selectedUser->name,
                ]);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            if (Schema::hasColumn('tasks', 'assignee_id')) {
                $table->dropConstrainedForeignId('assignee_id');
            }
        });
    }
};
