<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\FinancialTransaction;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class FinancialTransactionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $transactions = FinancialTransaction::where('tenant_id', $request->user()->tenant_id)
            ->orderByDesc('date')
            ->get()
            ->map(fn (FinancialTransaction $transaction) => $this->transform($transaction));

        return response()->json($transactions);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $transaction = FinancialTransaction::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'date' => $data['date'],
            'type' => $data['type'],
            'description' => $data['description'],
            'category' => $data['category'],
            'value' => $data['value'],
            'status' => $data['status'],
        ]);

        return response()->json($this->transform($transaction->refresh()), 201);
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $transaction = $this->findForTenant($request->user()->tenant_id, $id);

        return response()->json($this->transform($transaction->refresh()));
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $transaction = $this->findForTenant($request->user()->tenant_id, $id);
        $data = $this->validatePayload($request);

        $transaction->update($data);

        return response()->json($this->transform($transaction));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $transaction = $this->findForTenant($request->user()->tenant_id, $id);
        $transaction->delete();

        return response()->json(['message' => 'Transaction removed']);
    }

    private function validatePayload(Request $request): array
    {
        $data = $request->validate([
            'date' => ['required', 'date'],
            'type' => ['required', 'in:Receita,Despesa'],
            'description' => ['required', 'string'],
            'category' => ['required', 'string', 'max:255'],
            'value' => ['required', 'numeric'],
            'status' => ['required', 'in:Pago,Pendente,Atrasado'],
        ]);

        $data['date'] = Carbon::parse($data['date']);

        return $data;
    }

    private function transform(FinancialTransaction $transaction): array
    {
        return [
            'id' => $transaction->id,
            'date' => $transaction->date->toDateString(),
            'type' => $transaction->type,
            'description' => $transaction->description,
            'category' => $transaction->category,
            'value' => (float) $transaction->value,
            'status' => $transaction->status,
        ];
    }

    private function findForTenant(string $tenantId, string $id): FinancialTransaction
    {
        return FinancialTransaction::where('tenant_id', $tenantId)
            ->where('id', $id)
            ->firstOrFail();
    }
}
