<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

class ContactController extends Controller
{
    public function __construct(private NotificationService $notifications, private ActivityLogger $activityLogger)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $contacts = Contact::with('responsibleUser')
            ->where('tenant_id', $request->user()->tenant_id)
            ->orderBy('name')
            ->get()
            ->map(fn (Contact $contact) => $this->transform($contact));

        return response()->json($contacts);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $attributes = [
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'name' => $data['name'],
            'type' => $data['type'],
            'cpf' => $data['cpf'],
            'email' => $data['email'],
            'phone' => $data['phone'],
            'address' => $data['address'],
            'civil_status' => $data['civil_status'],
            'profession' => $data['profession'],
            'responsible' => $data['responsible'] ?? $request->user()->name,
            'tags' => $data['tags'],
        ];

        if (array_key_exists('responsible_user_id', $data)) {
            $attributes['responsible_user_id'] = $data['responsible_user_id'];
        }

        $contact = Contact::create($attributes);

        $contact->refresh()->load(['notes.user', 'attendimentos.tasks', 'tasks', 'responsibleUser']);

        if (array_key_exists('responsible_user_id', $data) && $data['responsible_user_id'] && $data['responsible_user_id'] !== $request->user()->id) {
            $responsible = $contact->responsibleUser;
            if ($responsible) {
                $message = sprintf('%s atribuiu o contato %s a você.', $request->user()->name, $contact->name);
                $this->notifications->notifyUser(
                    $request->user(),
                    $responsible,
                    'contato',
                    $message,
                    $contact->name,
                    sprintf('/app/contatos/%s', $contact->id)
                );
            }
        }

