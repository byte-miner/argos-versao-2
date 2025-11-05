<?php

namespace Database\Seeders;

use App\Models\LegalCase;
use App\Models\Task;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class TaskSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $assignee = User::where('tenant_id', $tenant->id)->orderBy('id')->first();

        if (! $assignee) {
            return;
        }

        $tasks = [
            [
                'id' => (string) Str::uuid(),
                'title' => 'Enviar documentos complementares ao TRT',
                'due_date' => Carbon::today()->addDays(2),
                'related_case' => 'Reclamação trabalhista - João Silva',
                'status' => 'Pendente',
                'notes' => null,
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Reunião com cliente Martins & Filhos',
                'due_date' => Carbon::today()->addDays(4),
                'related_case' => 'Ação de cobrança - Martins & Filhos',
                'status' => 'Pendente',
                'notes' => null,
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Protocolar petição de suspensão',
                'due_date' => Carbon::today()->subDay(),
                'related_case' => 'Execução fiscal - Prefeitura de São Paulo',
                'status' => 'Atrasada',
                'notes' => null,
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Atualizar planilha de inventário',
                'due_date' => Carbon::today()->addWeek(),
                'related_case' => 'Inventário - Família Costa',
                'status' => 'Pendente',
                'notes' => null,
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Arquivar documentos oficiais',
                'due_date' => Carbon::today()->subDays(3),
                'related_case' => 'Ação revisional - Cooperativa Crédito Forte',
                'status' => 'Concluída',
                'notes' => null,
            ],
        ];

        foreach ($tasks as $taskData) {
            $case = LegalCase::where('tenant_id', $tenant->id)
                ->where('title', $taskData['related_case'])
                ->first();

            $taskData['tenant_id'] = $tenant->id;
            $taskData['case_id'] = $case?->id;
            $taskData['related_case'] = $taskData['related_case'] ?? $case?->title;
            $taskData['assignee_id'] = $assignee->id;
            $taskData['assignee'] = $assignee->name;

            $existingId = Task::where('tenant_id', $tenant->id)
                ->where('title', $taskData['title'])
                ->value('id');

            $taskData['id'] = $existingId ?? $taskData['id'];

            Task::updateOrCreate(
                ['tenant_id' => $tenant->id, 'title' => $taskData['title']],
                $taskData
            );
        }
    }
}
