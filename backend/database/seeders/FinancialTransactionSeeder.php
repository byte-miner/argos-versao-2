<?php

namespace Database\Seeders;

use App\Models\FinancialTransaction;
use App\Models\Tenant;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class FinancialTransactionSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $transactions = [
            [
                'date' => Carbon::parse('2025-11-03'),
                'type' => 'Receita',
                'description' => 'Honorários - Caso Maria Oliveira',
                'category' => 'Honorários',
                'value' => 1950,
                'status' => 'Pago',
            ],
            [
                'date' => Carbon::parse('2025-11-02'),
                'type' => 'Despesa',
                'description' => 'Pagamento de custas processuais',
                'category' => 'Custas',
                'value' => -350,
                'status' => 'Pago',
            ],
            [
                'date' => Carbon::parse('2025-11-10'),
                'type' => 'Receita',
                'description' => 'Consulta inicial - João da Silva',
                'category' => 'Consulta',
                'value' => 500,
                'status' => 'Pendente',
            ],
            [
                'date' => Carbon::parse('2025-11-15'),
                'type' => 'Despesa',
                'description' => 'Aluguel do escritório',
                'category' => 'Despesas Fixas',
                'value' => -4500,
                'status' => 'Pendente',
            ],
            [
                'date' => Carbon::parse('2025-10-25'),
                'type' => 'Receita',
                'description' => 'Honorários de êxito - Família Souza',
                'category' => 'Honorários',
                'value' => 15000,
                'status' => 'Pago',
            ],
            [
                'date' => Carbon::parse('2025-10-28'),
                'type' => 'Despesa',
                'description' => 'Material de escritório',
                'category' => 'Despesas Variáveis',
                'value' => -275.50,
                'status' => 'Pago',
            ],
        ];

        foreach ($transactions as $transaction) {
            FinancialTransaction::updateOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'description' => $transaction['description'],
                    'date' => $transaction['date'],
                ],
                array_merge($transaction, [
                    'id' => FinancialTransaction::where('tenant_id', $tenant->id)
                        ->where('description', $transaction['description'])
                        ->whereDate('date', $transaction['date'])
                        ->value('id') ?? Str::uuid()->toString(),
                    'tenant_id' => $tenant->id,
                ])
            );
        }
    }
}