        $this->activityLogger->logAction(
            $request->user(),
            $contact,
            'created',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($contact, true), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $contact = $this->findForTenant($request->user()->tenant_id, $id)
            ->load(['notes.user', 'attendimentos.tasks', 'tasks', 'responsibleUser']);

        $this->activityLogger->logAction(
            $request->user(),
            $contact,
            'viewed',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($contact, true));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $contact = $this->findForTenant($request->user()->tenant_id, $id);
        $original = $contact->getOriginal();
        $data = $this->validatePayload($request);
        $previousResponsibleId = $contact->responsible_user_id;

        $updateAttributes = [
            'name' => $data['name'],
            'type' => $data['type'],
            'cpf' => $data['cpf'],
            'email' => $data['email'],
            'phone' => $data['phone'],
            'address' => $data['address'],
            'civil_status' => $data['civil_status'],
            'profession' => $data['profession'],
            'responsible' => $data['responsible'] ?? $request->user()->name,
            'tags' => $data['tags'],
        ];

        if (array_key_exists('responsible_user_id', $data)) {
            $updateAttributes['responsible_user_id'] = $data['responsible_user_id'];
        }

        $contact->update($updateAttributes);
        $contact->refresh()->load(['notes.user', 'attendimentos.tasks', 'tasks', 'responsibleUser']);

        if (Schema::hasColumn('contacts', 'responsible_user_id') && $previousResponsibleId !== $contact->responsible_user_id && $contact->responsible_user_id) {
            $responsible = $contact->responsibleUser;
            if ($responsible && $responsible->id !== $request->user()->id) {
                $message = sprintf('%s atribuiu o contato %s a você.', $request->user()->name, $contact->name);
                $this->notifications->notifyUser(
                    $request->user(),
                    $responsible,
                    'contato',
                    $message,
                    $contact->name,
                    sprintf('/app/contatos/%s', $contact->id)
                );
            }
        }

        $this->activityLogger->logFieldChanges(
            $request->user(),
            $contact,
            $original,
            [
                'name' => ['label' => 'nome'],
                'email' => ['label' => 'e-mail'],
                'phone' => ['label' => 'telefone'],
                'address' => ['label' => 'endereço'],
                'responsible' => ['label' => 'responsável'],
            ],
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($contact, true));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $contact = $this->findForTenant($request->user()->tenant_id, $id);

        $this->activityLogger->logAction(
            $request->user(),
            $contact,
            'deleted',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        $contact->delete();

        return response()->json(['message' => 'Contact removed']);
    }

    private function validatePayload(Request $request): array
    {
        $hasResponsibleColumn = Schema::hasColumn('contacts', 'responsible_user_id');

        $request->merge([
            'responsible_user_id' => $request->input('responsible_user_id') ?? $request->input('responsibleId'),
        ]);

        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'type' => ['nullable', 'in:Pessoa Física,Pessoa Jurídica'],
            'cpf' => ['nullable', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:255'],
            'phone' => ['nullable', 'string', 'max:255'],
            'address' => ['nullable', 'string', 'max:255'],
            'civil_status' => ['nullable', 'string', 'max:100'],
            'profession' => ['nullable', 'string', 'max:150'],
            'responsible' => ['nullable', 'string', 'max:255'],
            'tags' => ['nullable', 'array'],
            'tags.*' => ['string', 'max:50'],
        ];

        if ($hasResponsibleColumn) {
            $rules['responsible_user_id'] = ['nullable', 'integer', 'exists:users,id'];
        }

        $data = $request->validate($rules);

        $responsible = null;

        if ($hasResponsibleColumn && ! empty($data['responsible_user_id'])) {
            $responsible = User::where('tenant_id', $request->user()->tenant_id)
                ->where('id', $data['responsible_user_id'])
                ->firstOrFail();
        }

        $payload = [
            'name' => $data['name'],
            'type' => $data['type'] ?? 'Pessoa Física',
            'cpf' => $data['cpf'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'address' => $data['address'] ?? null,
            'civil_status' => $data['civil_status'] ?? null,
            'profession' => $data['profession'] ?? null,
            'responsible' => $responsible?->name ?? ($data['responsible'] ?? $request->user()->name),
            'tags' => $data['tags'] ?? [],
        ];

        if ($hasResponsibleColumn && $responsible) {
            $payload['responsible_user_id'] = $responsible->id;
        }

        return $payload;
    }

    private function transform(Contact $contact, bool $withRelations = false): array
    {
        $contact->loadMissing(['responsibleUser']);

        $hasResponsibleColumn = Schema::hasColumn('contacts', 'responsible_user_id');

        $payload = [
            'id' => $contact->id,
            'name' => $contact->name,
            'type' => $contact->type,
            'cpf' => $contact->cpf,
            'email' => $contact->email,
            'phone' => $contact->phone,
            'address' => $contact->address,
            'civilStatus' => $contact->civil_status,
            'profession' => $contact->profession,
            'responsible' => $contact->responsible,
            'tags' => $contact->tags ?? [],
        ];

        if ($hasResponsibleColumn) {
            $payload['responsibleUserId'] = $contact->responsible_user_id;
        }

        if ($withRelations) {
            $hasPublicColumn = Schema::hasColumn('tasks', 'is_public');
            $contact->loadMissing(['notes.user', 'attendimentos.tasks', 'tasks']);
            $payload['notes'] = $contact->notes
                ->sortByDesc('created_at')
                ->values()
                ->map(fn ($note) => [
                    'id' => $note->id,
                    'content' => $note->content,
                    'createdAt' => optional($note->created_at)->toIso8601String(),
                    'author' => $note->user?->name,
                ]);

            $payload['attendimentos'] = $contact->attendimentos
                ->sortByDesc('start_date')
                ->values()
                ->map(fn ($attendance) => [
                    'id' => $attendance->id,
                    'title' => $attendance->title,
                    'channel' => $attendance->channel,
                    'status' => $attendance->status,
                    'startDate' => optional($attendance->start_date)->toDateString(),
                    'responsible' => $attendance->responsible,
                    'notes' => $attendance->notes,
                    'tasks' => $attendance->tasks
                        ->map(fn ($task) => [
                            'id' => $task->id,
                            'title' => $task->title,
                            'status' => $task->status,
                            'dueDate' => optional($task->due_date)->toDateString(),
                            'isPublic' => $hasPublicColumn ? (bool) $task->is_public : false,
                        ]),
                ]);

            $payload['tasks'] = $contact->tasks
                ->sortByDesc(fn ($task) => optional($task->due_date)?->timestamp ?? 0)
                ->values()
                ->map(fn ($task) => [
                    'id' => $task->id,
                    'title' => $task->title,
                    'status' => $task->status,
                    'dueDate' => optional($task->due_date)->toDateString(),
                    'assignee' => $task->assignee,
                    'isPublic' => $hasPublicColumn ? (bool) $task->is_public : false,
                ]);
        }

        return $payload;
    }

    private function findForTenant(string $tenantId, string $contactId): Contact
    {
        return Contact::where('tenant_id', $tenantId)
            ->where('id', $contactId)
            ->firstOrFail();
    }

    private function tenantUsers(string $tenantId): Collection
    {
        return User::where('tenant_id', $tenantId)->get();
    }
}
