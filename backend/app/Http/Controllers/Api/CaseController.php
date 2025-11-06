<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\LegalCase;
use App\Models\User;
use App\Services\NotificationService;
use App\Services\ActivityLogger;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CaseController extends Controller
{
    public function __construct(private NotificationService $notifications, private ActivityLogger $activityLogger)
    {
    }

    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $cases = LegalCase::with(['contact', 'responsibleUser'])
            ->where('tenant_id', $tenantId)
            ->orderByDesc('last_update')
            ->get()
            ->map(fn (LegalCase $case) => $this->transform($case));

        return response()->json($cases);
    }

    public function store(Request $request): JsonResponse
    {
        $payload = $this->validatePayload($request);

        $hasResponsibleColumn = Schema::hasColumn('cases', 'responsible_user_id');
        $hasDescriptionColumn = Schema::hasColumn('cases', 'description');
        $hasInternalNotesColumn = Schema::hasColumn('cases', 'internal_notes');

        $attributes = [
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'contact_id' => $payload['contact_id'],
            'title' => $payload['title'],
            'case_number' => $payload['case_number'],
            'client' => $payload['client'],
            'court' => $payload['court'],
            'action' => $payload['action'],
            'status' => $payload['status'],
            'last_update' => $payload['last_update'],
            'parties' => $payload['parties'],
            'value' => $payload['value'],
            'created_date' => $payload['created_date'],
            'distributed_date' => $payload['distributed_date'],
            'responsible' => $payload['responsible'],
        ];

        if ($hasResponsibleColumn && array_key_exists('responsible_user_id', $payload)) {
            $attributes['responsible_user_id'] = $payload['responsible_user_id'];
        }

        if ($hasDescriptionColumn) {
            $attributes['description'] = $payload['description'];
        }

        if ($hasInternalNotesColumn) {
            $attributes['internal_notes'] = $payload['internal_notes'];
        }

        $case = LegalCase::create($attributes);

        $case->refresh()->load(['contact', 'responsibleUser']);

        $tenantUsers = $this->tenantUsers($request->user()->tenant_id);
        $this->notifyCaseAssignment($request->user(), $case);
        $this->notifyCaseMentions($request->user(), $case, $payload, $tenantUsers);

        $this->activityLogger->logAction(
            $request->user(),
            $case,
            'created',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($case), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $case = $this->findForTenant($request->user()->tenant_id, $id)
            ->load(['contact', 'responsibleUser']);

        $this->activityLogger->logAction(
            $request->user(),
            $case,
            'viewed',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($case));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $case = $this->findForTenant($request->user()->tenant_id, $id);
        $original = $case->getOriginal();

        $payload = $this->validatePayload($request, $case->id);
        $hasResponsibleColumn = Schema::hasColumn('cases', 'responsible_user_id');
        $hasDescriptionColumn = Schema::hasColumn('cases', 'description');
        $hasInternalNotesColumn = Schema::hasColumn('cases', 'internal_notes');
        $previousResponsibleId = $case->responsible_user_id;

        $updateAttributes = [
            'contact_id' => $payload['contact_id'],
            'title' => $payload['title'],
            'case_number' => $payload['case_number'],
            'client' => $payload['client'],
            'court' => $payload['court'],
            'action' => $payload['action'],
            'status' => $payload['status'],
            'last_update' => $payload['last_update'],
            'parties' => $payload['parties'],
            'value' => $payload['value'],
            'created_date' => $payload['created_date'],
            'distributed_date' => $payload['distributed_date'],
            'responsible' => $payload['responsible'],
        ];

        if ($hasResponsibleColumn && array_key_exists('responsible_user_id', $payload)) {
            $updateAttributes['responsible_user_id'] = $payload['responsible_user_id'];
        }

        if ($hasDescriptionColumn) {
            $updateAttributes['description'] = $payload['description'];
        }

        if ($hasInternalNotesColumn) {
            $updateAttributes['internal_notes'] = $payload['internal_notes'];
        }

        $case->update($updateAttributes);

        $case->refresh()->load(['contact', 'responsibleUser']);

        $tenantUsers = $this->tenantUsers($request->user()->tenant_id);

        if ($previousResponsibleId !== $case->responsible_user_id) {
            $this->notifyCaseAssignment($request->user(), $case);
        }

        $this->notifyCaseMentions($request->user(), $case, $payload, $tenantUsers);

        $this->activityLogger->logFieldChanges(
            $request->user(),
            $case,
            $original,
            [
                'title' => ['label' => 'título'],
                'status' => ['label' => 'status'],
                'responsible' => ['label' => 'responsável'],
                'case_number' => ['label' => 'número do processo'],
                'last_update' => [
                    'label' => 'última atualização',
                    'format' => fn ($value) => $value ? Carbon::parse($value)->format('d/m/Y') : 'sem data',
                ],
                'description' => ['label' => 'descrição'],
                'internal_notes' => ['label' => 'anotações internas'],
            ],
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        return response()->json($this->transform($case));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $case = $this->findForTenant($request->user()->tenant_id, $id);

        $this->activityLogger->logAction(
            $request->user(),
            $case,
            'deleted',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        $case->delete();

        return response()->json(['message' => 'Case removed']);
    }

    private function validatePayload(Request $request, ?string $caseId = null): array
    {
        $tenantId = $request->user()->tenant_id;

        $hasResponsibleColumn = Schema::hasColumn('cases', 'responsible_user_id');
        $hasDescriptionColumn = Schema::hasColumn('cases', 'description');
        $hasInternalNotesColumn = Schema::hasColumn('cases', 'internal_notes');

        if ($hasResponsibleColumn) {
            $request->merge([
                'responsible_user_id' => $request->input('responsible_user_id') ?? $request->input('responsibleId'),
            ]);
        }

        $rules = [
            'title' => ['required', 'string', 'max:255'],
            'case_number' => ['required', 'string', 'max:255'],
            'client' => ['nullable', 'string', 'max:255'],
            'contact_id' => ['nullable', 'uuid'],
            'new_contact.name' => ['nullable', 'string', 'max:255'],
            'new_contact.cpf' => ['nullable', 'string', 'max:20'],
            'new_contact.phone' => ['nullable', 'string', 'max:255'],
            'new_contact.email' => ['nullable', 'email', 'max:255'],
            'court' => ['required', 'string', 'max:255'],
            'action' => ['required', 'string', 'max:255'],
            'status' => ['required', 'string', 'max:255'],
            'last_update' => ['nullable', 'date'],
            'parties' => ['nullable', 'array'],
            'parties.author' => ['nullable', 'string', 'max:255'],
            'parties.defendant' => ['nullable', 'string', 'max:255'],
            'value' => ['nullable', 'numeric'],
            'created_date' => ['nullable', 'date'],
            'distributed_date' => ['nullable', 'date'],
        ];

        if ($hasResponsibleColumn) {
            $rules['responsible_user_id'] = ['required', 'integer', 'exists:users,id'];
        }

        if ($hasDescriptionColumn) {
            $rules['description'] = ['nullable', 'string'];
        }

        if ($hasInternalNotesColumn) {
            $rules['internal_notes'] = ['nullable', 'string'];
        }

        $data = $request->validate($rules);

        $exists = LegalCase::where('tenant_id', $tenantId)
            ->where('case_number', $data['case_number'])
            ->when($caseId, fn ($query) => $query->where('id', '!=', $caseId))
            ->exists();

        if ($exists) {
            throw ValidationException::withMessages([
                'case_number' => 'O número do processo já está em uso para este cliente.',
            ]);
        }

        $contactId = $data['contact_id'] ?? null;

        if (! $contactId && ! empty($data['new_contact']['name'])) {
            $contact = Contact::create([
                'id' => (string) Str::uuid(),
                'tenant_id' => $tenantId,
                'name' => $data['new_contact']['name'],
                'type' => 'Pessoa Física',
                'cpf' => $data['new_contact']['cpf'] ?? null,
                'phone' => $data['new_contact']['phone'] ?? null,
                'email' => $data['new_contact']['email'] ?? null,
                'tags' => [],
            ]);

            $contactId = $contact->id;
        }

        $clientName = $data['client'] ?? null;

        if ($contactId) {
            $contact = Contact::where('tenant_id', $tenantId)
                ->where('id', $contactId)
                ->firstOrFail();
            $clientName = $contact->name;
        }

        if (! $clientName) {
            throw ValidationException::withMessages([
                'client' => 'Informe um cliente ou selecione um contato existente.',
            ]);
        }

        $responsibleName = $request->user()->name;
        $responsibleUserId = null;

        if ($hasResponsibleColumn) {
            $responsible = User::where('tenant_id', $tenantId)
                ->where('id', $data['responsible_user_id'])
                ->firstOrFail();

            $responsibleName = $responsible->name;
            $responsibleUserId = $responsible->id;
        }

        $description = $hasDescriptionColumn ? ($data['description'] ?? null) : null;
        $internalNotes = $hasInternalNotesColumn ? ($data['internal_notes'] ?? null) : null;

        $payload = [
            'contact_id' => $contactId,
            'title' => $data['title'],
            'case_number' => $data['case_number'],
            'client' => $clientName,
            'court' => $data['court'],
            'action' => $data['action'],
            'status' => $data['status'],
            'last_update' => Carbon::parse($data['last_update'] ?? now()),
            'parties' => $data['parties'] ?? ['author' => null, 'defendant' => null],
            'value' => $data['value'] ?? 0,
            'created_date' => $data['created_date'] ?? now()->toDateString(),
            'distributed_date' => $data['distributed_date'] ?? now()->toDateString(),
            'responsible' => $responsibleName,
        ];

        if ($hasResponsibleColumn) {
            $payload['responsible_user_id'] = $responsibleUserId;
        }

        if ($hasDescriptionColumn) {
            $payload['description'] = $description;
        }

        if ($hasInternalNotesColumn) {
            $payload['internal_notes'] = $internalNotes;
        }

        return $payload;
    }

    private function findForTenant(string $tenantId, string $caseId): LegalCase
    {
        return LegalCase::where('tenant_id', $tenantId)
            ->where('id', $caseId)
            ->firstOrFail();
    }

    private function transform(LegalCase $case): array
    {
        $case->loadMissing(['contact', 'responsibleUser']);

        $hasResponsibleColumn = Schema::hasColumn('cases', 'responsible_user_id');
        $hasDescriptionColumn = Schema::hasColumn('cases', 'description');
        $hasInternalNotesColumn = Schema::hasColumn('cases', 'internal_notes');

        $payload = [
            'id' => $case->id,
            'contactId' => $case->contact_id,
            'title' => $case->title,
            'caseNumber' => $case->case_number,
            'client' => $case->client,
            'court' => $case->court,
            'action' => $case->action,
            'status' => $case->status,
            'lastUpdate' => optional($case->last_update)->toIso8601String(),
            'parties' => [
                'author' => $case->parties['author'] ?? null,
                'defendant' => $case->parties['defendant'] ?? null,
            ],
            'value' => (float) $case->value,
            'createdDate' => optional($case->created_date)->toDateString(),
            'distributedDate' => optional($case->distributed_date)->toDateString(),
            'responsible' => $case->responsible,
            'contact' => $case->contact ? [
                'id' => $case->contact->id,
                'name' => $case->contact->name,
                'email' => $case->contact->email,
                'phone' => $case->contact->phone,
            ] : null,
        ];

        if ($hasResponsibleColumn) {
            $payload['responsibleUserId'] = $case->responsible_user_id;
        }

        if ($hasDescriptionColumn) {
            $payload['description'] = $case->description;
        }

        if ($hasInternalNotesColumn) {
            $payload['internalNotes'] = $case->internal_notes;
        }

        return $payload;
    }

    private function tenantUsers(string $tenantId): Collection
    {
        return User::where('tenant_id', $tenantId)->get();
    }

    private function notifyCaseAssignment(User $actor, LegalCase $case): void
    {
        if (! Schema::hasColumn('cases', 'responsible_user_id')) {
            return;
        }

        $responsible = $case->responsibleUser;

        if (! $responsible || $responsible->id === $actor->id) {
            return;
        }

        $message = sprintf('%s atribuiu o processo %s a você.', $actor->name, $case->title);

        $this->notifications->notifyUser(
            $actor,
            $responsible,
            'processo',
            $message,
            $case->title,
            sprintf('/app/processos/%s', $case->id)
        );
    }

    private function notifyCaseMentions(User $actor, LegalCase $case, array $payload, Collection $tenantUsers): void
    {
        $content = trim(($payload['description'] ?? '')."\n".($payload['internal_notes'] ?? ''));

        if ($content === '') {
            return;
        }

        $this->notifications->notifyMentions(
            $actor,
            $content,
            $tenantUsers,
            fn (User $mentioned) => sprintf('%s mencionou você no processo %s.', $actor->name, $case->title),
            'processo',
            $case->title,
            sprintf('/app/processos/%s', $case->id)
        );
    }
}
