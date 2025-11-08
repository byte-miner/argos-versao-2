<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\TaskAccessRequest;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\TaskAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TaskAccessRequestController extends Controller
{
    public function __construct(
        private TaskAccessService $taskAccess,
        private NotificationService $notifications,
    ) {
    }

    public function status(Request $request, string $taskId): JsonResponse
    {
        $user = $request->user();
        $task = $this->findTaskWithinTenant($user, $taskId);

        if ($this->taskAccess->userCanAccessTask($user, $task)) {
            return response()->json(['status' => TaskAccessRequest::STATUS_APPROVED]);
        }

        $latestRequest = $this->latestRequestForUser($task, $user);

        return response()->json([
            'status' => $latestRequest?->status ?? 'not_requested',
        ]);
    }

    public function index(Request $request, string $taskId): JsonResponse
    {
        $user = $request->user();
        $task = $this->findTaskWithinTenant($user, $taskId);
        $this->ensureCanManageAccess($user, $task);

        $requests = TaskAccessRequest::with('requester')
            ->where('tenant_id', $user->tenant_id)
            ->where('task_id', $task->id)
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (TaskAccessRequest $accessRequest) => $this->transformAccessRequest($accessRequest));

        return response()->json($requests);
    }

    public function store(Request $request, string $taskId): JsonResponse
    {
        $user = $request->user();
        $task = $this->findTaskWithinTenant($user, $taskId);

        if ($this->taskAccess->userCanAccessTask($user, $task)) {
            return response()->json([
                'status' => TaskAccessRequest::STATUS_APPROVED,
                'message' => 'Você já possui acesso a esta tarefa.',
            ]);
        }

        $payload = $request->validate([
            'justification' => ['nullable', 'string', 'max:2000'],
        ]);

        $existingPending = TaskAccessRequest::where('tenant_id', $user->tenant_id)
            ->where('task_id', $task->id)
            ->where('requester_id', $user->id)
            ->where('status', TaskAccessRequest::STATUS_PENDING)
            ->first();

        if ($existingPending) {
            return response()->json([
                'status' => TaskAccessRequest::STATUS_PENDING,
                'message' => 'Já existe uma solicitação pendente para esta tarefa.',
            ]);
        }

        $accessRequest = TaskAccessRequest::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $user->tenant_id,
            'task_id' => $task->id,
            'requester_id' => $user->id,
            'status' => TaskAccessRequest::STATUS_PENDING,
            'justification' => $payload['justification'] ?? null,
        ])->fresh(['requester']);

        $this->notifyRequestSubmission($user, $task);

        return response()->json($this->transformAccessRequest($accessRequest), 201);
    }

    public function decide(Request $request, string $taskId, string $accessRequestId, string $decision): JsonResponse
    {
        $decision = strtolower($decision);

        if (! in_array($decision, ['approve', 'deny'], true)) {
            abort(404);
        }

        $user = $request->user();
        $task = $this->findTaskWithinTenant($user, $taskId);
        $this->ensureCanManageAccess($user, $task);

        $accessRequest = TaskAccessRequest::with('requester')
            ->where('tenant_id', $user->tenant_id)
            ->where('task_id', $task->id)
            ->where('id', $accessRequestId)
            ->first();

        if (! $accessRequest) {
            abort(404, 'Solicitação de acesso não encontrada.');
        }

        if ($accessRequest->status !== TaskAccessRequest::STATUS_PENDING) {
            return response()->json([
                'message' => 'Esta solicitação já foi analisada.',
            ], 422);
        }

        $newStatus = $decision === 'approve'
            ? TaskAccessRequest::STATUS_APPROVED
            : TaskAccessRequest::STATUS_DENIED;

        $accessRequest->forceFill([
            'status' => $newStatus,
            'reviewer_id' => $user->id,
            'decided_at' => now(),
        ])->save();

        $accessRequest->refresh()->load('requester', 'reviewer');

        $this->notifyDecision($user, $accessRequest, $task);

        return response()->json($this->transformAccessRequest($accessRequest));
    }

    private function findTaskWithinTenant(User $user, string $taskId): Task
    {
        $task = Task::with('assigneeUser')
            ->where('tenant_id', $user->tenant_id)
            ->where('id', $taskId)
            ->first();

        if (! $task) {
            abort(404, 'Tarefa não encontrada.');
        }

        return $task;
    }

    private function latestRequestForUser(Task $task, User $user): ?TaskAccessRequest
    {
        return TaskAccessRequest::where('tenant_id', $user->tenant_id)
            ->where('task_id', $task->id)
            ->where('requester_id', $user->id)
            ->orderByDesc('created_at')
            ->first();
    }

    private function ensureCanManageAccess(User $user, Task $task): void
    {
        if (! $this->taskAccess->userCanManageAccess($user, $task)) {
            abort(403, 'Apenas o responsável pela tarefa ou um administrador pode gerenciar o acesso.');
        }
    }

    private function transformAccessRequest(TaskAccessRequest $accessRequest): array
    {
        return [
            'id' => $accessRequest->id,
            'status' => $accessRequest->status,
            'justification' => $accessRequest->justification,
            'requestedAt' => optional($accessRequest->created_at)->toIso8601String(),
            'requester' => [
                'id' => $accessRequest->requester?->id,
                'name' => $accessRequest->requester?->name,
                'email' => $accessRequest->requester?->email,
            ],
            'decidedAt' => optional($accessRequest->decided_at)->toIso8601String(),
            'reviewerId' => $accessRequest->reviewer_id,
        ];
    }

    private function notifyRequestSubmission(User $requester, Task $task): void
    {
        $task->loadMissing('assigneeUser');
        $recipients = collect();
        $assignee = $task->assigneeUser;

        if ($assignee && $assignee->id !== $requester->id) {
            $recipients->push($assignee);
        }

        $admins = User::where('tenant_id', $task->tenant_id)
            ->where('role', User::ROLE_ADMIN)
            ->get()
            ->filter(fn (User $admin) => $admin->id !== $requester->id);

        $recipients = $recipients
            ->merge($admins)
            ->unique('id');

        $message = sprintf('%s solicitou acesso à tarefa %s.', $requester->name, $task->title);
        $actionUrl = sprintf('/app/tarefas/%s', $task->id);

        foreach ($recipients as $recipient) {
            $this->notifications->notifyUser(
                $requester,
                $recipient,
                'tarefa',
                $message,
                $task->related_case,
                $actionUrl
            );
        }
    }

    private function notifyDecision(User $reviewer, TaskAccessRequest $accessRequest, Task $task): void
    {
        $requester = $accessRequest->requester;

        if (! $requester) {
            return;
        }

        $message = $accessRequest->status === TaskAccessRequest::STATUS_APPROVED
            ? sprintf('%s concedeu seu acesso à tarefa %s.', $reviewer->name, $task->title)
            : sprintf('%s negou seu acesso à tarefa %s.', $reviewer->name, $task->title);

        $this->notifications->notifyUser(
            $reviewer,
            $requester,
            'tarefa',
            $message,
            $task->related_case,
            sprintf('/app/tarefas/%s', $task->id)
        );
    }
}
