<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class TenantController extends Controller
{
    public function index(): JsonResponse
    {
        $tenants = Tenant::orderBy('name')->get(['id', 'name', 'slug', 'created_at', 'updated_at']);

        return response()->json($tenants);
    }

    public function store(Request $request): JsonResponse
    {
        $this->prepareSlug($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', Rule::unique('tenants', 'slug')],
        ]);

        $tenant = Tenant::create([
            'id' => (string) Str::uuid(),
            'name' => $data['name'],
            'slug' => $data['slug'],
        ]);

        return response()->json($tenant, 201);
    }

    public function update(Request $request, Tenant $tenant): JsonResponse
    {
        $this->prepareSlug($request);

        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'slug' => ['required', 'string', 'max:255', Rule::unique('tenants', 'slug')->ignore($tenant->id)],
        ]);

        $tenant->update([
            'name' => $data['name'],
            'slug' => $data['slug'],
        ]);

        return response()->json($tenant);
    }

    public function destroy(Request $request, Tenant $tenant): JsonResponse
    {
        if ($tenant->id === $request->user()->tenant_id) {
            return response()->json([
                'message' => 'Não é possível excluir o tenant associado ao usuário atual.',
            ], 422);
        }

        $tenant->delete();

        return response()->json(['message' => 'Tenant removido com sucesso.']);
    }

    private function prepareSlug(Request $request): void
    {
        $source = $request->input('slug') ?? $request->input('name', '');
        $normalized = Str::slug(trim((string) $source));

        $request->merge(['slug' => $normalized]);
    }
}
