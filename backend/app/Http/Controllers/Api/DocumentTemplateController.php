<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DocumentTemplate;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class DocumentTemplateController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $templates = DocumentTemplate::where('tenant_id', $request->user()->tenant_id)
            ->orderBy('title')
            ->get()
            ->map(fn (DocumentTemplate $template) => $this->transform($template));

        return response()->json($templates);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $template = DocumentTemplate::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'title' => $data['title'],
            'category' => $data['category'],
            'description' => $data['description'],
            'last_updated_at' => $data['last_updated_at'],
        ]);

        return response()->json($this->transform($template->refresh()), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $template = $this->findForTenant($request->user()->tenant_id, $id);

        return response()->json($this->transform($template));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $template = $this->findForTenant($request->user()->tenant_id, $id);
        $data = $this->validatePayload($request);

        $template->update($data);

        return response()->json($this->transform($template->refresh()));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $template = $this->findForTenant($request->user()->tenant_id, $id);
        $template->delete();

        return response()->json(['message' => 'Template removed']);
    }

    private function validatePayload(Request $request): array
    {
        $data = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'category' => ['required', 'in:Contrato,Procuração,Notificação,Petição,Declaração'],
            'description' => ['nullable', 'string'],
            'last_updated_at' => ['nullable', 'date'],
        ]);

        return [
            'title' => $data['title'],
            'category' => $data['category'],
            'description' => $data['description'] ?? null,
            'last_updated_at' => isset($data['last_updated_at']) ? Carbon::parse($data['last_updated_at']) : now(),
        ];
    }

    private function transform(DocumentTemplate $template): array
    {
        return [
            'id' => $template->id,
            'title' => $template->title,
            'category' => $template->category,
            'description' => $template->description,
            'lastUpdated' => optional($template->last_updated_at)->toIso8601String(),
        ];
    }

    private function findForTenant(string $tenantId, string $id): DocumentTemplate
    {
        return DocumentTemplate::where('tenant_id', $tenantId)
            ->where('id', $id)
            ->firstOrFail();
    }
}
