<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Contact;
use App\Models\ContactNote;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class ContactNoteController extends Controller
{
    public function index(Request $request, string $contactId): JsonResponse
    {
        $contact = $this->findContact($request, $contactId);

        $notes = $contact->notes()
            ->with('user')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (ContactNote $note) => $this->transform($note));

        return response()->json($notes);
    }

    public function store(Request $request, string $contactId): JsonResponse
    {
        $contact = $this->findContact($request, $contactId);

        $data = $request->validate([
            'content' => ['required', 'string'],
        ]);

        $note = $contact->notes()->create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'user_id' => $request->user()->id,
            'content' => $data['content'],
        ]);

        $note->load('user');

        return response()->json($this->transform($note), 201);
    }

    public function destroy(Request $request, string $noteId): JsonResponse
    {
        $note = ContactNote::where('tenant_id', $request->user()->tenant_id)
            ->where('id', $noteId)
            ->firstOrFail();

        $note->delete();

        return response()->json(['message' => 'Informação removida']);
    }

    private function findContact(Request $request, string $contactId): Contact
    {
        return Contact::where('tenant_id', $request->user()->tenant_id)
            ->where('id', $contactId)
            ->firstOrFail();
    }

    private function transform(ContactNote $note): array
    {
        return [
            'id' => $note->id,
            'content' => $note->content,
            'createdAt' => optional($note->created_at)->toIso8601String(),
            'author' => $note->user?->name,
        ];
    }
}
