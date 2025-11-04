<?php

namespace Database\Seeders;

use App\Models\DocumentTemplate;
use App\Models\Tenant;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DocumentTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $templates = [
            [
                'title' => 'Contrato de Prestação de Serviços',
                'category' => 'Contrato',
                'description' => 'Modelo padrão de contrato de prestação de serviços advocatícios.',
                'last_updated_at' => Carbon::now()->subDays(10),
            ],
            [
                'title' => 'Procuração Administrativa',
                'category' => 'Procuração',
                'description' => 'Procuração voltada a atos administrativos perante INSS.',
                'last_updated_at' => Carbon::now()->subDays(5),
            ],
            [
                'title' => 'Notificação Extrajudicial de Cobrança',
                'category' => 'Notificação',
                'description' => 'Modelo de notificação para cobrança amigável.',
                'last_updated_at' => Carbon::now()->subDays(2),
            ],
        ];

        foreach ($templates as $template) {
            DocumentTemplate::updateOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'title' => $template['title'],
                ],
                array_merge($template, [
                    'id' => DocumentTemplate::where('tenant_id', $tenant->id)
                        ->where('title', $template['title'])
                        ->value('id') ?? Str::uuid()->toString(),
                    'tenant_id' => $tenant->id,
                ])
            );
        }
    }
}
