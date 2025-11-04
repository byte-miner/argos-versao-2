<?php

namespace Database\Seeders;

use App\Models\Contact;
use App\Models\LegalCase;
use App\Models\Tenant;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class LegalCaseSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $cases = [
            [
                'id' => (string) Str::uuid(),
                'title' => 'Reclamação trabalhista - João Silva',
                'case_number' => '0001234-56.2024.8.26.0100',
                'client' => 'João Silva',
                'court' => 'TRT 2ª Região',
                'action' => 'Reclamação trabalhista',
                'status' => 'Ativo',
                'last_update' => Carbon::parse('2024-10-05 15:30:00'),
                'parties' => ['author' => 'João Silva', 'defendant' => 'Indústria Alfa Ltda.'],
                'value' => 150000,
                'created_date' => Carbon::parse('2024-01-10'),
                'distributed_date' => Carbon::parse('2024-01-12'),
                'responsible' => 'Dra. Ana Paula Souza',
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Ação de cobrança - Martins & Filhos',
                'case_number' => '0019876-12.2023.8.26.0704',
                'client' => 'Martins & Filhos Construções',
                'court' => 'TJSP - Foro Central',
                'action' => 'Cobrança contratual',
                'status' => 'Ativo',
                'last_update' => Carbon::parse('2024-09-21 10:15:00'),
                'parties' => ['author' => 'Martins & Filhos', 'defendant' => 'Construtora Horizonte'],
                'value' => 382500,
                'created_date' => Carbon::parse('2023-11-03'),
                'distributed_date' => Carbon::parse('2023-11-07'),
                'responsible' => 'Dr. Marcelo Andrade',
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Execução fiscal - Prefeitura de São Paulo',
                'case_number' => '1509876-45.2022.4.03.6100',
                'client' => 'Prefeitura de São Paulo',
                'court' => 'TRF 3ª Região',
                'action' => 'Execução fiscal',
                'status' => 'Suspenso',
                'last_update' => Carbon::parse('2024-08-28 09:00:00'),
                'parties' => ['author' => 'Município de São Paulo', 'defendant' => 'Comércio Beta EIRELI'],
                'value' => 890000,
                'created_date' => Carbon::parse('2022-07-18'),
                'distributed_date' => Carbon::parse('2022-07-20'),
                'responsible' => 'Dra. Juliana Martins',
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Inventário - Família Costa',
                'case_number' => '0034567-89.2024.8.26.0100',
                'client' => 'Família Costa',
                'court' => 'TJSP - 3ª Vara de Família',
                'action' => 'Inventário',
                'status' => 'Ativo',
                'last_update' => Carbon::parse('2024-10-01 11:45:00'),
                'parties' => ['author' => 'Maria Costa', 'defendant' => 'Herdeiros da família'],
                'value' => 2500000,
                'created_date' => Carbon::parse('2024-02-15'),
                'distributed_date' => Carbon::parse('2024-02-18'),
                'responsible' => 'Dr. Roberto Lima',
            ],
            [
                'id' => (string) Str::uuid(),
                'title' => 'Ação revisional - Cooperativa Crédito Forte',
                'case_number' => '0087654-32.2023.8.16.0001',
                'client' => 'Cooperativa Crédito Forte',
                'court' => 'TJPR - Curitiba',
                'action' => 'Revisional bancária',
                'status' => 'Arquivado',
                'last_update' => Carbon::parse('2024-07-12 14:20:00'),
                'parties' => ['author' => 'Cooperativa Crédito Forte', 'defendant' => 'Banco Delta S/A'],
                'value' => 540000,
                'created_date' => Carbon::parse('2023-05-03'),
                'distributed_date' => Carbon::parse('2023-05-05'),
                'responsible' => 'Dra. Camila Ferreira',
            ],
        ];

        foreach ($cases as $caseData) {
            $caseData['tenant_id'] = $tenant->id;

            $contact = Contact::where('tenant_id', $tenant->id)
                ->where('name', $caseData['client'])
                ->first();

            if ($contact) {
                $caseData['contact_id'] = $contact->id;
            }

            $existingId = LegalCase::where('tenant_id', $tenant->id)
                ->where('case_number', $caseData['case_number'])
                ->value('id');

            $caseData['id'] = $existingId ?? $caseData['id'];

            LegalCase::updateOrCreate(
                ['tenant_id' => $tenant->id, 'case_number' => $caseData['case_number']],
                $caseData
            );
        }
    }
}
