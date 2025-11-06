<?php

namespace Tests\Feature;

use App\Models\ActivityLog;
use App\Models\Atendimento;
use App\Models\Contact;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Tests\TestCase;

class AtendimentoActivityLogTest extends TestCase
{
    use RefreshDatabase;

    private Tenant $tenant;
    private User $actor;
    private User $responsible;
    private Contact $contact;
    private Atendimento $atendimento;
    private bool $hasResponsibleColumn = false;

    protected function setUp(): void
    {
        parent::setUp();

        $this->tenant = Tenant::create([
            'id' => (string) Str::uuid(),
            'name' => 'Tenant Atendimento',
            'slug' => 'tenant-atendimento',
        ]);

        $this->actor = User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'role' => User::ROLE_ADMIN,
        ]);

        $this->responsible = User::factory()->create([
            'tenant_id' => $this->tenant->id,
            'role' => User::ROLE_LAWYER,
        ]);

        $this->hasResponsibleColumn = Schema::hasColumn('attendimentos', 'responsible_user_id');

        $contactData = [
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id,
            'name' => 'Contato Teste',
            'type' => 'Pessoa Física',
            'cpf' => null,
            'email' => 'contato@example.com',
            'phone' => '11999999999',
            'address' => null,
            'civil_status' => null,
            'profession' => null,
            'responsible' => $this->responsible->name,
            'tags' => [],
        ];

        if (Schema::hasColumn('contacts', 'responsible_user_id')) {
            $contactData['responsible_user_id'] = $this->responsible->id;
        }

        $this->contact = Contact::create($contactData);

        $atendimentoData = [
            'id' => (string) Str::uuid(),
            'tenant_id' => $this->tenant->id,
            'contact_id' => $this->contact->id,
            'title' => 'Atendimento Inicial',
            'client' => $this->contact->name,
            'channel' => 'Telefone',
            'responsible' => $this->responsible->name,
            'status' => 'Em andamento',
            'start_date' => now()->toDateString(),
            'value' => 0,
            'notes' => 'Primeiro registro',
        ];

        if ($this->hasResponsibleColumn) {
            $atendimentoData['responsible_user_id'] = $this->responsible->id;
        }

        $this->atendimento = Atendimento::create($atendimentoData);
    }

    public function test_update_logs_field_changes(): void
    {
        $payload = [
            'contact_id' => $this->contact->id,
            'title' => 'Atendimento Revisado',
            'responsible' => $this->responsible->name,
            'status' => 'Concluído',
            'start_date' => now()->addDay()->toDateString(),
            'channel' => 'WhatsApp',
            'value' => 150,
            'notes' => 'Atualizado com novas informações',
        ];

        if ($this->hasResponsibleColumn) {
            $payload['responsible_user_id'] = $this->responsible->id;
        }

        $response = $this->actingAs($this->actor, 'api')->putJson(
            "/api/attendimentos/{$this->atendimento->id}",
            $payload
        );

        $response->assertOk();

        $log = ActivityLog::where('loggable_type', $this->atendimento->getMorphClass())
            ->where('loggable_id', $this->atendimento->id)
            ->latest()
            ->first();

        $this->assertNotNull($log);
        $this->assertEquals('updated', $log->action);
        $this->assertEquals($this->actor->id, $log->user_id);

        $changedFields = collect($log->changes)->pluck('field')->all();

        $this->assertContains('title', $changedFields);
        $this->assertContains('status', $changedFields);
        $this->assertContains('channel', $changedFields);
        $this->assertContains('start_date', $changedFields);
        $this->assertContains('value', $changedFields);
        $this->assertContains('notes', $changedFields);
    }
}
