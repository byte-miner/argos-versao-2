<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\Atendimento;
use App\Models\Contact;
use App\Models\DocumentTemplate;
use App\Models\LegalCase;
use App\Models\Task;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class ActivityLogger
{
    /**
     * Registra alterações campo a campo em um recurso.
     *
     * @param  array<string, array{label: string, format?: callable}>  $fields
     */
    public function logFieldChanges(User $actor, Model $model, array $original, array $fields, array $context = []): void
    {
        $changed = collect($fields)
            ->map(function (array $config, string $field) use ($model, $original) {
                $newValue = Arr::get($model->getAttributes(), $field);
                $oldValue = Arr::get($original, $field);

                if ($newValue === $oldValue) {
                    return null;
                }

                $label = $config['label'];
                $formatter = $config['format'] ?? null;

                if ($formatter instanceof \Closure || (is_array($formatter) && is_callable($formatter))) {
                    $newValue = $formatter($newValue);
                    $oldValue = $formatter($oldValue);
                }

                return [
                    'field' => $field,
                    'label' => $label,
                    'from' => $oldValue,
                    'to' => $newValue,
                ];
            })
            ->filter()
            ->values();

        if ($changed->isEmpty()) {
            return;
        }

        $this->logAction($actor, $model, 'updated', $changed->all(), $context);
    }

    /**
     * Registra uma ação genérica envolvendo um recurso.
     */
    public function logAction(?User $actor, Model $model, string $action, ?array $changes = null, array $context = []): void
    {
        $tenantId = $actor?->tenant_id ?? $this->extractTenantId($model);

        if (! $tenantId) {
            return;
        }

        $resourceContext = $this->describeModel($model);
        $payloadContext = array_merge($context, [
            'resource' => $resourceContext,
        ]);

        ActivityLog::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantId,
            'user_id' => $actor?->id,
            'loggable_type' => $model->getMorphClass(),
            'loggable_id' => (string) $model->getKey(),
            'action' => $action,
            'changes' => $changes,
            'context' => $payloadContext,
        ]);
    }

    private function extractTenantId(Model $model): ?string
    {
        if (array_key_exists('tenant_id', $model->getAttributes())) {
            return $model->getAttribute('tenant_id');
        }

        if (method_exists($model, 'tenant') && $model->relationLoaded('tenant') && $model->tenant) {
            return $model->tenant->id;
        }

        return null;
    }

    private function describeModel(Model $model): array
    {
        $label = $model->getAttribute('title')
            ?? $model->getAttribute('name')
            ?? (string) $model->getKey();

        $data = match (true) {
            $model instanceof LegalCase => [
                'type' => 'Processo',
                'label' => $label,
                'url' => sprintf('/app/processos/%s', $model->getKey()),
            ],
            $model instanceof Task => [
                'type' => 'Tarefa',
                'label' => $label,
                'url' => sprintf('/app/tarefas/%s', $model->getKey()),
            ],
            $model instanceof Contact => [
                'type' => 'Contato',
                'label' => $label,
                'url' => sprintf('/app/contatos/%s', $model->getKey()),
            ],
            $model instanceof Atendimento => [
                'type' => 'Atendimento',
                'label' => $label,
                'url' => sprintf('/app/atendimentos/%s', $model->getKey()),
            ],
            $model instanceof DocumentTemplate => [
                'type' => 'Modelo de documento',
                'label' => $label,
                'url' => sprintf('/app/documentos/%s', $model->getKey()),
            ],
            $model instanceof User => [
                'type' => 'Usuário',
                'label' => $label,
                'url' => null,
            ],
            default => [
                'type' => class_basename($model),
                'label' => $label,
                'url' => null,
            ],
        };

        $data['id'] = (string) $model->getKey();

        return $data;
    }
}
