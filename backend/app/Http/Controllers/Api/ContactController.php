<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ContactController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $contacts = Contact::where('tenant_id', $request->user()->tenant_id)
            ->orderBy('name')
            ->get()
            ->map(fn (Contact $contact) => $this->transform($contact));

        return response()->json($contacts);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $contact = Contact::create([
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
        ]);

        return response()->json($this->transform($contact->fresh()), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $contact = $this->findForTenant($request->user()->tenant_id, $id);

        return response()->json($this->transform($contact->fresh()->load('notes.user'), true));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $contact = $this->findForTenant($request->user()->tenant_id, $id);
        $data = $this->validatePayload($request);

        $contact->update($data);

        return response()->json($this->transform($contact->fresh()->load('notes.user'), true));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $contact = $this->findForTenant($request->user()->tenant_id, $id);
        $contact->delete();

        return response()->json(['message' => 'Contact removed']);
    }

    private function validatePayload(Request $request): array
    {
        $data = $request->validate([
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
        ]);

        return [
            'name' => $data['name'],
            'type' => $data['type'] ?? 'Pessoa Física',
            'cpf' => $data['cpf'] ?? null,
            'email' => $data['email'] ?? null,
            'phone' => $data['phone'] ?? null,
            'address' => $data['address'] ?? null,
            'civil_status' => $data['civil_status'] ?? null,
            'profession' => $data['profession'] ?? null,
            'responsible' => $data['responsible'] ?? null,
            'tags' => $data['tags'] ?? [],
        ];
    }

    private function transform(Contact $contact, bool $withNotes = false): array
    {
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

        if ($withNotes) {
            $contact->loadMissing('notes.user');
            $payload['notes'] = $contact->notes
                ->sortByDesc('created_at')
                ->values()
                ->map(fn ($note) => [
                    'id' => $note->id,
                    'content' => $note->content,
                    'createdAt' => optional($note->created_at)->toIso8601String(),
                    'author' => $note->user?->name,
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
}
