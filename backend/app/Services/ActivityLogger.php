<?php

namespace App\Services;

use App\Models\ActivityLog;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Arr;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class ActivityLogger
{
    /**
     * @param  array<string, array{label: string, format?: callable}>  $fields
     */
    public function logFieldChanges(User $actor, Model $model, array $original, array $fields): void
    {
        $tenantId = $actor->tenant_id;
        $loggableType = $model->getMorphClass();
        $loggableId = $model->getKey();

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

        ActivityLog::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $tenantId,
            'user_id' => $actor->id,
            'loggable_type' => $loggableType,
            'loggable_id' => $loggableId,
            'action' => 'updated',
            'changes' => $changed->all(),
        ]);
    }
}
