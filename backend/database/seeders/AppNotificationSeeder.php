<?php

namespace Database\Seeders;

use App\Models\AppNotification;
use App\Models\Tenant;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class AppNotificationSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::first();
        $user = User::where('tenant_id', $tenant?->id)->first();

        if (! $tenant || ! $user) {
            return;
        }

        $notifications = [
            [
                'id' => (string) Str::uuid(),
                'type' => 'processo',
                'message' => 'Nova movimentação no processo "Reclamação trabalhista - João Silva".',
                'timestamp' => Carbon::now()->subHours(3),
                'read' => false,
                'related_case' => 'Reclamação trabalhista - João Silva',
            ],
            [
                'id' => (string) Str::uuid(),
                'type' => 'tarefa',
                'message' => 'Tarefa "Protocolar petição de suspensão" está atrasada.',
                'timestamp' => Carbon::now()->subDay(),
                'read' => false,
                'related_case' => 'Execução fiscal - Prefeitura de São Paulo',
            ],
            [
                'id' => (string) Str::uuid(),
                'type' => 'documento',
                'message' => 'Documento "Contrato de honorários" foi atualizado.',
                'timestamp' => Carbon::now()->subDays(2),
                'read' => true,
                'related_case' => null,
            ],
            [
                'id' => (string) Str::uuid(),
                'type' => 'agenda',
                'message' => 'Audiência marcada para 12/11 no caso "Inventário - Família Costa".',
                'timestamp' => Carbon::now()->subHours(8),
                'read' => false,
                'related_case' => 'Inventário - Família Costa',
            ],
        ];

        foreach ($notifications as $notificationData) {
            $notificationData['tenant_id'] = $tenant->id;
            $notificationData['user_id'] = $user->id;

            $existingId = AppNotification::where('tenant_id', $tenant->id)
                ->where('message', $notificationData['message'])
                ->value('id');

            $notificationData['id'] = $existingId ?? $notificationData['id'];

            AppNotification::updateOrCreate(
                ['tenant_id' => $tenant->id, 'message' => $notificationData['message']],
                $notificationData
            );
        }
    }
}
