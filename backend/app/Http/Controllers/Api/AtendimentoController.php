<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Atendimento;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AtendimentoController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $records = Atendimento::where('tenant_id', $request->user()->tenant_id)
            ->orderByDesc('start_date')
            ->get()
            ->map(fn (Atendimento $atendimento) => $this->transform($atendimento));

        return response()->json($records);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $record = Atendimento::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'title' => $data['title'],
            'client' => $data['client'],
            'responsible' => $data['responsible'],
            'status' => $data['status'],
            'start_date' => $data['start_date'],
            'value' => $data['value'],
        ]);

        return response()->json($this->transform($record->refresh()), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $record = $this->findForTenant($request->user()->tenant_id, $id);

        return response()->json($this->transform($record));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $record = $this->findForTenant($request->user()->tenant_id, $id);
        $data = $this->validatePayload($request);
        $record->update($data);

        return response()->json($this->transform($record->refresh()));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $record = $this->findForTenant($request->user()->tenant_id, $id);
        $record->delete();

        return response()->json(['message' => 'Atendimento removed']);
    }

    private function validatePayload(Request $request): array
    {
        return $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'client' => ['required', 'string', 'max:255'],
            'responsible' => ['required', 'string', 'max:255'],
            'status' => ['required', 'in:Em andamento,Concluído,Cancelado'],
            'start_date' => ['required', 'date'],
            'value' => ['required', 'numeric'],
        ]);
    }

    private function transform(Atendimento $record): array
    {
        return [
            'id' => $record->id,
            'title' => $record->title,
            'client' => $record->client,
            'responsible' => $record->responsible,
            'status' => $record->status,
            'startDate' => $record->start_date->toDateString(),
            'value' => (float) $record->value,
        ];
    }

    private function findForTenant(string $tenantId, string $id): Atendimento
    {
        return Atendimento::where('tenant_id', $tenantId)
            ->where('id', $id)
            ->firstOrFail();
    }
}
