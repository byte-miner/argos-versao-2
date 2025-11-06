<?php

namespace App\Services;

use App\Models\AppNotification;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

class NotificationService
{
    /**
     * Cria uma notificação direcionada para o usuário informado.
     */
    public function notifyUser(
        ?User $actor,
        User $target,
        string $type,
        string $message,
        ?string $relatedCase = null,
        ?string $actionUrl = null
    ): AppNotification
    {
        $attributes = [
            'id' => (string) Str::uuid(),
            'tenant_id' => $target->tenant_id,
            'user_id' => $target->id,
            'type' => $type,
            'message' => $message,
            'timestamp' => now(),
            'read' => false,
            'related_case' => $relatedCase,
            'action_url' => $actionUrl,
        ];

        try {
            return AppNotification::create($attributes);
        } catch (QueryException $exception) {
            if ($this->isMissingColumnException($exception, 'action_url')) {
                unset($attributes['action_url']);

                return AppNotification::create($attributes);
            }

            throw $exception;
        }
    }

    /**
     * Retorna os usuários mencionados no conteúdo informado.
     */
    public function extractMentionedUsers(?string $content, Collection $tenantUsers): Collection
    {
        if (! $content) {
            return collect();
        }

        preg_match_all('/@([A-Za-z0-9_.-]+)/u', $content, $matches);

        if (empty($matches[1])) {
            return collect();
        }

        $aliases = collect($matches[1])
            ->map(fn ($alias) => Str::lower($alias))
            ->unique();

        return $tenantUsers->filter(function (User $user) use ($aliases) {
            return $user->mention_alias && $aliases->contains(Str::lower($user->mention_alias));
        });
    }

    /**
     * Envia notificações para usuários mencionados em um texto específico.
     *
     * @param  callable(User $mentioned): string  $messageFactory
     */
    public function notifyMentions(
        ?User $actor,
        ?string $content,
        Collection $tenantUsers,
        callable $messageFactory,
        string $type,
        ?string $relatedCase = null,
        ?string $actionUrl = null
    ): void {
        $mentioned = $this->extractMentionedUsers($content, $tenantUsers)
            ->filter(fn (User $user) => $actor === null || $user->id !== $actor->id);

        $mentioned->each(function (User $user) use ($messageFactory, $type, $relatedCase, $actor, $actionUrl): void {
            $message = $messageFactory($user);
            $this->notifyUser($actor, $user, $type, $message, $relatedCase, $actionUrl);
        });
    }

    private function isMissingColumnException(QueryException $exception, string $column): bool
    {
        $message = Str::lower($exception->getMessage());

        return str_contains($message, 'unknown column')
            && str_contains($message, $column);
    }
}
