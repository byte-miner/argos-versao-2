<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Atendimento;
use App\Models\Contact;
use App\Models\User;
use App\Services\ActivityLogger;
use App\Services\NotificationService;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class AtendimentoController extends Controller
{
    public function __construct(private NotificationService $notifications, private ActivityLogger $activityLogger)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $records = Atendimento::with(['contact', 'tasks', 'responsibleUser'])
            ->where('tenant_id', $request->user()->tenant_id)
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (Atendimento $atendimento) => $this->transform($atendimento));

        return response()->json($records);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $attributes = [
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'contact_id' => $data['contact_id'],
            'title' => $data['title'],
            'client' => $data['client'],
            'channel' => $data['channel'],
            'responsible' => $data['responsible'],
            'status' => $data['status'],
            'start_date' => $data['start_date'],
            'value' => $data['value'],
            'notes' => $data['notes'],
        ];

        if (array_key_exists('responsible_user_id', $data)) {
            $attributes['responsible_user_id'] = $data['responsible_user_id'];
        }

        $record = Atendimento::create($attributes);

        $record->refresh()->load(['contact', 'tasks', 'responsibleUser']);

        $tenantUsers = $this->tenantUsers($request->user()->tenant_id);
        $this->notifyAssignment($request->user(), $record);
        $this->notifyMentions($request->user(), $record->notes, $record, $tenantUsers);

        $this->activityLogger->logAction(
            $request->user(),
            $record,
            'created',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($record), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $record = $this->findForTenant($request->user()->tenant_id, $id)
            ->load(['contact', 'tasks', 'responsibleUser']);

        $this->activityLogger->logAction(
            $request->user(),
            $record,
            'viewed',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($record));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $record = $this->findForTenant($request->user()->tenant_id, $id);
        $original = $record->getOriginal();
        $data = $this->validatePayload($request, $record);
        $previousResponsibleId = $record->responsible_user_id;

        $updateAttributes = [
            'contact_id' => $data['contact_id'],
            'title' => $data['title'],
            'client' => $data['client'],
            'channel' => $data['channel'],
            'responsible' => $data['responsible'],
            'status' => $data['status'],
            'start_date' => $data['start_date'],
            'value' => $data['value'],
            'notes' => $data['notes'],
        ];

        if (array_key_exists('responsible_user_id', $data)) {
            $updateAttributes['responsible_user_id'] = $data['responsible_user_id'];
        }

        $record->update($updateAttributes);
        $record->refresh()->load(['contact', 'tasks', 'responsibleUser']);

        $tenantUsers = $this->tenantUsers($request->user()->tenant_id);

        if ($previousResponsibleId !== $record->responsible_user_id) {
            $this->notifyAssignment($request->user(), $record);
        }

        $this->notifyMentions($request->user(), $record->notes, $record, $tenantUsers);

        $this->activityLogger->logFieldChanges(
            $request->user(),
            $record,
            $original,
            [
                'title' => ['label' => 'assunto'],
                'channel' => ['label' => 'canal'],
                'status' => ['label' => 'status'],
                'start_date' => [
                    'label' => 'data do atendimento',
                    'format' => fn ($value) => $value ? Carbon::parse($value)->format('d/m/Y') : 'sem data',
                ],
                'responsible' => ['label' => 'responsável'],
                'value' => [
                    'label' => 'valor',
                    'format' => fn ($value) => $value !== null
                        ? 'R$ '.number_format((float) $value, 2, ',', '.')
                        : 'sem valor',
                ],
                'notes' => ['label' => 'observações'],
            ],
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($record));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $record = $this->findForTenant($request->user()->tenant_id, $id);

        $this->activityLogger->logAction(
            $request->user(),
            $record,
            'deleted',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        $record->delete();

        return response()->json(['message' => 'Atendimento removed']);
    }

    private function validatePayload(Request $request, ?Atendimento $current = null): array
    {
        $channels = ['Presencial', 'Telefone', 'WhatsApp', 'E-mail', 'Videochamada', 'Outro'];

        $hasResponsibleColumn = Schema::hasColumn('attendimentos', 'responsible_user_id');

        $request->merge([
            'responsible_user_id' => $request->input('responsible_user_id') ?? $request->input('responsibleId'),
        ]);

        $rules = [
            'contact_id' => ['required', 'uuid'],
            'title' => ['required', 'string', 'max:255'],
            'responsible' => ['required', 'string', 'max:255'],
            'status' => ['required', 'in:Em andamento,Concluído,Cancelado'],
            'start_date' => ['required', 'date'],
            'channel' => ['required', Rule::in($channels)],
            'value' => ['nullable', 'numeric'],
            'notes' => ['nullable', 'string'],
        ];

        if ($hasResponsibleColumn) {
            $rules['responsible_user_id'] = ['required', 'integer', 'exists:users,id'];
        }

        $data = $request->validate($rules);

        $contact = Contact::where('tenant_id', $request->user()->tenant_id)
            ->where('id', $data['contact_id'])
            ->firstOrFail();

        $responsibleName = trim($data['responsible']);
        $responsibleUserId = null;

        if ($hasResponsibleColumn) {
            $responsible = User::where('tenant_id', $request->user()->tenant_id)
                ->where('id', $data['responsible_user_id'])
                ->firstOrFail();

            $responsibleName = $responsible->name;
            $responsibleUserId = $responsible->id;
        }

        $payload = [
            'contact_id' => $contact->id,
            'title' => $data['title'],
            'client' => $contact->name,
            'responsible' => $responsibleName,
            'status' => $data['status'],
            'start_date' => $data['start_date'],
            'channel' => $data['channel'],
            'value' => $data['value'] ?? 0,
            'notes' => $data['notes'] ?? null,
        ];

        if ($hasResponsibleColumn) {
            $payload['responsible_user_id'] = $responsibleUserId;
        }

        return $payload;
    }

    private function transform(Atendimento $record): array
    {
        $record->loadMissing(['contact', 'tasks', 'responsibleUser']);

        $hasResponsibleColumn = Schema::hasColumn('attendimentos', 'responsible_user_id');

        $hasPublicColumn = Schema::hasColumn('tasks', 'is_public');

        return [
            'id' => $record->id,
            'title' => $record->title,
            'client' => $record->client,
            'contact' => $record->contact ? [
                'id' => $record->contact->id,
                'name' => $record->contact->name,
                'email' => $record->contact->email,
                'phone' => $record->contact->phone,
                'type' => $record->contact->type,
            ] : null,
            'contactId' => $record->contact_id,
            'channel' => $record->channel,
            'responsible' => $record->responsible,
            'responsibleUserId' => $hasResponsibleColumn ? $record->responsible_user_id : null,
            'status' => $record->status,
            'startDate' => $record->start_date->toDateString(),
            'value' => (float) $record->value,
            'notes' => $record->notes,
            'tasks' => $record->tasks
                ->sortByDesc(fn ($task) => optional($task->due_date)?->timestamp ?? 0)
                ->values()
                ->map(fn ($task) => [
                    'id' => $task->id,
                    'title' => $task->title,
                    'status' => $task->status,
                    'dueDate' => optional($task->due_date)->toDateString(),
                    'assignee' => $task->assignee,
                    'assigneeId' => $task->assignee_id,
                    'isPublic' => $hasPublicColumn ? (bool) $task->is_public : false,
                ]),
        ];
    }

    private function findForTenant(string $tenantId, string $id): Atendimento
    {
        return Atendimento::where('tenant_id', $tenantId)
            ->where('id', $id)
            ->firstOrFail();
    }

    private function tenantUsers(string $tenantId): Collection
    {
        return User::where('tenant_id', $tenantId)->get();
    }

    private function notifyAssignment(User $actor, Atendimento $record): void
    {
        if (! Schema::hasColumn('attendimentos', 'responsible_user_id')) {
            return;
        }

        $responsible = $record->responsibleUser;

        if (! $responsible || $responsible->id === $actor->id) {
            return;
        }

        $message = sprintf('%s atribuiu um atendimento a você: %s', $actor->name, $record->title);

        $this->notifications->notifyUser(
            $actor,
            $responsible,
            'atendimento',
            $message,
            $record->title,
            sprintf('/app/atendimentos/%s', $record->id)
        );
    }

    private function notifyMentions(User $actor, ?string $content, Atendimento $record, Collection $tenantUsers): void
    {
        $this->notifications->notifyMentions(
            $actor,
            $content,
            $tenantUsers,
            fn (User $mentioned) => sprintf('%s mencionou você no atendimento %s.', $actor->name, $record->title),
            'atendimento',
            $record->title,
            sprintf('/app/atendimentos/%s', $record->id)
        );
    }
}
