<?php

namespace Database\Seeders;

use App\Models\Atendimento;
use App\Models\Contact;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class AtendimentoSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $defaultResponsible = User::where('tenant_id', $tenant->id)->orderBy('id')->first();
        $hasResponsibleOnAttendimentos = Schema::hasColumn('attendimentos', 'responsible_user_id');
        $hasResponsibleOnContacts = Schema::hasColumn('contacts', 'responsible_user_id');

        $items = [
            [
                'title' => 'Consultoria previdenciária - João',
                'contact_name' => 'João da Silva',
                'responsible' => 'Dra. Ana Paula Souza',
                'status' => 'Em andamento',
                'channel' => 'Presencial',
                'start_date' => Carbon::parse('2025-11-02'),
                'value' => 750.00,
                'notes' => 'Revisão de documentos e planejamento previdenciário.',
            ],
            [
                'title' => 'Revisão contratual - Cooperativa Crédito Forte',
                'contact_name' => 'Cooperativa Crédito Forte',
                'responsible' => 'Dr. Marcelo Andrade',
                'status' => 'Concluído',
                'channel' => 'Videochamada',
                'start_date' => Carbon::parse('2025-10-15'),
                'value' => 3200.00,
                'notes' => 'Contrato revisado e ajustado conforme solicitações do cliente.',
            ],
            [
                'title' => 'Atendimento inicial - Maria Oliveira',
                'contact_name' => 'Maria Oliveira',
                'responsible' => 'Dra. Camila Ferreira',
                'status' => 'Em andamento',
                'channel' => 'WhatsApp',
                'start_date' => Carbon::parse('2025-11-01'),
                'value' => 500.00,
                'notes' => 'Coleta de informações e definição de próximos passos.',
            ],
        ];

        foreach ($items as $item) {
            $contact = Contact::firstOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'name' => $item['contact_name'],
                ],
                array_merge(
                    [
                        'id' => (string) Str::uuid(),
                        'tenant_id' => $tenant->id,
                        'type' => 'Pessoa Física',
                        'email' => null,
                        'phone' => null,
                        'address' => null,
                        'civil_status' => null,
                        'profession' => null,
                        'responsible' => $item['responsible'],
                        'tags' => ['Cliente'],
                    ],
                    $hasResponsibleOnContacts ? ['responsible_user_id' => $defaultResponsible?->id] : []
                )
            );

            $payload = array_merge($item, [
                'id' => Atendimento::where('tenant_id', $tenant->id)
                    ->where('title', $item['title'])
                    ->value('id') ?? Str::uuid()->toString(),
                'tenant_id' => $tenant->id,
                'client' => $contact->name,
                'contact_id' => $contact->id,
            ]);

            if ($hasResponsibleOnAttendimentos) {
                $payload['responsible_user_id'] = $defaultResponsible?->id;
            }

            unset($payload['contact_name']);

            Atendimento::updateOrCreate(
                [
                    'tenant_id' => $tenant->id,
                    'title' => $item['title'],
                ],
                $payload
            );
        }
    }
}
