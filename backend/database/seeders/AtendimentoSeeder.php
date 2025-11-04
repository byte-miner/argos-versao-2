<?php

namespace Database\Seeders;

use App\Models\Atendimento;
use App\Models\Tenant;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AtendimentoSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $items = [
            [
                'title' => 'Consultoria previdenciária - João',
                'client' => 'João da Silva',
                'responsible' => 'Dra. Ana Paula Souza',
                'status' => 'Em andamento',
                'start_date' => Carbon::parse('2025-11-02'),
                'value' => 750.00,
            ],
            [
                'title' => 'Revisão contratual - Cooperativa Crédito Forte',
                'client' => 'Cooperativa Crédito Forte',
                'responsible' => 'Dr. Marcelo Andrade',
                'status' => 'Concluído',
                'start_date' => Carbon::parse('2025-10-15'),
                'value' => 3200.00,
            ],
            [
                'title' => 'Atendimento inicial - Maria Oliveira',
                'client' => 'Maria Oliveira',
                'responsible' => 'Dra. Camila Ferreira',
                'status' => 'Em andamento',
                'start_date' => Carbon::parse('2025-11-01'),
                'value' => 500.00,
            ],
        ];

        foreach ($items as $item) {
            Atendimento::updateOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'title' => $item['title'],
                ],
                array_merge($item, [
                    'id' => Atendimento::where('tenant_id', $tenant->id)
                        ->where('title', $item['title'])
                        ->value('id') ?? Str::uuid()->toString(),
                    'tenant_id' => $tenant->id,
                ])
            );
        }
    }
}
