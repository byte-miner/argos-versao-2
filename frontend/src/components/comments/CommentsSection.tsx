import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Button from '../ui/Button';
import AutoResizeTextarea from '../ui/AutoResizeTextarea';
import { Skeleton } from '../ui/Skeleton';
import api from '../../lib/api';
import { ActivityEntry, CommentItem } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import useUsers from '../../hooks/useUsers';
import MentionHelper from '../MentionHelper';
import { cn } from '../../lib/utils';
import { formatRelativeTime, formatDateTime } from '../../lib/datetime';
import { Icons } from '../icons/Icons';

const REACTION_OPTIONS = ['👍', '🎉', '❤️', '👏', '👀'];

type CommentsSectionProps = {
    resource: 'tasks' | 'cases' | 'contacts' | 'attendimentos';
    resourceId: string;
};

type TimelineEntry =
    | { type: 'comment'; item: CommentItem }
    | { type: 'activity'; item: ActivityEntry };

const sanitizeCommentItem = (raw: any): CommentItem => {
    const reactions = Array.isArray(raw?.reactions)
        ? raw.reactions.map((reaction: any) => ({
              emoji: reaction?.emoji ?? '',
              count: typeof reaction?.count === 'number' ? reaction.count : 0,
              reactedByCurrentUser: Boolean(reaction?.reactedByCurrentUser ?? reaction?.reacted_by_current_user),
          }))
        : [];

    const replies = Array.isArray(raw?.replies) ? raw.replies.map((reply: any) => sanitizeCommentItem(reply)) : [];

    return {
        id: String(raw?.id ?? ''),
        body: raw?.body ?? '',
        createdAt: raw?.createdAt ?? raw?.created_at ?? null,
        editedAt: raw?.editedAt ?? raw?.edited_at ?? null,
        user: {
            id: raw?.user?.id ?? 0,
            name: raw?.user?.name ?? 'Usuário desconhecido',
            email: raw?.user?.email ?? '',
            mentionAlias: raw?.user?.mentionAlias ?? raw?.user?.mention_alias ?? null,
        },
        parentId: raw?.parentId ?? raw?.parent_id ?? null,
        reactions,
        replies,
    };
};

const sanitizeActivityEntry = (raw: any): ActivityEntry => ({
    id: String(raw?.id ?? ''),
    action: raw?.action ?? '',
    createdAt: raw?.createdAt ?? raw?.created_at ?? null,
    user: raw?.user
        ? {
              id: raw.user.id ?? 0,
              name: raw.user.name ?? 'Usuário desconhecido',
              email: raw.user.email ?? '',
              mentionAlias: raw.user.mentionAlias ?? raw.user.mention_alias ?? null,
          }
        : null,
    changes: Array.isArray(raw?.changes)
        ? raw.changes.map((change: any) => ({
              field: change?.field ?? change?.attribute ?? '',
              label: change?.label ?? change?.field ?? change?.attribute ?? '',
              from: change?.from ?? null,
              to: change?.to ?? null,
          }))
        : [],
});

