<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\UserRememberToken;
use App\Services\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class AuthController extends Controller
{
    private const REMEMBER_COOKIE = 'argos_remember_token';
    private const REMEMBER_DAYS = 30;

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

        [$rememberCookie, $rememberRecord] = $remember
            ? $this->createRememberToken($user)
            : [null, null];

        $response = response()->json([
            'access_token' => $plainToken,
            'token_type' => 'Bearer',
            'remember' => (bool) $rememberRecord,
            'user' => $this->transformUser($user),
        ]);

        if ($rememberCookie) {
            $response->cookie($rememberCookie);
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

            if ($tokenValue = $request->cookie(self::REMEMBER_COOKIE)) {
                $this->invalidateRememberToken($tokenValue);
            }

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

    public function remember(Request $request): JsonResponse
    {
        $tokenValue = $request->cookie(self::REMEMBER_COOKIE);

        if (! $tokenValue) {
            return response()->json(['message' => 'Token ausente.'], 401);
        }

        $record = $this->validateRememberToken($tokenValue);

        if (! $record) {
            return response()
                ->json(['message' => 'Token inválido.'], 401)
                ->withCookie(cookie()->forget(self::REMEMBER_COOKIE));
        }

        $user = User::find($record->user_id);

        if (! $user) {
            $record->delete();

            return response()
                ->json(['message' => 'Usuário não encontrado.'], 401)
                ->withCookie(cookie()->forget(self::REMEMBER_COOKIE));
        }

        $record->delete();
        [$rememberCookie, $newRecord] = $this->createRememberToken($user);

        $plainToken = Str::random(60);

        $user->forceFill([
            'api_token' => hash('sha256', $plainToken),
        ])->save();

        $response = response()->json([
            'access_token' => $plainToken,
            'token_type' => 'Bearer',
            'remember' => (bool) $newRecord,
            'user' => $this->transformUser($user),
        ]);

        if ($rememberCookie) {
            $response->cookie($rememberCookie);
        }

        return $response;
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

    /**
     * @return array{\Symfony\Component\HttpFoundation\Cookie|null, UserRememberToken|null}
     */
    private function createRememberToken(User $user): array
    {
        $selector = Str::random(24);
        $validator = Str::random(64);
        $expiresAt = Carbon::now()->addDays(self::REMEMBER_DAYS);

        $record = UserRememberToken::create([
            'user_id' => $user->id,
            'selector' => $selector,
            'hashed_validator' => hash('sha256', $validator),
            'expires_at' => $expiresAt,
        ]);

        $value = base64_encode($selector).'::'.base64_encode($validator);

        $cookie = cookie(
            self::REMEMBER_COOKIE,
            $value,
            60 * 24 * self::REMEMBER_DAYS,
            '/',
            null,
            true,
            true,
            false,
            'Strict'
        );

        return [$cookie, $record];
    }

    private function validateRememberToken(string $rawToken): ?UserRememberToken
    {
        [$selector, $validator] = $this->splitRememberToken($rawToken);

        if (! $selector || ! $validator) {
            return null;
        }

        $record = UserRememberToken::where('selector', $selector)
            ->where('expires_at', '>', Carbon::now())
            ->first();

        if (! $record) {
            return null;
        }

        if (! hash_equals($record->hashed_validator, hash('sha256', $validator))) {
            $record->delete();
            return null;
        }

        return $record;
    }

    private function invalidateRememberToken(string $rawToken): void
    {
        [$selector] = $this->splitRememberToken($rawToken);

        if (! $selector) {
            return;
        }

        UserRememberToken::where('selector', $selector)->delete();
    }

    /**
     * @return array{0:string|null,1:string|null}
     */
    private function splitRememberToken(string $rawToken): array
    {
        if (! str_contains($rawToken, '::')) {
            return [null, null];
        }

        [$encodedSelector, $encodedValidator] = explode('::', $rawToken, 2);

        $selector = base64_decode($encodedSelector, true) ?: null;
        $validator = base64_decode($encodedValidator, true) ?: null;

        return [$selector, $validator];
    }
}
