<?php

namespace Tests\Feature;

use App\Models\AppNotification;
use App\Models\Task;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class TaskMentionTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_receives_notification_when_mentioned_in_task_notes(): void
    {
        $tenant = Tenant::create([
            'id' => (string) Str::uuid(),
            'name' => 'Demo',
            'slug' => 'demo',
        ]);

        $author = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_ADMIN,
        ]);

        $target = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_LAWYER,
            'mention_alias' => 'target_user',
        ]);

        $this->actingAs($author, 'api');

        $response = $this->postJson('/api/tasks', [
            'title' => 'Revisar petição inicial',
            'assignee_id' => $target->id,
            'status' => 'Pendente',
            'due_date' => now()->addDay()->toDateString(),
            'notes' => 'Lembrar de incluir anexos @target_user',
        ]);

        $response->assertCreated();

        $this->assertDatabaseHas('tasks', [
            'tenant_id' => $tenant->id,
            'title' => 'Revisar petição inicial',
            'notes' => 'Lembrar de incluir anexos @target_user',
        ]);

        $this->assertDatabaseHas('app_notifications', [
            'user_id' => $target->id,
            'type' => 'tarefa',
            'tenant_id' => $tenant->id,
        ]);

        $this->assertTrue(
            AppNotification::where('user_id', $target->id)
                ->where('message', 'like', '%mencionou você na tarefa Revisar petição inicial%')
                ->exists()
        );
    }
}
