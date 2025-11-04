<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LegalCase;
use App\Models\Task;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class TaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tasks = Task::where('tenant_id', $request->user()->tenant_id)
            ->orderBy('due_date')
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
            'title' => $payload['title'],
            'due_date' => $payload['due_date'],
            'related_case' => $payload['related_case'],
            'assignee' => $payload['assignee'],
            'status' => $payload['status'],
        ]);

        return response()->json($this->transform($task->refresh()), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $task = $this->findForTenant($request->user()->tenant_id, $id);

        return response()->json($this->transform($task->refresh()));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $task = $this->findForTenant($request->user()->tenant_id, $id);

        $payload = $this->validatePayload($request);

        $task->update([
            'case_id' => $payload['case_id'],
            'title' => $payload['title'],
            'due_date' => $payload['due_date'],
            'related_case' => $payload['related_case'],
            'assignee' => $payload['assignee'],
            'status' => $payload['status'],
        ]);

        return response()->json($this->transform($task));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $task = $this->findForTenant($request->user()->tenant_id, $id);
        $task->delete();

        return response()->json(['message' => 'Task removed']);
    }

    private function validatePayload(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'due_date' => ['nullable', 'date'],
            'assignee' => ['required', 'string', 'max:255'],
            'status' => ['required', 'string', 'max:50'],
            'related_case' => ['nullable', 'string', 'max:255'],
            'case_id' => ['nullable', 'uuid'],
        ]);

        $relatedCase = $data['related_case'] ?? null;
        $caseId = $data['case_id'] ?? null;

        if ($caseId) {
            $case = LegalCase::where('tenant_id', $request->user()->tenant_id)
                ->where('id', $caseId)
                ->firstOrFail();
            $relatedCase = $relatedCase ?? $case->title;
        }

        return [
            'case_id' => $caseId,
            'title' => $data['title'],
            'due_date' => $data['due_date'] ? Carbon::parse($data['due_date']) : null,
            'related_case' => $relatedCase,
            'assignee' => $data['assignee'],
            'status' => $data['status'],
        ];
    }

    private function findForTenant(string $tenantId, string $taskId): Task
    {
        return Task::where('tenant_id', $tenantId)
            ->where('id', $taskId)
            ->firstOrFail();
    }

    private function transform(Task $task): array
    {
        return [
            'id' => $task->id,
            'title' => $task->title,
            'dueDate' => optional($task->due_date)->toDateString(),
            'relatedCase' => $task->related_case,
            'assignee' => $task->assignee,
            'status' => $task->status,
        ];
    }
}
