<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Atendimento;
use App\Models\Contact;
use App\Models\DocumentTemplate;
use App\Models\LegalCase;
use App\Models\Task;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;

class AuditLogController extends Controller
{
    private const RESOURCE_TYPE_MAP = [
        'processo' => LegalCase::class,
        'tarefa' => Task::class,
        'contato' => Contact::class,
        'atendimento' => Atendimento::class,
        'usuario' => User::class,
        'documento' => DocumentTemplate::class,
    ];

    public function index(Request $request): JsonResponse
    {
        $perPage = min(max((int) $request->query('per_page', 20), 1), 100);
        $tenantId = $request->user()->tenant_id;

        $query = ActivityLog::with(['user', 'loggable'])
            ->where('tenant_id', $tenantId)
            ->orderByDesc('created_at');

        if ($request->filled('user_id')) {
            $query->where('user_id', $request->query('user_id'));
        }

        if ($request->filled('action')) {
            $actions = $this->normalizeArray($request->query('action'));
            if (! empty($actions)) {
                $query->whereIn('action', $actions);
            }
        }

        if ($request->filled('resource_type')) {
            $classes = collect($this->normalizeArray($request->query('resource_type')))
                ->map(fn (string $type) => self::RESOURCE_TYPE_MAP[strtolower($type)] ?? null)
                ->filter()
                ->all();

            if (! empty($classes)) {
                $query->whereIn('loggable_type', $classes);
            }
        }

        if ($request->filled('resource_id')) {
            $query->where('loggable_id', $request->query('resource_id'));
        }

        if ($request->filled('start_date')) {
            $start = Carbon::parse($request->query('start_date'))->startOfDay();
            $query->where('created_at', '>=', $start);
        }

        if ($request->filled('end_date')) {
            $end = Carbon::parse($request->query('end_date'))->endOfDay();
            $query->where('created_at', '<=', $end);
        }

        if ($search = $request->query('search')) {
            $like = '%'.$search.'%';
            $query->where(function ($inner) use ($like): void {
                $inner
                    ->where('action', 'like', $like)
                    ->orWhere('changes', 'like', $like)
                    ->orWhere('context', 'like', $like);
            });
        }

        $logs = $query->paginate($perPage)->appends($request->query());

        $data = $logs->getCollection()->map(function (ActivityLog $log) {
            $resource = $this->resolveResourceMeta($log);
            $changes = $log->changes ?? [];
            $user = $log->user ? [
                'id' => $log->user->id,
                'name' => $log->user->name,
                'email' => $log->user->email,
            ] : null;

            $contextExtras = $log->context ?? [];
            unset($contextExtras['resource']);

            return [
                'id' => $log->id,
                'action' => $log->action,
                'summary' => $this->summarize($log, $resource, $user),
                'timestamp' => optional($log->created_at)->toIso8601String(),
                'user' => $user,
                'resource' => $resource,
                'changes' => $changes,
                'context' => [
                    'ip' => $contextExtras['ip'] ?? null,
                    'userAgent' => $contextExtras['user_agent'] ?? null,
                    'path' => $contextExtras['path'] ?? null,
                    'extra' => Arr::except($contextExtras, ['ip', 'user_agent', 'path']),
                ],
            ];
        });

        return response()->json([
            'data' => $data,
            'meta' => [
                'current_page' => $logs->currentPage(),
                'last_page' => $logs->lastPage(),
                'per_page' => $logs->perPage(),
                'total' => $logs->total(),
            ],
        ]);
    }

