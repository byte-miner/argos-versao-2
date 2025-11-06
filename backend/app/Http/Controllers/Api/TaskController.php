<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Atendimento;
use App\Models\Contact;
use App\Models\LegalCase;
use App\Models\Task;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class TaskController extends Controller
{
    public function __construct(private NotificationService $notifications, private ActivityLogger $activityLogger)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $hasPublicColumn = Schema::hasColumn('tasks', 'is_public');

        $query = Task::with(['legalCase', 'contact', 'atendimento', 'assigneeUser'])
            ->where('tenant_id', $request->user()->tenant_id);

        if ($hasPublicColumn) {
            $query->where(function ($builder) use ($request) {
                $builder
                    ->where('assignee_id', $request->user()->id)
                    ->orWhere('is_public', true);
            });
        } else {
            $query->where('assignee_id', $request->user()->id);
        }

        if ($request->filled('case_id')) {
            $query->where('case_id', $request->query('case_id'));
        }

        if ($request->filled('contact_id')) {
            $query->where('contact_id', $request->query('contact_id'));
        }

        if ($request->filled('atendimento_id')) {
            $query->where('atendimento_id', $request->query('atendimento_id'));
        }

        if ($request->filled('status')) {
            $statuses = $request->query('status');
            $statuses = is_array($statuses) ? $statuses : explode(',', (string) $statuses);
            $query->whereIn('status', array_filter($statuses));
        }

        $tasks = $query
            ->orderBy('due_date')
            ->orderBy('created_at')
            ->get()
            ->map(fn (Task $task) => $this->transform($task));

        return response()->json($tasks);
    }

    public function store(Request $request): JsonResponse
    {
        $payload = $this->validatePayload($request);

        $task = Task::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'case_id' => $payload['case_id'],
            'contact_id' => $payload['contact_id'],
            'atendimento_id' => $payload['atendimento_id'],
            'title' => $payload['title'],
            'due_date' => $payload['due_date'],
            'related_case' => $payload['related_case'],
            'assignee_id' => $payload['assignee_id'],
            'assignee' => $payload['assignee'],
            'status' => $payload['status'],
            'notes' => $payload['notes'],
            ...(
                Schema::hasColumn('tasks', 'is_public')
                    ? ['is_public' => $payload['is_public']]
                    : []
            ),
        ]);

        $task->refresh()->load(['legalCase', 'contact', 'atendimento', 'assigneeUser']);

        $tenantUsers = $this->tenantUsers($request->user()->tenant_id);

        $this->notifyTaskAssignment($request->user(), $task);
        $this->notifyTaskMentions($request->user(), $payload['notes'] ?? null, $task, $tenantUsers);
        $this->notifyTaskPublicVisibility($request->user(), $task, true);

        $this->activityLogger->logAction(
            $request->user(),
            $task,
            'created',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($task), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $task = $this->findForUser($request->user(), $id)
            ->load(['legalCase', 'contact', 'atendimento', 'assigneeUser']);

        $this->activityLogger->logAction(
            $request->user(),
            $task,
            'viewed',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($task));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $task = $this->findForUser($request->user(), $id);
        $original = $task->getOriginal();

        $payload = $this->validatePayload($request);
        $previousAssigneeId = $task->assignee_id;

        $task->update([
            'case_id' => $payload['case_id'],
            'contact_id' => $payload['contact_id'],
            'atendimento_id' => $payload['atendimento_id'],
            'title' => $payload['title'],
            'due_date' => $payload['due_date'],
            'related_case' => $payload['related_case'],
            'assignee_id' => $payload['assignee_id'],
            'assignee' => $payload['assignee'],
            'status' => $payload['status'],
            'notes' => $payload['notes'],
            ...(
                Schema::hasColumn('tasks', 'is_public')
                    ? ['is_public' => $payload['is_public']]
                    : []
            ),
        ]);

        $task->load(['legalCase', 'contact', 'atendimento', 'assigneeUser']);
        $tenantUsers = $this->tenantUsers($request->user()->tenant_id);

        if ($previousAssigneeId !== $task->assignee_id) {
            $this->notifyTaskAssignment($request->user(), $task, $previousAssigneeId);
        }

        $this->notifyTaskMentions($request->user(), $payload['notes'] ?? null, $task, $tenantUsers);
        if (Schema::hasColumn('tasks', 'is_public')) {
            $previousPublic = (bool) ($original['is_public'] ?? false);
            $this->notifyTaskPublicVisibility($request->user(), $task, false, $previousPublic);
        }

        $this->activityLogger->logFieldChanges(
            $request->user(),
            $task,
            $original,
            array_merge(
                [
                    'title' => ['label' => 'título'],
                    'due_date' => [
                        'label' => 'data de vencimento',
                        'format' => fn ($value) => $value ? Carbon::parse($value)->format('d/m/Y') : 'sem data',
                    ],
                    'status' => ['label' => 'status'],
                    'assignee' => ['label' => 'responsável'],
                    'notes' => ['label' => 'descrição'],
                ],
                Schema::hasColumn('tasks', 'is_public')
                    ? [
                        'is_public' => [
                            'label' => 'visibilidade',
                            'format' => fn ($value) => $value ? 'pública' : 'restrita',
                        ],
                    ]
                    : []
            ),
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($task));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $task = $this->findForUser($request->user(), $id);

        $this->activityLogger->logAction(
            $request->user(),
            $task,
            'deleted',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        $task->delete();

        return response()->json(['message' => 'Task removed']);
    }

    private function validatePayload(Request $request): array
    {
        $request->merge([
            'assignee_id' => $request->input('assignee_id') ?? $request->input('assigneeId'),
        ]);

        $hasPublicColumn = Schema::hasColumn('tasks', 'is_public');

        $rules = [
            'title' => ['required', 'string', 'max:255'],
            'due_date' => ['nullable', 'date'],
            'status' => ['required', 'string', 'max:50'],
            'related_case' => ['nullable', 'string', 'max:255'],
            'case_id' => ['nullable', 'uuid'],
            'contact_id' => ['nullable', 'uuid'],
            'atendimento_id' => ['nullable', 'uuid'],
            'assignee_id' => ['required', 'integer'],
            'notes' => ['nullable', 'string'],
        ];

        if ($hasPublicColumn) {
            $rules['is_public'] = ['nullable', 'boolean'];
        }

        $data = $request->validate($rules);

        $relatedCase = $data['related_case'] ?? null;
        $caseId = $data['case_id'] ?? null;
        $contactId = $data['contact_id'] ?? null;
        $atendimentoId = $data['atendimento_id'] ?? null;
        $assigneeId = (int) $data['assignee_id'];

        $assignee = User::where('tenant_id', $request->user()->tenant_id)
            ->where('id', $assigneeId)
            ->firstOrFail();

        if ($caseId) {
            $case = LegalCase::where('tenant_id', $request->user()->tenant_id)
                ->where('id', $caseId)
                ->firstOrFail();
            $relatedCase = $relatedCase ?? $case->title;
        }

        if ($contactId) {
            $contact = Contact::where('tenant_id', $request->user()->tenant_id)
                ->where('id', $contactId)
                ->firstOrFail();
            $relatedCase = $relatedCase ?? $contact->name;
        }

        if ($atendimentoId) {
            $atendimento = Atendimento::where('tenant_id', $request->user()->tenant_id)
                ->where('id', $atendimentoId)
                ->firstOrFail();
            $relatedCase = $relatedCase ?? $atendimento->title;
        }

        $relatedCase ??= 'Sem vínculo';

        return [
            'case_id' => $caseId,
            'contact_id' => $contactId,
            'atendimento_id' => $atendimentoId,
            'title' => $data['title'],
            'due_date' => $data['due_date'] ? Carbon::parse($data['due_date']) : null,
            'related_case' => $relatedCase,
            'assignee_id' => $assignee->id,
            'assignee' => $assignee->name,
            'status' => $data['status'],
            'notes' => $data['notes'] ?? null,
            'is_public' => $hasPublicColumn ? (bool) ($data['is_public'] ?? false) : false,
        ];
    }

    private function findForUser(User $user, string $taskId): Task
    {
        $hasPublicColumn = Schema::hasColumn('tasks', 'is_public');

        $builder = Task::with(['legalCase', 'contact', 'atendimento', 'assigneeUser'])
            ->where('tenant_id', $user->tenant_id);

        if ($hasPublicColumn) {
            $builder->where(function ($query) use ($user) {
                $query
                    ->where('assignee_id', $user->id)
                    ->orWhere('is_public', true);
            });
        } else {
            $builder->where('assignee_id', $user->id);
        }

        return $builder
            ->where('id', $taskId)
            ->firstOrFail();
    }

    private function transform(Task $task): array
    {
        $hasPublicColumn = Schema::hasColumn('tasks', 'is_public');

        return [
            'id' => $task->id,
            'caseId' => $task->case_id,
            'contactId' => $task->contact_id,
            'atendimentoId' => $task->atendimento_id,
            'title' => $task->title,
            'dueDate' => optional($task->due_date)->toDateString(),
            'relatedCase' => $task->related_case,
            'assigneeId' => $task->assignee_id,
            'assignee' => $task->assigneeUser?->name ?? $task->assignee,
            'status' => $task->status,
            'notes' => $task->notes,
            'isPublic' => $hasPublicColumn ? (bool) $task->is_public : false,
            'case' => $task->legalCase ? [
                'id' => $task->legalCase->id,
                'title' => $task->legalCase->title,
                'caseNumber' => $task->legalCase->case_number,
                'client' => $task->legalCase->client,
                'status' => $task->legalCase->status,
            ] : null,
            'contact' => $task->contact ? [
                'id' => $task->contact->id,
                'name' => $task->contact->name,
                'email' => $task->contact->email,
                'phone' => $task->contact->phone,
                'type' => $task->contact->type,
            ] : null,
            'atendimento' => $task->atendimento ? [
                'id' => $task->atendimento->id,
                'title' => $task->atendimento->title,
                'client' => $task->atendimento->client,
                'status' => $task->atendimento->status,
                'responsible' => $task->atendimento->responsible,
            ] : null,
        ];
    }

    private function tenantUsers(string $tenantId): Collection
    {
        return User::where('tenant_id', $tenantId)->get();
    }

    private function notifyTaskAssignment(User $actor, Task $task, ?int $previousAssigneeId = null): void
    {
        $assignee = $task->assigneeUser;

        if (! $assignee || $assignee->id === $actor->id || ($previousAssigneeId !== null && $previousAssigneeId === $assignee->id)) {
            return;
        }

        $message = sprintf('%s atribuiu uma tarefa a você: %s', $actor->name, $task->title);

        $this->notifications->notifyUser(
            $actor,
            $assignee,
            'tarefa',
            $message,
            $task->related_case,
            sprintf('/app/tarefas/%s', $task->id)
        );
    }

    private function notifyTaskMentions(User $actor, ?string $content, Task $task, Collection $tenantUsers): void
    {
        $this->notifications->notifyMentions(
            $actor,
            $content,
            $tenantUsers,
            fn (User $mentioned) => sprintf('%s mencionou você na tarefa %s', $actor->name, $task->title),
            'tarefa',
            $task->related_case,
            sprintf('/app/tarefas/%s', $task->id)
        );
    }

    private function notifyTaskPublicVisibility(User $actor, Task $task, bool $isNew, bool $wasPublicBefore = false): void
    {
        if (! Schema::hasColumn('tasks', 'is_public') || ! $task->is_public) {
            return;
        }

        if (! $isNew && $wasPublicBefore) {
            return;
        }

        $users = $this->tenantUsers($actor->tenant_id)
            ->filter(fn (User $user) => $user->id !== $actor->id && $user->id !== ($task->assignee_id ?? 0));

        $message = $isNew
            ? sprintf('%s criou uma tarefa pública: %s', $actor->name, $task->title)
            : sprintf('%s tornou a tarefa %s pública.', $actor->name, $task->title);

        foreach ($users as $user) {
            $this->notifications->notifyUser(
                $actor,
                $user,
                'tarefa',
                $message,
                $task->related_case,
                sprintf('/app/tarefas/%s', $task->id)
            );
        }
    }
}
