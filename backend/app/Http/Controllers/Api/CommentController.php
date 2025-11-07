<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ActivityLog;
use App\Models\Comment;
use App\Models\CommentReaction;
use App\Models\Task;
use App\Models\LegalCase;
use App\Models\Contact;
use App\Models\Atendimento;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;

class CommentController extends Controller
{
    private const COMMENTABLE_MAP = [
        'tasks' => Task::class,
        'cases' => LegalCase::class,
        'contacts' => Contact::class,
        'attendimentos' => Atendimento::class,
    ];

    public function __construct(private NotificationService $notifications)
    {
    }

    public function index(Request $request, string $resource, string $id): JsonResponse
    {
        $model = $this->resolveCommentable($request, $resource, $id);

        $comments = Comment::with(['user', 'replies.user', 'replies.reactions', 'reactions'])
            ->where('tenant_id', $request->user()->tenant_id)
            ->where('commentable_type', $model->getMorphClass())
            ->where('commentable_id', $model->getKey())
            ->whereNull('parent_id')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (Comment $comment) => $this->transformComment($comment, $request->user()->id));

        $activities = ActivityLog::with('user')
            ->where('tenant_id', $request->user()->tenant_id)
            ->where('loggable_type', $model->getMorphClass())
            ->where('loggable_id', $model->getKey())
            ->whereIn('action', ['created', 'updated', 'deleted'])
            ->orderByDesc('created_at')
            ->limit(100)
            ->get()
            ->map(fn (ActivityLog $log) => $this->transformActivity($log));

