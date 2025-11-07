<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    private const REMEMBER_COOKIE = 'argos_remember_token';

    public function __construct(private ActivityLogger $activityLogger)
    {
    }

    public function csrf(): JsonResponse
    {
        return response()->json(['status' => 'ok']);
    }

    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required'],
            'remember' => ['sometimes', 'boolean'],
        ]);

        $user = User::where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return response()->json(['message' => 'Credenciais inválidas.'], 401);
        }

        $plainToken = Str::random(60);
        $remember = $request->boolean('remember');

        $user->forceFill([
            'api_token' => hash('sha256', $plainToken),
        ])->save();

        $this->activityLogger->logAction(
            $user,
            $user,
            'login',
            null,
            [
                'ip' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'path' => $request->path(),
            ]
        );

        $response = response()->json([
            'access_token' => $plainToken,
            'token_type' => 'Bearer',
            'remember' => $remember,
            'user' => $this->transformUser($user),
        ]);

        if ($remember) {
            $response->cookie(
                cookie(
                    self::REMEMBER_COOKIE,
                    $plainToken,
                    60 * 24 * 30,
                    '/',
                    null,
                    true,
                    true,
                    false,
                    'Strict'
                )
            );
        } else {
            $response->withCookie(cookie()->forget(self::REMEMBER_COOKIE));
        }

        return $response;
    }

    public function profile(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json($this->transformUser($user));
    }

    public function logout(Request $request): JsonResponse
    {
        $user = $request->user();

        if ($user) {
            $user->forceFill([
                'api_token' => null,
            ])->save();

            $this->activityLogger->logAction(
                $user,
                $user,
                'logout',
                null,
                [
                    'ip' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'path' => $request->path(),
                ]
            );
        }

        return response()
            ->json(['message' => 'Logout efetuado com sucesso.'])
            ->withCookie(cookie()->forget(self::REMEMBER_COOKIE));
    }

    private function transformUser(User $user): array
    {
        $user->loadMissing('tenant');

        $tenant = $user->tenant;

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'mentionAlias' => $user->mention_alias,
            'tenant' => $tenant ? [
                'id' => $tenant->id,
                'name' => $tenant->name,
                'slug' => $tenant->slug,
            ] : null,
        ];
    }
}
