<?php

namespace Database\Seeders;

use App\Models\Contact;
use App\Models\Tenant;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ContactSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();

        if (! $tenant) {
            return;
        }

        $contacts = [
            [
                'name' => 'A Rosa Ferreira Me',
                'type' => 'Pessoa Jurídica',
                'cpf' => null,
                'email' => null,
                'phone' => null,
                'address' => 'Rua das Flores, 123',
                'civil_status' => null,
                'profession' => 'Empresa',
                'responsible' => 'Equipe Comercial',
                'tags' => ['Cliente'],
            ],
            [
                'name' => 'Adalberto Dos Santos Maciel',
                'type' => 'Pessoa Física',
                'cpf' => '123.456.789-00',
                'email' => null,
                'phone' => null,
                'address' => 'Av. Paulista, 1000',
                'civil_status' => 'Solteiro',
                'profession' => 'Analista',
                'responsible' => 'fernando kerber',
                'tags' => [],
            ],
            [
                'name' => 'Adão Azevedo Da Silva',
                'type' => 'Pessoa Física',
                'cpf' => '234.567.890-11',
                'email' => 'adao.silva@example.com',
                'phone' => '(48) 99988-7766',
                'address' => 'Rua Projetada, 45',
                'civil_status' => 'Casado',
                'profession' => 'Empresário',
                'responsible' => 'fernando kerber',
                'tags' => ['Cliente', 'Importante'],
            ],
            [
                'name' => 'Adair Eloi Rodrigues Da Silva',
                'type' => 'Pessoa Física',
                'cpf' => null,
                'email' => null,
                'phone' => null,
                'address' => 'Rua Alfa, 12',
                'civil_status' => 'Solteiro',
                'profession' => 'Estudante',
                'responsible' => 'Equipe Comercial',
                'tags' => [],
            ],
        ];

        foreach (range(1, 10) as $idx) {
            $contacts[] = [
                'name' => "Contato Automático {$idx}",
                'type' => $idx % 3 === 0 ? 'Pessoa Jurídica' : 'Pessoa Física',
                'cpf' => $idx % 3 === 0 ? null : sprintf('000.%03d.%03d-%02d', $idx, $idx + 100, $idx + 10),
                'email' => "contato{$idx}@example.com",
                'phone' => '(11) 98765-4321',
                'address' => 'Endereço automático, ' . $idx,
                'civil_status' => $idx % 2 === 0 ? 'Casado' : 'Solteiro',
                'profession' => $idx % 3 === 0 ? 'Fornecedor' : 'Cliente',
                'responsible' => 'Equipe Comercial',
                'tags' => $idx % 2 === 0 ? ['Fornecedor'] : ['Contato'],
            ];
        }

        foreach ($contacts as $contact) {
            $attributes = [
                'tenant_id' => $tenant->id,
                'name' => $contact['name'],
            ];

            Contact::updateOrCreate(
                $attributes,
                array_merge($contact, [
                    'id' => Contact::where($attributes)->value('id') ?? Str::uuid()->toString(),
                    'tenant_id' => $tenant->id,
                ])
            );
        }
    }
}
