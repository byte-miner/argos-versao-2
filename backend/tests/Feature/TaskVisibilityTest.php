<?php

namespace Tests\Feature;

use App\Models\Task;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\Test;
use Tests\TestCase;

class TaskVisibilityTest extends TestCase
{
    use RefreshDatabase;

    #[Test]
    public function user_sees_only_tasks_assigned_to_them(): void
    {
        $tenant = Tenant::create([
            'id' => (string) Str::uuid(),
            'name' => 'Demo Tenant',
            'slug' => 'demo-tenant',
        ]);

        $userA = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_LAWYER,
        ]);

        $userB = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_LAWYER,
        ]);

        $taskForUserA = Task::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'title' => 'Task for user A',
            'due_date' => now()->addDay(),
            'related_case' => 'Case A',
            'assignee_id' => $userA->id,
            'assignee' => $userA->name,
            'status' => 'Pendente',
        ]);

        $taskForUserB = Task::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenant->id,
            'title' => 'Task for user B',
            'due_date' => now()->addDays(2),
            'related_case' => 'Case B',
            'assignee_id' => $userB->id,
            'assignee' => $userB->name,
            'status' => 'Pendente',
        ]);

        $this->actingAs($userA, 'api');

        $response = $this->getJson('/api/tasks');

        $response->assertOk();
        $response->assertJsonCount(1);
        $response->assertJsonFragment(['id' => $taskForUserA->id]);
        $response->assertJsonMissing(['id' => $taskForUserB->id]);

        $this->getJson("/api/tasks/{$taskForUserA->id}")
            ->assertOk()
            ->assertJsonFragment(['id' => $taskForUserA->id]);

        $this->getJson("/api/tasks/{$taskForUserB->id}")
            ->assertStatus(404);
    }
}
