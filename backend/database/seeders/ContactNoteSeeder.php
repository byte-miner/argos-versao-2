<?php

namespace Database\Seeders;

use App\Models\Contact;
use App\Models\ContactNote;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class ContactNoteSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();
        $user = User::where('tenant_id', $tenant?->id)->first();

        if (! $tenant || ! $user) {
            return;
        }

        $contacts = Contact::where('tenant_id', $tenant->id)->limit(3)->get();

        foreach ($contacts as $contact) {
            $notes = [
                'Contato cadastrado e aguardando documentação.',
                'Reunião realizada via videoconferência, alinhadas próximas etapas.',
                'Cliente solicitou revisão de contrato e envio até sexta-feira.',
            ];

            foreach ($notes as $content) {
                ContactNote::updateOrCreate(
                    [
                        'tenant_id' => $tenant->id,
                        'contact_id' => $contact->id,
                        'content' => $content,
                    ],
                    [
                        'id' => Str::uuid()->toString(),
                        'user_id' => $user->id,
                    ]
                );
            }
        }
    }
}