    private function summarize(ActivityLog $log, array $resource, ?array $user): string
    {
        $actor = $user['name'] ?? 'Sistema';
        $label = $resource['label'];
        $type = $resource['type'];
        $typeLower = mb_strtolower($type);
        $target = $label ? sprintf('%s "%s"', $typeLower, $label) : $typeLower;

        $changes = $log->changes ?? [];
        $fields = collect($changes)->pluck('label')->filter()->all();

        return match ($log->action) {
            'created' => sprintf('%s criou %s', $actor, $target),
            'deleted' => sprintf('%s excluiu %s', $actor, $target),
            'viewed' => sprintf('%s visualizou %s', $actor, $target),
            'login' => sprintf('%s realizou login', $label ?: $actor),
            'logout' => sprintf('%s realizou logout', $label ?: $actor),
            'updated' => $this->formatUpdateSummary($actor, $typeLower, $label, $fields),
            default => sprintf('%s executou %s em %s', $actor, $log->action, $target),
        };
    }

    private function formatUpdateSummary(string $actor, string $typeLower, ?string $label, array $fields): string
    {
        $target = $label ? sprintf('%s "%s"', $typeLower, $label) : $typeLower;

        if (empty($fields)) {
            return sprintf('%s atualizou %s', $actor, $target);
        }

        if (count($fields) === 1) {
            return sprintf('%s atualizou %s (%s)', $actor, $target, $fields[0]);
        }

        $preview = implode(', ', array_slice($fields, 0, 3));
        if (count($fields) > 3) {
            $preview .= sprintf(' e mais %d campos', count($fields) - 3);
        }

        return sprintf('%s atualizou %s (%s)', $actor, $target, $preview);
    }

    private function normalizeArray($value): array
    {
        if (is_array($value)) {
            return array_values(array_filter(array_map(fn ($item) => trim((string) $item), $value)));
        }

        if ($value === null || $value === '') {
            return [];
        }

        return array_values(array_filter(array_map(fn ($item) => trim($item), explode(',', (string) $value))));
    }

    private function resolveResourceMeta(ActivityLog $log): array
    {
        $contextResource = Arr::get($log->context, 'resource', []);
        $loggable = $this->resolveLoggable($log);

        $type = $contextResource['type'] ?? $this->friendlyType($log->loggable_type);
        $label = $contextResource['label'] ?? $this->resolveLabelFromLoggable($loggable, $log->loggable_id);
        $url = $contextResource['url'] ?? $this->resolveUrlFromLoggable($loggable, $log->loggable_id);

        return [
            'type' => $type,
            'label' => $label,
            'id' => $contextResource['id'] ?? (string) $log->loggable_id,
            'url' => $url,
        ];
    }

    private function resolveLoggable(ActivityLog $log): ?object
    {
        if ($log->relationLoaded('loggable') && $log->loggable) {
            return $log->loggable;
        }

        $class = $log->loggable_type;
        if (! class_exists($class)) {
            return null;
        }

        return $class::find($log->loggable_id);
    }

    private function resolveLabelFromLoggable(?object $loggable, $id): string
    {
        $candidates = [
            $loggable->title ?? null,
            $loggable->name ?? null,
            $loggable->label ?? null,
        ];

        foreach ($candidates as $candidate) {
            if (is_string($candidate) && trim($candidate) !== '') {
                return trim($candidate);
            }
        }

        return sprintf('#%s', substr((string) $id, 0, 8));
    }

    private function resolveUrlFromLoggable(?object $loggable, $id): ?string
    {
        return match (true) {
            $loggable instanceof LegalCase => sprintf('/app/processos/%s', $id),
            $loggable instanceof Task => sprintf('/app/tarefas/%s', $id),
            $loggable instanceof Contact => sprintf('/app/contatos/%s', $id),
            $loggable instanceof Atendimento => sprintf('/app/atendimentos/%s', $id),
            $loggable instanceof DocumentTemplate => sprintf('/app/documentos/%s', $id),
            $loggable instanceof User => null,
            default => null,
        };
    }

    private function friendlyType(string $class): string
    {
        return match (class_basename($class)) {
            'LegalCase' => 'Processo',
            'Task' => 'Tarefa',
            'Contact' => 'Contato',
            'Atendimento' => 'Atendimento',
            'User' => 'Usuário',
            'DocumentTemplate' => 'Documento',
            default => class_basename($class),
        };
    }
}
