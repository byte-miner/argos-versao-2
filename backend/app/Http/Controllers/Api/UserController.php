<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;

class UserController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $users = User::where('tenant_id', $request->user()->tenant_id)
            ->orderBy('name')
            ->get()
            ->map(fn (User $user) => $this->transform($user));

        return response()->json($users);
    }

    public function options(Request $request): JsonResponse
    {
        $users = User::where('tenant_id', $request->user()->tenant_id)
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'role']);

        return response()->json(
            $users->map(fn (User $user) => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'role' => $user->role,
                'mentionAlias' => $user->mention_alias,
            ])->values()
        );
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validatePayload($request);

        $user = User::create([
            'tenant_id' => $request->user()->tenant_id,
            'name' => $data['name'],
            'email' => $data['email'],
            'password' => Hash::make($data['password']),
            'role' => $data['role'],
        ]);

        return response()->json($this->transform($user), 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        $this->authorizeUser($request, $user);

        $data = $this->validatePayload($request, $user);

        $user->fill([
            'name' => $data['name'],
            'email' => $data['email'],
            'role' => $data['role'],
        ]);

        if (! empty($data['password'])) {
            $user->password = Hash::make($data['password']);
        }

        $user->save();

        return response()->json($this->transform($user));
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        $this->authorizeUser($request, $user);

        if ($request->user()->id === $user->id) {
            return response()->json(['message' => 'Você não pode excluir o próprio usuário.'], 422);
        }

        $user->delete();

        return response()->json(['message' => 'Usuário removido com sucesso.']);
    }

    private function validatePayload(Request $request, ?User $user = null): array
    {
        $rules = [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user?->id)],
            'role' => ['required', Rule::in(User::ROLES)],
            'password' => [$user ? 'nullable' : 'required', 'string', 'min:6'],
        ];

        return $request->validate($rules);
    }

    private function authorizeUser(Request $request, User $user): void
    {
        if ($user->tenant_id !== $request->user()->tenant_id) {
            abort(403, 'Acesso não autorizado.');
        }
    }

    private function transform(User $user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'createdAt' => optional($user->created_at)->toIso8601String(),
            'mentionAlias' => $user->mention_alias,
        ];
    }
}