const CommentsSection: React.FC<CommentsSectionProps> = ({ resource, resourceId }) => {
    const { user } = useAuth();
    const { users, loading: usersLoading } = useUsers();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [comments, setComments] = useState<CommentItem[]>([]);
    const [activities, setActivities] = useState<ActivityEntry[]>([]);

    const [newComment, setNewComment] = useState('');
    const [newCommentQuery, setNewCommentQuery] = useState<string | null>(null);
    const [newCommentSubmitting, setNewCommentSubmitting] = useState(false);

    const [replyTo, setReplyTo] = useState<string | null>(null);
    const [replyText, setReplyText] = useState('');
    const [replyQuery, setReplyQuery] = useState<string | null>(null);
    const [replySubmitting, setReplySubmitting] = useState(false);

    const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
    const [editingText, setEditingText] = useState('');
    const [editingQuery, setEditingQuery] = useState<string | null>(null);
    const [editingSubmitting, setEditingSubmitting] = useState(false);

    const loadData = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const response = await api.get<{ comments: unknown; activities: unknown }>(
                `/${resource}/${resourceId}/comments`
            );
            const sanitizedComments = Array.isArray((response.data as any)?.comments)
                ? (response.data as any).comments.map((comment: any) => sanitizeCommentItem(comment))
                : [];
            const sanitizedActivities = Array.isArray((response.data as any)?.activities)
                ? (response.data as any).activities.map((activity: any) => sanitizeActivityEntry(activity))
                : [];

            setComments(sanitizedComments);
            setActivities(sanitizedActivities);
        } catch (err) {
            console.error('Failed to load comments', err);
            setError('Não foi possível carregar os comentários.');
        } finally {
            setLoading(false);
        }
    }, [resource, resourceId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const timeline = useMemo<TimelineEntry[]>(() => {
        const commentEntries = comments.map(comment => ({ type: 'comment', item: comment }) as TimelineEntry);
        const activityEntries = activities.map(activity => ({ type: 'activity', item: activity }) as TimelineEntry);

        return [...commentEntries, ...activityEntries].sort((a, b) => {
            const aDate =
                a.type === 'comment' ? (a.item.createdAt ? new Date(a.item.createdAt).getTime() : 0) : (a.item.createdAt ? new Date(a.item.createdAt).getTime() : 0);
            const bDate =
                b.type === 'comment' ? (b.item.createdAt ? new Date(b.item.createdAt).getTime() : 0) : (b.item.createdAt ? new Date(b.item.createdAt).getTime() : 0);

            return bDate - aDate;
        });
    }, [comments, activities]);

    const extractMentionQuery = (text: string) => {
        const match = text.match(/@([\w._-]*)$/);
        return match ? match[1].toLowerCase() : null;
    };

    const resetReply = () => {
        setReplyTo(null);
        setReplyText('');
        setReplyQuery(null);
    };

    const resetEditing = () => {
        setEditingCommentId(null);
        setEditingText('');
        setEditingQuery(null);
    };

    const handleCreateComment = async () => {
        if (!newComment.trim()) {
            return;
        }
        setNewCommentSubmitting(true);
        try {
            await api.post(`/${resource}/${resourceId}/comments`, { body: newComment.trim() });
            setNewComment('');
            setNewCommentQuery(null);
            await loadData();
        } catch (err: any) {
            console.error('Failed to create comment', err);
            const message = err?.response?.data?.message ?? 'Não foi possível adicionar o comentário.';
            setError(message);
        } finally {
            setNewCommentSubmitting(false);
        }
    };

    const handleCreateReply = async () => {
        if (!replyTo || !replyText.trim()) {
            return;
        }
        setReplySubmitting(true);
        try {
            await api.post(`/${resource}/${resourceId}/comments`, {
                body: replyText.trim(),
                parent_id: replyTo,
            });
            resetReply();
            await loadData();
        } catch (err: any) {
            console.error('Failed to create reply', err);
            const message = err?.response?.data?.message ?? 'Não foi possível adicionar a resposta.';
            setError(message);
        } finally {
            setReplySubmitting(false);
        }
    };

    const handleUpdateComment = async () => {
        if (!editingCommentId || !editingText.trim()) {
            return;
        }
        setEditingSubmitting(true);
        try {
            await api.put(`/comments/${editingCommentId}`, { body: editingText.trim() });
            resetEditing();
            await loadData();
        } catch (err: any) {
            console.error('Failed to update comment', err);
            const message = err?.response?.data?.message ?? 'Não foi possível editar o comentário.';
            setError(message);
        } finally {
            setEditingSubmitting(false);
        }
    };

    const handleReact = async (commentId: string, emoji: string) => {
        try {
            await api.post(`/comments/${commentId}/react`, { emoji });
            await loadData();
        } catch (err) {
            console.error('Failed to react to comment', err);
        }
    };

    const renderReactions = (comment: CommentItem) => {
        if (comment.reactions.length === 0) {
            return null;
        }

        return (
            <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                {comment.reactions.map(reaction => (
                    <button
                        key={`${comment.id}-${reaction.emoji}`}
                        type="button"
                        onClick={() => handleReact(comment.id, reaction.emoji)}
                        className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2 py-1 transition-colors',
                            reaction.reactedByCurrentUser
                                ? 'border-brand-blue bg-blue-50 text-brand-blue dark:border-blue-400/60 dark:bg-blue-900/30 dark:text-blue-200'
                                : 'border-gray-200 bg-gray-100 text-gray-600 hover:border-gray-300 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300 dark:hover:border-gray-600'
                        )}
                    >
                        <span>{reaction.emoji}</span>
                        <span>{reaction.count}</span>
                    </button>
                ))}
            </div>
        );
    };

    const renderReactionBar = (commentId: string) => (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-gray-500 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 dark:text-gray-400">
            {REACTION_OPTIONS.map(emoji => (
                <button
                    key={`${commentId}-${emoji}`}
                    type="button"
                    onClick={() => handleReact(commentId, emoji)}
                    className="rounded-full border border-dashed border-gray-300 px-2 py-1 transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-gray-600 dark:hover:border-blue-400 dark:hover:text-blue-200"
                >
                    {emoji}
                </button>
            ))}
        </div>
    );

    const renderComment = (comment: CommentItem, depth = 0): React.ReactElement => {
        const isOwnComment = comment.user.id === user?.id;
        const isEditingThis = editingCommentId === comment.id;
        const isReplying = replyTo === comment.id;
        const initials = comment.user.name
            .split(' ')
            .filter(Boolean)
            .map(part => part[0])
            .join('')
            .slice(0, 2)
            .toUpperCase();

        const containerClasses = cn(
            'group relative rounded-lg border border-gray-200 bg-white p-3 shadow-sm transition-all dark:border-gray-700 dark:bg-gray-900',
            depth > 0 &&
                'mt-3 ml-6 border-gray-200/80 before:absolute before:-left-4 before:top-5 before:h-[calc(100%-1.25rem)] before:w-px before:bg-gray-200 dark:border-gray-700/70 dark:before:bg-gray-700 md:ml-10 md:before:-left-6'
        );

        return (
            <div key={comment.id} className={cn('space-y-2', depth === 0 ? 'mt-0' : '')}>
                <div className={containerClasses}>
                    <div className="flex items-start gap-2">
                        <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-sm font-semibold text-gray-500 dark:bg-gray-800 dark:text-gray-300 lg:flex">
                            {initials}
                        </div>
                        <div className="flex-1">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                    <span className="text-sm font-semibold leading-none text-gray-800 dark:text-gray-100">{comment.user.name}</span>
                                    {comment.createdAt ? (
                                        <>
                                            <span>{formatRelativeTime(comment.createdAt)}</span>
                                            <span className="text-gray-400">•</span>
                                            <span>{formatDateTime(comment.createdAt)}</span>
                                        </>
                                    ) : (
                                        <span>—</span>
                                    )}
                                    {comment.editedAt && <span className="italic text-gray-400 dark:text-gray-500">editado</span>}
                                </div>
                                <div className="flex items-center gap-2 text-xs">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setReplyTo(comment.id);
                                            setReplyText('');
                                            setReplyQuery(null);
                                        }}
                                        className="rounded-full border border-transparent px-2 py-1 text-brand-blue transition-colors hover:bg-blue-50 dark:hover:bg-blue-900/40"
                                    >
                                        Responder
                                    </button>
                                    {isOwnComment && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setEditingCommentId(comment.id);
                                                setEditingText(comment.body);
                                                setEditingQuery(extractMentionQuery(comment.body));
                                            }}
                                            className="rounded-full border border-transparent px-2 py-1 text-gray-500 transition-colors hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-800"
                                        >
                                            Editar
                                        </button>
                                    )}
                                </div>
                            </div>

                            {isEditingThis ? (
                                <div className="mt-2 space-y-2">
                                    <AutoResizeTextarea
                                        value={editingText}
                                        onChange={event => {
                                            const value = event.target.value;
                                            setEditingText(value);
                                            setEditingQuery(extractMentionQuery(value));
                                        }}
                                        minRows={1}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none focus:ring-0 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
                                    />
                                    {!usersLoading && (
                                        <MentionHelper users={users} onInsert={mention => setEditingText(prev => `${prev}${mention} `)} query={editingQuery} />
                                    )}
                                    <div className="flex items-center gap-2">
                                        <Button type="button" disabled={editingSubmitting} onClick={handleUpdateComment}>
                                            {editingSubmitting ? 'Salvando...' : 'Salvar'}
                                        </Button>
                                        <button
                                            type="button"
                                            onClick={resetEditing}
                                            aria-label="Fechar edição"
                                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                        >
                                            <Icons.X className="h-4 w-4" />
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <p className="mt-2 text-sm text-gray-700 dark:text-gray-200 whitespace-pre-wrap">{comment.body}</p>
                            )}

                            {renderReactions(comment)}
                            {renderReactionBar(comment.id)}

                            {isReplying && (
                                <div className="mt-3 space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3 dark:border-gray-700 dark:bg-gray-900">
                                    <div className="flex items-end gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 focus-within:border-brand-blue focus-within:ring-1 focus-within:ring-brand-blue/30 dark:border-gray-700 dark:bg-gray-800 dark:focus-within:border-blue-400 dark:focus-within:ring-blue-500/30">
                                        <AutoResizeTextarea
                                            value={replyText}
                                            onChange={event => {
                                                const value = event.target.value;
                                                setReplyText(value);
                                                setReplyQuery(extractMentionQuery(value));
                                            }}
                                            minRows={1}
                                            placeholder="Escreva sua resposta..."
                                            className="max-h-40 flex-1 border-none bg-transparent p-0 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-0 dark:text-gray-100 dark:placeholder:text-gray-500"
                                        />
                                        <Button
                                            type="button"
                                            size="sm"
                                            onClick={handleCreateReply}
                                            disabled={replySubmitting || !replyText.trim()}
                                            className="shrink-0"
                                        >
                                            {replySubmitting ? 'Enviando...' : 'Responder'}
                                        </Button>
                                    </div>
                                    {!usersLoading && (
                                        <MentionHelper users={users} onInsert={mention => setReplyText(prev => `${prev}${mention} `)} query={replyQuery} />
                                    )}
                                    <button
                                        type="button"
                                        aria-label="Descartar resposta"
                                        onClick={resetReply}
                                        className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                    >
                                        <Icons.X className="h-4 w-4" />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {comment.replies.length > 0 && (
                    <div className="space-y-3">
                        {comment.replies.map(reply => renderComment(reply, depth + 1))}
                    </div>
                )}
            </div>
        );
    };

    const renderActivity = (activity: ActivityEntry) => {
        const author = activity.user ? activity.user.name : 'Sistema';

        return (
            <div key={activity.id} className="rounded-xl border border-dashed border-gray-200 bg-white/85 p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900/70">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-200">{author}</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                    {activity.createdAt ? `${formatRelativeTime(activity.createdAt)} • ${formatDateTime(activity.createdAt)}` : '—'}
                </p>
                <div className="mt-3 space-y-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                    {activity.changes.map(change => (
                        <p key={`${activity.id}-${change.field}`}>
                            <span className="font-medium text-gray-700 dark:text-gray-100">{change.label}:</span>{' '}
                            <span className="text-gray-500 dark:text-gray-400">{change.from ?? '—'}</span> →{' '}
                            <span className="text-brand-blue dark:text-blue-300">{change.to ?? '—'}</span>
                        </p>
                    ))}
                </div>
            </div>
        );
    };

    return (
        <div className="space-y-3">
            <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-800">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-200">Adicionar comentário</h3>
                <div className="mt-3 space-y-2">
                    <div className="flex items-end gap-2 rounded-md border border-gray-300 bg-white px-3 py-2 focus-within:border-brand-blue focus-within:ring-1 focus-within:ring-brand-blue/30 dark:border-gray-700 dark:bg-gray-900 dark:focus-within:border-blue-400 dark:focus-within:ring-blue-500/30">
                        <AutoResizeTextarea
                            value={newComment}
                            onChange={event => {
                                const value = event.target.value;
                                setNewComment(value);
                                setNewCommentQuery(extractMentionQuery(value));
                            }}
                            minRows={1}
                            placeholder="Compartilhe um comentário..."
                            className="max-h-48 flex-1 border-none bg-transparent p-0 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none focus:ring-0 dark:text-gray-100 dark:placeholder:text-gray-500"
                        />
                        <Button
                            type="button"
                            size="sm"
                            onClick={handleCreateComment}
                            disabled={newCommentSubmitting || !newComment.trim()}
                            className="shrink-0"
                        >
                            {newCommentSubmitting ? 'Enviando...' : 'Enviar'}
                        </Button>
                    </div>
                    {!usersLoading && (
                        <MentionHelper users={users} onInsert={mention => setNewComment(prev => `${prev}${mention} `)} query={newCommentQuery} />
                    )}
                </div>
            </div>

            {error && (
                <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                        <Skeleton key={index} className="h-24 w-full" />
                    ))}
                </div>
            ) : timeline.length === 0 ? (
                <div className="rounded-lg border border-dashed border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900 p-4 text-center text-sm text-gray-500 dark:text-gray-400">
                    Nenhum comentário ou histórico registrado ainda.
                </div>
            ) : (
                <ol className="relative space-y-3 border-l border-gray-200 pl-4 dark:border-gray-700 sm:pl-6">
                    {timeline.map(entry => (
                        <li key={`${entry.type}-${entry.item.id}`} className="relative">
                            <span className="absolute -left-[11px] top-2 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-blue dark:border-gray-900" />
                            {entry.type === 'comment' ? renderComment(entry.item) : renderActivity(entry.item)}
                        </li>
                    ))}
                </ol>
            )}
        </div>
    );
};

export default CommentsSection;
