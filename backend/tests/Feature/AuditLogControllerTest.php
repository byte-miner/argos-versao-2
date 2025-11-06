<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\LegalCase;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\TestCase;

class AuditLogControllerTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $admin;
    private User $regular;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'id' => (string) Str::uuid(),
            'name' => 'Tenant Logs',
            'slug' => 'tenant-logs',
        ]);

        $this->admin = User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'role' => User::ROLE_ADMIN,
        ]);

        $this->regular = User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'role' => User::ROLE_LAWYER,
        ]);
    }

    public function test_admin_can_list_audit_logs(): void
    {
        $log = ActivityLog::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id,
            'user_id' => $this->admin->id,
            'loggable_type' => LegalCase::class,
            'loggable_id' => 'case-123',
            'action' => 'updated',
            'changes' => [
                [
                    'field' => 'status',
                    'label' => 'status',
                    'from' => 'Em andamento',
                    'to' => 'Concluído',
                ],
            ],
            'context' => [
                'resource' => [
                    'type' => 'Processo',
                    'label' => 'Processo Alpha',
                    'id' => 'case-123',
                    'url' => '/app/processos/case-123',
                ],
                'ip' => '127.0.0.1',
            ],
        ]);

        $response = $this->actingAs($this->admin, 'api')->getJson('/api/audit-logs');

        $response->assertOk()
            ->assertJsonPath('data.0.id', $log->id)
            ->assertJsonPath('data.0.action', 'updated')
            ->assertJsonPath('data.0.resource.label', 'Processo Alpha')
            ->assertJsonPath('data.0.user.id', $this->admin->id);
    }

    public function test_non_admin_cannot_access_audit_logs(): void
    {
        $this->actingAs($this->regular, 'api')
            ->getJson('/api/audit-logs')
            ->assertForbidden();
    }
}
