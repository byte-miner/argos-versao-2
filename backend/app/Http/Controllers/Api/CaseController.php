<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\LegalCase;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class CaseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $tenantId = $request->user()->tenant_id;

        $cases = LegalCase::with('contact')
            ->where('tenant_id', $tenantId)
            ->orderByDesc('last_update')
            ->get()
            ->map(fn (LegalCase $case) => $this->transform($case));

        return response()->json($cases);
    }

    public function store(Request $request): JsonResponse
    {
        $payload = $this->validatePayload($request);

        $case = LegalCase::create([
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
        ]);

        return response()->json($this->transform($case->fresh('contact')), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $case = $this->findForTenant($request->user()->tenant_id, $id)->load('contact');

        return response()->json($this->transform($case));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $case = $this->findForTenant($request->user()->tenant_id, $id);

        $payload = $this->validatePayload($request, $case->id);

        $case->update([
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
        ]);

        return response()->json($this->transform($case->fresh('contact')));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $case = $this->findForTenant($request->user()->tenant_id, $id);
        $case->delete();

        return response()->json(['message' => 'Case removed']);
    }

    private function validatePayload(Request $request, ?string $caseId = null): array
    {
        $tenantId = $request->user()->tenant_id;

        $data = $request->validate([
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
            'responsible' => ['required', 'string', 'max:255'],
        ]);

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

        return [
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
            'responsible' => $data['responsible'],
        ];
    }

    private function findForTenant(string $tenantId, string $caseId): LegalCase
    {
        return LegalCase::where('tenant_id', $tenantId)
            ->where('id', $caseId)
            ->firstOrFail();
    }

    private function transform(LegalCase $case): array
    {
        $contact = $case->relationLoaded('contact') ? $case->contact : $case->contact()->first();

        return [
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
            'contact' => $contact ? [
                'id' => $contact->id,
                'name' => $contact->name,
                'email' => $contact->email,
                'phone' => $contact->phone,
            ] : null,
        ];
    }
}
