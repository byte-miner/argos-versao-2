<?php

namespace Database\Seeders;

use App\Models\AgendaEvent;
use App\Models\LegalCase;
use App\Models\Tenant;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AgendaEventSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $caseByTitle = LegalCase::where('tenant_id', $tenant->id)
            ->get()
            ->keyBy('title');

        $events = [
            [
                'title' => 'Audiência de instrução - João Silva',
                'start' => Carbon::parse('2025-11-12 09:30'),
                'end' => Carbon::parse('2025-11-12 11:00'),
                'type' => 'Audiência',
                'case_title' => 'Reclamação trabalhista - João Silva',
                'description' => 'Audiência de instrução na 2ª Vara do TRT',
                'assignee' => 'Dra. Ana Paula Souza',
            ],
            [
                'title' => 'Prazo para recurso - Processo Martins & Filhos',
                'start' => Carbon::parse('2025-11-08 18:00'),
                'end' => Carbon::parse('2025-11-08 19:00'),
                'type' => 'Prazo',
                'case_title' => 'Ação de cobrança - Martins & Filhos',
                'description' => 'Último dia para protocolar recurso',
                'assignee' => 'Dr. Marcelo Andrade',
            ],
            [
                'title' => 'Reunião interna equipe contencioso',
                'start' => Carbon::parse('2025-11-05 14:00'),
                'end' => Carbon::parse('2025-11-05 15:00'),
                'type' => 'Reunião',
                'case_title' => null,
                'description' => 'Alinhamento das ações da semana',
                'assignee' => 'Equipe Jurídica',
            ],
        ];

        foreach ($events as $event) {
            $case = $event['case_title'] ? $caseByTitle->get($event['case_title']) : null;

            AgendaEvent::updateOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'title' => $event['title'],
                    'start' => $event['start'],
                ],
                [
                    'id' => AgendaEvent::where('tenant_id', $tenant->id)
                        ->where('title', $event['title'])
                        ->where('start', $event['start'])
                        ->value('id') ?? Str::uuid()->toString(),
                    'tenant_id' => $tenant->id,
                    'title' => $event['title'],
                    'start' => $event['start'],
                    'end' => $event['end'],
                    'type' => $event['type'],
                    'case_id' => $case?->id,
                    'description' => $event['description'],
                    'assignee' => $event['assignee'],
                ]
            );
        }
    }
}