        return response()->json([
            'comments' => $comments,
            'activities' => $activities,
        ]);
    }

    public function store(Request $request, string $resource, string $id): JsonResponse
    {
        $model = $this->resolveCommentable($request, $resource, $id);

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
            'parent_id' => ['nullable', 'uuid', Rule::exists('comments', 'id')],
        ]);

        $parentId = $data['parent_id'] ?? null;
        $parent = null;
        if ($parentId) {
            $parent = Comment::where('id', $parentId)
                ->where('tenant_id', $request->user()->tenant_id)
                ->firstOrFail();
            $parent->load('user');

            if ($parent->commentable_type !== $model->getMorphClass() || $parent->commentable_id !== $model->getKey()) {
                throw ValidationException::withMessages([
                    'parent_id' => 'A resposta precisa pertencer ao mesmo registro.',
                ]);
            }
        }

        $comment = Comment::create([
            'id' => (string) Str::uuid(),
            'tenant_id' => $request->user()->tenant_id,
            'user_id' => $request->user()->id,
            'commentable_type' => $model->getMorphClass(),
            'commentable_id' => $model->getKey(),
            'parent_id' => $parentId,
            'body' => trim($data['body']),
        ]);

        $comment->load(['user', 'reactions', 'replies', 'commentable']);

        $context = $this->resolveNotificationContext($resource, $model);
        $tenantUsers = $this->tenantUsers($request->user()->tenant_id);

        if ($parent && $parent->user && $parent->user->id !== $request->user()->id) {
            $replyMessage = sprintf('%s respondeu ao seu comentário em %s.', $request->user()->name, $context['label']);
            $this->notifications->notifyUser(
                $request->user(),
                $parent->user,
                $context['type'],
                $replyMessage,
                $context['label'],
                $context['actionUrl']
            );
        }

        $this->notifications->notifyMentions(
            $request->user(),
            $comment->body,
            $tenantUsers,
            fn (User $mentioned) => sprintf('%s mencionou você em um comentário sobre %s.', $request->user()->name, $context['label']),
            $context['type'],
            $context['label'],
            $context['actionUrl']
        );

        return response()->json($this->transformComment($comment, $request->user()->id), 201);
    }

    public function update(Request $request, Comment $comment): JsonResponse
    {
        $this->authorizeComment($request, $comment);

        $data = $request->validate([
            'body' => ['required', 'string', 'max:2000'],
        ]);

        $comment->update([
            'body' => trim($data['body']),
            'edited_at' => now(),
        ]);

        $comment->load(['user', 'reactions', 'replies.user', 'replies.reactions']);

        return response()->json($this->transformComment($comment, $request->user()->id));
    }

    public function react(Request $request, Comment $comment): JsonResponse
    {
        $this->authorizeTenantAccess($request, $comment);

        $data = $request->validate([
            'emoji' => ['required', 'string', 'max:32'],
        ]);

        $emoji = $data['emoji'];

        $reaction = CommentReaction::where('comment_id', $comment->id)
            ->where('user_id', $request->user()->id)
            ->where('emoji', $emoji)
            ->first();

        $createdReaction = false;

        if ($reaction) {
            $reaction->delete();
        } else {
            CommentReaction::create([
                'comment_id' => $comment->id,
                'user_id' => $request->user()->id,
                'emoji' => $emoji,
            ]);
            $createdReaction = true;
        }

        $comment->load(['user', 'reactions', 'replies.user', 'replies.reactions', 'commentable']);

        if ($createdReaction && $comment->user && $comment->user->id !== $request->user()->id) {
            $context = $this->resolveNotificationContextFromComment($comment);
            if ($context) {
                $message = sprintf('%s reagiu ao seu comentário em %s com %s.', $request->user()->name, $context['label'], $emoji);
                $this->notifications->notifyUser(
                    $request->user(),
                    $comment->user,
                    $context['type'],
                    $message,
                    $context['label'],
                    $context['actionUrl']
                );
            }
        }

        return response()->json($this->transformComment($comment, $request->user()->id));
    }

    private function resolveCommentable(Request $request, string $resource, string $id): Model
    {
        $class = self::COMMENTABLE_MAP[$resource] ?? null;

        if (! $class) {
            abort(404);
        }

        /** @var Model $model */
        $model = $class::where('tenant_id', $request->user()->tenant_id)
            ->where('id', $id)
            ->firstOrFail();

        return $model;
    }

    private function authorizeComment(Request $request, Comment $comment): void
    {
        $this->authorizeTenantAccess($request, $comment);

        if ($comment->user_id !== $request->user()->id) {
            abort(403, 'Você só pode editar seus próprios comentários.');
        }
    }

    private function authorizeTenantAccess(Request $request, Comment $comment): void
    {
        if ($comment->tenant_id !== $request->user()->tenant_id) {
            abort(404);
        }
    }

    private function transformComment(Comment $comment, int $currentUserId): array
    {
        $reactions = $comment->reactions
            ->groupBy('emoji')
            ->map(fn ($items, $emoji) => [
                'emoji' => $emoji,
                'count' => $items->count(),
                'reactedByCurrentUser' => $items->contains(fn (CommentReaction $reaction) => $reaction->user_id === $currentUserId),
            ])
            ->values()
            ->all();

        return [
            'id' => $comment->id,
            'body' => $comment->body,
            'createdAt' => $comment->created_at?->toIso8601String(),
            'editedAt' => $comment->edited_at?->toIso8601String(),
            'user' => [
                'id' => $comment->user->id,
                'name' => $comment->user->name,
                'email' => $comment->user->email,
                'mentionAlias' => $comment->user->mention_alias,
            ],
            'parentId' => $comment->parent_id,
            'reactions' => $reactions,
            'replies' => $comment->replies
                ->sortByDesc('created_at')
                ->map(fn (Comment $reply) => $this->transformComment($reply, $currentUserId))
                ->values()
                ->all(),
        ];
    }

    private function transformActivity(ActivityLog $log): array
    {
        return [
            'id' => $log->id,
            'action' => $log->action,
            'changes' => $log->changes,
            'createdAt' => $log->created_at?->toIso8601String(),
            'user' => $log->user ? [
                'id' => $log->user->id,
                'name' => $log->user->name,
                'email' => $log->user->email,
                'mentionAlias' => $log->user->mention_alias,
            ] : null,
        ];
    }

    private function tenantUsers(string $tenantId): Collection
    {
        return User::where('tenant_id', $tenantId)->get();
    }

    private function resolveNotificationContext(string $resource, Model $model): array
    {
        return match ($resource) {
            'tasks' => [
                'type' => 'tarefa',
                'label' => $model->title ?? 'Tarefa',
                'actionUrl' => sprintf('/app/tarefas/%s', $model->id),
            ],
            'cases' => [
                'type' => 'processo',
                'label' => $model->title ?? 'Processo',
                'actionUrl' => sprintf('/app/processos/%s', $model->id),
            ],
            'contacts' => [
                'type' => 'contato',
                'label' => $model->name ?? 'Contato',
                'actionUrl' => sprintf('/app/contatos/%s', $model->id),
            ],
            'attendimentos' => [
                'type' => 'atendimento',
                'label' => $model->title ?? 'Atendimento',
                'actionUrl' => sprintf('/app/atendimentos/%s', $model->id),
            ],
            default => [
                'type' => 'documento',
                'label' => 'registro',
                'actionUrl' => '/',
            ],
        };
    }

    private function resolveNotificationContextFromComment(Comment $comment): ?array
    {
        $commentable = $comment->commentable;

        if (! $commentable) {
            return null;
        }

        foreach (self::COMMENTABLE_MAP as $resource => $class) {
            if ($commentable instanceof $class) {
                return $this->resolveNotificationContext($resource, $commentable);
            }
        }

        return null;
    }
}
