import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import { Task } from '../types';
import api from '../lib/api';
import { cn, formatDate } from '../lib/utils';
import useUsers from '../hooks/useUsers';
import { useAuth } from '../hooks/useAuth';
import MentionHelper from '../components/MentionHelper';
import CommentsSection from '../components/comments/CommentsSection';

type AccessRequestStatus = 'not_requested' | 'pending' | 'approved' | 'denied';

type AccessRequest = {
    id: string;
    status: AccessRequestStatus;
    requester: {
        id: number;
        name: string;
        email?: string | null;
    };
    justification?: string | null;
    requestedAt: string;
};

type FormState = {
    title: string;
    dueDate: string;
    relatedCase: string;
    assigneeId: number | null;
    status: Task['status'];
    caseId: string | null;
    contactId: string | null;
    atendimentoId: string | null;
    notes: string;
    isPublic: boolean;
};

const STATUS_OPTIONS: Task['status'][] = ['Pendente', 'Atrasada', 'Concluída'];

const TaskDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();

    const { users, loading: usersLoading, error: usersError } = useUsers();

    const [loading, setLoading] = useState(true);
    const [task, setTask] = useState<Task | null>(null);
    const [form, setForm] = useState<FormState>({
        title: '',
        dueDate: '',
        relatedCase: '',
        assigneeId: null,
        status: 'Pendente',
        caseId: null,
        contactId: null,
        atendimentoId: null,
        notes: '',
        isPublic: false,
    });
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [permissionDenied, setPermissionDenied] = useState(false);
    const [ownAccessRequestStatus, setOwnAccessRequestStatus] = useState<AccessRequestStatus>('not_requested');
    const [accessRequestJustification, setAccessRequestJustification] = useState('');
    const [accessRequestSubmitting, setAccessRequestSubmitting] = useState(false);
    const [accessRequestError, setAccessRequestError] = useState<string | null>(null);
    const [accessRequestInfo, setAccessRequestInfo] = useState<string | null>(null);
    const [accessRequests, setAccessRequests] = useState<AccessRequest[]>([]);
    const [accessRequestsLoading, setAccessRequestsLoading] = useState(false);
    const [accessRequestsError, setAccessRequestsError] = useState<string | null>(null);
    const [accessRequestActionId, setAccessRequestActionId] = useState<string | null>(null);
    const [accessRequestFeatureAvailable, setAccessRequestFeatureAvailable] = useState(true);

    const canManageAccess = useMemo(() => {
        if (!task || !user) {
            return false;
        }
        if (user.role === 'administrador') {
            return true;
        }
        return task.assigneeId !== null && Number(task.assigneeId) === user.id;
    }, [task, user]);

    const pendingAccessRequests = useMemo(
        () => accessRequests.filter(request => request.status === 'pending'),
        [accessRequests]
    );

    const fetchOwnAccessRequestStatus = useCallback(async () => {
        if (!id || !accessRequestFeatureAvailable) {
            return;
        }
        try {
            const response = await api.get<{ status: AccessRequestStatus }>(`/tasks/${id}/access-requests/status`);
            setOwnAccessRequestStatus(response.data?.status ?? 'not_requested');
        } catch (err: any) {
            if (err?.response?.status === 404) {
                setAccessRequestFeatureAvailable(false);
                setOwnAccessRequestStatus('not_requested');
                setAccessRequestInfo('Esta instância ainda não suporta solicitações automáticas. Avise o responsável ou administrador diretamente.');
            } else {
                setOwnAccessRequestStatus('not_requested');
            }
        }
    }, [id, accessRequestFeatureAvailable]);

    const loadAccessRequests = useCallback(async () => {
        if (!id || !canManageAccess || !accessRequestFeatureAvailable) {
            return;
        }
        setAccessRequestsLoading(true);
        setAccessRequestsError(null);
        try {
            const response = await api.get<AccessRequest[]>(`/tasks/${id}/access-requests`);
            setAccessRequests(response.data);
        } catch (err: any) {
            if (err?.response?.status === 404) {
                setAccessRequestFeatureAvailable(false);
                setAccessRequests([]);
                setAccessRequestsError(null);
            } else {
                console.error('Falha ao carregar solicitações de acesso', err);
                setAccessRequestsError('Não foi possível carregar as solicitações de acesso.');
            }
        } finally {
            setAccessRequestsLoading(false);
        }
    }, [id, canManageAccess, accessRequestFeatureAvailable]);

    const loadTask = useCallback(async () => {
        if (!id) {
            return;
        }

        setLoading(true);
        setError(null);
        setPermissionDenied(false);

        try {
            const response = await api.get<Task>(`/tasks/${id}`);
            const data = response.data;
            setTask(data);
            setForm({
                title: data.title,
                dueDate: data.dueDate ?? '',
                relatedCase: data.relatedCase ?? '',
                assigneeId: data.assigneeId ?? null,
                status: data.status,
                caseId: data.caseId ?? null,
                contactId: data.contactId ?? null,
                atendimentoId: data.atendimentoId ?? null,
                notes: data.notes ?? '',
                isPublic: data.isPublic,
            });
        } catch (err: any) {
            if (err?.response?.status === 403 || err?.response?.status === 404) {
                setPermissionDenied(true);
                await fetchOwnAccessRequestStatus();
            } else {
                setError('Não foi possível carregar os dados da tarefa.');
            }
        } finally {
            setLoading(false);
        }
    }, [id, fetchOwnAccessRequestStatus]);

    useEffect(() => {
        loadTask();
    }, [loadTask]);

    useEffect(() => {
        if (task && canManageAccess) {
            void loadAccessRequests();
        }
    }, [task, canManageAccess, loadAccessRequests]);

    useEffect(() => {
        if (!usersLoading && users.length > 0 && form.assigneeId === null) {
            setForm(prev => ({
                ...prev,
                assigneeId: users[0].id,
            }));
        }
    }, [form.assigneeId, users, usersLoading]);

    const notesMentionQuery = useMemo(() => {
        const match = form.notes.match(/@([\w._-]*)$/);
        return match ? match[1].toLowerCase() : null;
    }, [form.notes]);

    const insertMention = useCallback((value: string, alias: string) => {
        const regex = /@([\w._-]*)$/;
        if (regex.test(value)) {
            return value.replace(regex, `${alias} `);
        }

        const needsSpace = value !== '' && !value.endsWith(' ');
        return `${needsSpace ? value + ' ' : value}${alias} `;
    }, []);

    const formatRequestTimestamp = (value: string) => {
        try {
            return new Date(value).toLocaleString('pt-BR', {
                dateStyle: 'short',
                timeStyle: 'short',
            });
        } catch {
            return value;
        }
    };

    const handleChange = (field: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const value = event.target.value;
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const togglePublic = () => {
        if (isReadOnly) {
            return;
        }
        setForm(prev => ({ ...prev, isPublic: !prev.isPublic }));
    };

    const submitUpdate = async (overrides?: Partial<FormState>) => {
        if (!id) {
            return;
        }

        const payload = {
            ...form,
            ...overrides,
        };

        const trimmedTitle = payload.title.trim();
        const trimmedRelatedCase = payload.relatedCase.trim();
        const trimmedNotes = payload.notes.trim();

        if (!trimmedTitle) {
            setError('Informe a descrição da tarefa.');
            return;
        }

        if (!payload.dueDate) {
            setError('Informe a data de vencimento.');
            return;
        }

        if (!payload.assigneeId) {
            setError('Selecione o responsável pela tarefa.');
            return;
        }

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            await api.put(`/tasks/${id}`, {
                title: trimmedTitle,
                due_date: payload.dueDate,
                assignee_id: payload.assigneeId,
                status: payload.status,
                related_case: trimmedRelatedCase || 'Sem vínculo',
                case_id: payload.caseId,
                contact_id: payload.contactId,
                atendimento_id: payload.atendimentoId,
                notes: trimmedNotes || null,
                is_public: payload.isPublic,
            });

            setSuccess('Tarefa atualizada com sucesso.');
            setForm({
                ...payload,
                title: trimmedTitle,
                assigneeId: payload.assigneeId,
                relatedCase: trimmedRelatedCase || 'Sem vínculo',
                notes: trimmedNotes,
                isPublic: payload.isPublic,
            });
            await loadTask();
        } catch (err) {
            console.error('Falha ao atualizar a tarefa', err);
            setError('Não foi possível atualizar a tarefa.');
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        await submitUpdate();
    };

    const handleRequestAccess = async () => {
        if (!id) {
            return;
        }
        if (!accessRequestFeatureAvailable) {
            setAccessRequestInfo('Funcionalidade indisponível nesta instância. Entre em contato com o responsável ou administração.');
            return;
        }
        setAccessRequestSubmitting(true);
        setAccessRequestError(null);
        setAccessRequestInfo(null);

        try {
            await api.post(`/tasks/${id}/access-requests`, {
                justification: accessRequestJustification?.trim() || undefined,
            });
            setOwnAccessRequestStatus('pending');
            setAccessRequestInfo('Solicitação enviada. Você será notificado quando houver uma decisão.');
        } catch (err: any) {
            if (err?.response?.status === 404) {
                console.warn('Endpoint de solicitações de acesso indisponível, aplicando fallback informativo.');
                setOwnAccessRequestStatus('pending');
                setAccessRequestInfo('Esta instância ainda não suporta solicitações automáticas. Avise o responsável ou administrador diretamente.');
                setAccessRequestError(null);
            } else {
                console.error('Falha ao solicitar acesso à tarefa', err);
                setAccessRequestError('Não foi possível enviar sua solicitação. Tente novamente em instantes.');
            }
        } finally {
            setAccessRequestSubmitting(false);
        }
    };

    const handleAccessRequestDecision = async (requestId: string, decision: 'approve' | 'deny') => {
        if (!id) {
            return;
        }
        setAccessRequestActionId(`${requestId}-${decision}`);
        setError(null);

        try {
            await api.post(`/tasks/${id}/access-requests/${requestId}/${decision}`);
            setSuccess(decision === 'approve' ? 'Acesso concedido com sucesso.' : 'Solicitação negada.');
            await loadAccessRequests();
        } catch (err) {
            console.error('Falha ao atualizar a solicitação de acesso', err);
            setError('Não foi possível atualizar a solicitação de acesso.');
        } finally {
            setAccessRequestActionId(null);
        }
    };

    const handleComplete = async () => {
        await submitUpdate({ status: 'Concluída' });
    };

    const handleDelete = async () => {
        if (!id) {
            return;
        }

        const confirmed = window.confirm('Tem certeza que deseja excluir esta tarefa?');
        if (!confirmed) {
            return;
        }

        setDeleting(true);
        setError(null);

        try {
            await api.delete(`/tasks/${id}`);
            navigate('/app', { replace: true });
        } catch (err) {
            console.error('Falha ao excluir a tarefa', err);
            setError('Não foi possível excluir a tarefa.');
        } finally {
            setDeleting(false);
        }
    };

    const contextItems = useMemo(() => {
        if (!task) {
            return [];
        }

        const items: Array<{
            key: string;
            title: string;
            label: string;
            subtitle?: string;
            meta?: string;
            to?: string;
            icon: React.ReactNode;
            actionLabel?: string;
        }> = [];

        if (task.case) {
            items.push({
                key: `case-${task.case.id}`,
                title: 'Processo relacionado',
                label: task.case.title,
                subtitle: task.case.client,
                meta: task.case.caseNumber,
                to: `/app/processos/${task.case.id}`,
                actionLabel: 'Ver processo',
                icon: <Icons.Case className="w-4 h-4 text-blue-500" />,
            });
        }

        if (task.atendimento) {
            items.push({
                key: `atendimento-${task.atendimento.id}`,
                title: 'Atendimento associado',
                label: task.atendimento.title,
                subtitle: task.atendimento.client,
                meta: task.atendimento.status,
                to: '/app/atendimentos',
                actionLabel: 'Abrir atendimentos',
                icon: <Icons.Atendimentos className="w-4 h-4 text-purple-500" />,
            });
        }

        if (task.relatedCase) {
            items.push({
                key: `note-${task.id}`,
                title: 'Observações',
                label: task.relatedCase,
                icon: <Icons.Info className="w-4 h-4 text-gray-500" />,
            });
        }

        return items;
    }, [task]);

    const quickLinks = contextItems.filter(item => item.to);
    const isReadOnly = task?.status === 'Concluída';

    const renderSkeleton = () => (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
                <Card>
                    <CardContent className="space-y-4 p-4">
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-24 w-full" />
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                        <Skeleton className="h-20 w-full" />
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-4">
                <Card>
                    <CardContent className="space-y-3 p-4">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="space-y-3 p-4">
                        <Skeleton className="h-5 w-1/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );

    if (permissionDenied && !loading) {
        return (
            <ContentWrapper>
                <div className="mx-auto max-w-2xl p-6 font-['Plus Jakarta Sans','Inter',sans-serif] tracking-[0.01em]">
                    <div className="space-y-6 rounded-[14px] border border-amber-200 bg-white/95 p-6 shadow-[0_6px_18px_rgba(15,23,42,0.08)] dark:border-amber-500/40 dark:bg-gray-900/80">
                        <div className="flex items-start gap-4">
                            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-200">
                                <Icons.ShieldAlert className="h-5 w-5" />
                            </span>
                            <div className="space-y-3">
                                <div>
                                    <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-50">Solicitar acesso</h1>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Você não possui permissão para visualizar esta tarefa. Envie uma solicitação para o responsável e a administração.
                                    </p>
                                </div>
                                {!accessRequestFeatureAvailable ? (
                                    <div className="rounded-md border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-600 dark:border-gray-700 dark:bg-gray-900/40 dark:text-gray-200">
                                        Esta instância ainda não suporta solicitações automáticas. Entre em contato com o responsável ou administrador para pedir acesso.
                                    </div>
                                ) : ownAccessRequestStatus === 'pending' ? (
                                    <div className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700 dark:border-amber-500/40 dark:bg-amber-900/30 dark:text-amber-100">
                                        Sua solicitação já foi enviada. Você será notificado quando houver uma decisão.
                                    </div>
                                ) : (
                                    <>
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                                Mensagem ao responsável (opcional)
                                            </label>
                                            <textarea
                                                value={accessRequestJustification}
                                                onChange={(event) => setAccessRequestJustification(event.target.value)}
                                                className="w-full min-h-[100px] resize-y rounded-[8px] border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100"
                                                placeholder="Explique por que você precisa acessar esta tarefa."
                                            />
                                        </div>
                                        {accessRequestError && (
                                            <p className="text-sm text-red-500">{accessRequestError}</p>
                                        )}
                                        {accessRequestInfo && (
                                            <p className="text-sm text-emerald-600 dark:text-emerald-300">{accessRequestInfo}</p>
                                        )}
                                        <div className="flex flex-wrap items-center gap-3">
                                            <Button
                                                type="button"
                                                onClick={handleRequestAccess}
                                                disabled={accessRequestSubmitting}
                                            >
                                                {accessRequestSubmitting ? 'Enviando...' : 'Solicitar acesso'}
                                            </Button>
                                            <Button variant="ghost" type="button" onClick={() => navigate('/app/tarefas')}>
                                                Voltar para minhas tarefas
                                            </Button>
                                        </div>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </ContentWrapper>
        );
    }

    return (
        <ContentWrapper>
            <div className="p-4 space-y-4 font-['Plus Jakarta Sans','Inter',sans-serif] tracking-[0.01em]">
                <header className="space-y-4 font-['Plus Jakarta Sans','Inter',sans-serif] tracking-[0.01em]">
                    <div className="rounded-[10px] border border-gray-200 bg-white/95 p-4 shadow-[0_4px_12px_rgba(0,0,0,0.06)] dark:border-gray-700 dark:bg-gray-900/90 md:p-6">
                        <div className="flex flex-col gap-4">
                            <button
                                type="button"
                                onClick={() => navigate(-1)}
                                className="inline-flex items-center text-[0.68rem] font-semibold uppercase tracking-[0.22em] text-gray-500 transition hover:text-brand-blue"
                            >
                                <Icons.ArrowLeft className="mr-2 h-4 w-4" />
                                Voltar
                            </button>
                            <div className="flex flex-wrap items-start justify-between gap-4">
                                <div className="min-w-0 space-y-3">
                                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                                        <span>Task ID {task?.id?.slice(0, 8) ?? '—'}</span>
                                    </div>
                                    <div className="flex flex-wrap items-center gap-3">
                                        <h1 className="text-3xl font-semibold text-gray-900 dark:text-gray-50">
                                            {task?.title ?? 'Detalhes da tarefa'}
                                        </h1>
                                        {task && (
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide',
                                                    task.status === 'Concluída'
                                                        ? 'border-emerald-200 bg-emerald-50 text-emerald-600 dark:border-emerald-500/40 dark:bg-emerald-900/20 dark:text-emerald-200'
                                                        : task.status === 'Atrasada'
                                                            ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-500/40 dark:bg-rose-900/20 dark:text-rose-200'
                                                            : 'border-amber-200 bg-amber-50 text-amber-600 dark:border-amber-500/40 dark:bg-amber-900/20 dark:text-amber-200'
                                                )}
                                            >
                                                <Icons.Task className="h-3 w-3" />
                                                {task.status}
                                            </span>
                                        )}
                                        {task?.isPublic && (
                                            <span className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-600 dark:border-blue-500/40 dark:bg-blue-900/20 dark:text-blue-200">
                                                <Icons.Info className="h-3 w-3" />
                                                Tarefa pública
                                            </span>
                                        )}
                                    </div>
                                    {task?.relatedCase && (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            {task.relatedCase}
                                        </p>
                                    )}
                                    {quickLinks.length > 0 && (
                                        <div className="flex flex-wrap items-center gap-2">
                                            {quickLinks.map(link => (
                                                <Link
                                                    key={link.key}
                                                    to={link.to!}
                                                    className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 transition hover:border-brand-blue hover:text-brand-blue dark:border-gray-700 dark:text-gray-300 dark:hover:border-blue-500"
                                                >
                                                    <Icons.ChevronRight className="h-3 w-3" />
                                                    {link.actionLabel ?? 'Ver detalhes'}
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2">
                                    <Button
                                        type="button"
                                        variant="primary"
                                        onClick={handleComplete}
                                        disabled={saving || deleting || task?.status === 'Concluída'}
                                        className="min-w-[180px]"
                                    >
                                        Marcar como concluída
                                    </Button>
                                    {task?.caseId && (
                                        <Link
                                            to={`/app/processos/${task.caseId}`}
                                            className="inline-flex min-w-[150px] items-center justify-center rounded-[8px] border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 transition hover:border-brand-blue hover:text-brand-blue dark:border-gray-600 dark:text-gray-200"
                                        >
                                            Ver processo
                                        </Link>
                                    )}
                                    <button
                                        type="button"
                                        onClick={handleDelete}
                                        disabled={deleting}
                                        className="inline-flex items-center gap-2 text-sm font-semibold text-red-500 transition hover:text-red-600 disabled:opacity-60"
                                    >
                                        <Icons.Trash className="h-4 w-4" />
                                        {deleting ? 'Excluindo...' : 'Excluir tarefa'}
                                    </button>
                                </div>
                            </div>
                            <dl className="grid grid-cols-1 gap-3 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="rounded-[8px] border border-gray-100 bg-white px-3 py-2 shadow-sm dark:border-gray-700 dark:bg-gray-900/40">
                                    <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-gray-500">Data de vencimento</dt>
                                    <dd className="mt-1 font-medium text-gray-900 dark:text-gray-100">
                                        {task?.dueDate ? formatDate(task.dueDate) : 'Sem data'}
                                    </dd>
                                </div>
                                <div className="rounded-[8px] border border-gray-100 bg-white px-3 py-2 shadow-sm dark:border-gray-700 dark:bg-gray-900/40">
                                    <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-gray-500">Responsável</dt>
                                    <dd className="mt-1 font-medium text-gray-900 dark:text-gray-100">
                                        {task?.assignee || 'Não definido'}
                                    </dd>
                                </div>
                                <div className="rounded-[8px] border border-gray-100 bg-white px-3 py-2 shadow-sm dark:border-gray-700 dark:bg-gray-900/40">
                                    <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-gray-500">Visibilidade</dt>
                                    <dd className="mt-1 font-medium text-gray-900 dark:text-gray-100">
                                        {task?.isPublic ? 'Disponível para todos' : 'Restrita ao responsável'}
                                    </dd>
                                </div>
                                <div className="rounded-[8px] border border-gray-100 bg-white px-3 py-2 shadow-sm dark:border-gray-700 dark:bg-gray-900/40">
                                    <dt className="text-[0.7rem] font-semibold uppercase tracking-[0.2em] text-gray-500">Identificador</dt>
                                    <dd className="mt-1 font-medium text-gray-900 dark:text-gray-100">
                                        {task?.id ?? '—'}
                                    </dd>
                                </div>
                            </dl>
                        </div>
                    </div>
                </header>

                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/30 dark:text-red-200">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200">
                        {success}
                    </div>
                )}

                {form.isPublic && (
                    <div className="flex items-center gap-2 rounded-md border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-700 dark:border-blue-800/60 dark:bg-blue-900/20 dark:text-blue-200">
                        <Icons.Info className="w-4 h-4" />
                        Esta tarefa é visível para todos os colaboradores.
                    </div>
                )}

                {accessRequestFeatureAvailable && canManageAccess && (pendingAccessRequests.length > 0 || accessRequestsLoading || accessRequestsError) && (
                    <div className="rounded-[10px] border border-gray-200 bg-white/95 p-4 shadow-[0_4px_12px_rgba(0,0,0,0.04)] dark:border-gray-700 dark:bg-gray-900/80">
                        <div className="border-b border-gray-100 pb-3 dark:border-gray-800">
                            <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                Solicitações de acesso
                            </h3>
                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                Aprove ou recuse pedidos pendentes dos colaboradores.
                            </p>
                        </div>
                        <div className="space-y-3 pt-4 text-sm text-gray-700 dark:text-gray-200">
                            {accessRequestsLoading ? (
                                <Skeleton className="h-16 w-full rounded-md" />
                            ) : accessRequestsError ? (
                                <p className="text-sm text-red-500">{accessRequestsError}</p>
                            ) : pendingAccessRequests.length === 0 ? (
                                <p className="text-xs text-gray-500 dark:text-gray-400">Nenhuma solicitação pendente.</p>
                            ) : (
                                pendingAccessRequests.map(request => {
                                    const approveBusy = accessRequestActionId === `${request.id}-approve`;
                                    const denyBusy = accessRequestActionId === `${request.id}-deny`;
                                    return (
                                        <div key={request.id} className="rounded-[8px] border border-gray-200 px-3 py-3 dark:border-gray-700">
                                            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                                                <div>
                                                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                                                        {request.requester.name}
                                                    </p>
                                                    <p className="text-xs text-gray-500 dark:text-gray-400">{request.requester.email}</p>
                                                    <p className="text-xs text-gray-400 dark:text-gray-500">
                                                        Solicitado em {formatRequestTimestamp(request.requestedAt)}
                                                    </p>
                                                    {request.justification && (
                                                        <p className="mt-2 text-xs text-gray-600 dark:text-gray-300 italic">
                                                            “{request.justification}”
                                                        </p>
                                                    )}
                                                </div>
                                                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                                    <Button
                                                        size="sm"
                                                        onClick={() => handleAccessRequestDecision(request.id, 'approve')}
                                                        disabled={approveBusy}
                                                    >
                                                        {approveBusy ? 'Concedendo...' : 'Conceder acesso'}
                                                    </Button>
                                                    <Button
                                                        size="sm"
                                                        variant="ghost"
                                                        className="text-red-500 hover:text-red-600"
                                                        onClick={() => handleAccessRequestDecision(request.id, 'deny')}
                                                        disabled={denyBusy}
                                                    >
                                                        {denyBusy ? 'Negando...' : 'Negar'}
                                                    </Button>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })
                            )}
                        </div>
                    </div>
                )}

                {loading ? (
                    renderSkeleton()
                ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                        <div className="lg:col-span-2 space-y-4">
                            <Card className="rounded-[10px] border border-gray-200 bg-white shadow-[0_4px_12px_rgba(0,0,0,0.03)] dark:border-gray-700 dark:bg-gray-900/80">
                                <CardHeader className="border-b border-gray-100/80 pb-3 dark:border-gray-800/70">
                                    <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                        Informações gerais
                                    </CardTitle>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        Campos alinhados para facilitar revisões rápidas da tarefa.
                                    </p>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="space-y-5">
                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                                                Descrição <span className="text-red-500">*</span>
                                            </label>
                                            <textarea
                                                value={form.title}
                                                onChange={handleChange('title')}
                                                disabled={isReadOnly}
                                                className={cn(
                                                    "w-full min-h-[110px] resize-y rounded-[8px] border border-gray-200 bg-white/90 px-4 py-3 text-sm text-gray-900 shadow-inner focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100",
                                                    isReadOnly && 'cursor-not-allowed opacity-70'
                                                )}
                                                placeholder="Descreva a tarefa com clareza."
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                                                    Data de vencimento <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <Icons.Agenda className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                                    <input
                                                        type="date"
                                                        value={form.dueDate}
                                                        onChange={handleChange('dueDate')}
                                                        disabled={isReadOnly}
                                                        className={cn(
                                                            "w-full rounded-[8px] border border-gray-200 bg-white pl-10 pr-3 py-2.5 text-sm text-gray-900 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100",
                                                            isReadOnly && 'cursor-not-allowed opacity-70'
                                                        )}
                                                    />
                                                </div>
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                                                    Status
                                                </label>
                                                <div className="relative">
                                                    <Icons.Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                                    <select
                                                        value={form.status}
                                                        onChange={handleChange('status')}
                                                        disabled={isReadOnly}
                                                        className={cn(
                                                            "w-full appearance-none rounded-[8px] border border-gray-200 bg-white pl-10 pr-8 py-2.5 text-sm text-gray-900 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100",
                                                            isReadOnly && 'cursor-not-allowed opacity-70'
                                                        )}
                                                    >
                                                        {STATUS_OPTIONS.map(option => (
                                                            <option key={option} value={option}>
                                                                {option}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <Icons.ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                                                    Responsável <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <Icons.Contact className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                                    <select
                                                        value={form.assigneeId !== null ? String(form.assigneeId) : ''}
                                                        onChange={(event) => {
                                                            const value = event.target.value;
                                                            setForm(prev => ({
                                                                ...prev,
                                                                assigneeId: value ? Number(value) : null,
                                                            }));
                                                        }}
                                                        disabled={usersLoading || isReadOnly}
                                                        className={cn(
                                                            "w-full appearance-none rounded-[8px] border border-gray-200 bg-white pl-10 pr-8 py-2.5 text-sm text-gray-900 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100",
                                                            (usersLoading || isReadOnly) && 'cursor-not-allowed opacity-70'
                                                        )}
                                                    >
                                                        <option value="" disabled>
                                                            {usersLoading ? 'Carregando responsáveis...' : 'Selecione um responsável'}
                                                        </option>
                                                        {users.map(option => (
                                                            <option key={option.id} value={option.id}>
                                                                {option.name}
                                                            </option>
                                                        ))}
                                                    </select>
                                                    <Icons.ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                                </div>
                                                {usersError && (
                                                    <p className="text-xs text-red-500">{usersError}</p>
                                                )}
                                            </div>
                                            <div className="space-y-2">
                                                <label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                                                    Anotações rápidas
                                                </label>
                                                <div className="relative">
                                                    <Icons.Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                                    <input
                                                        type="text"
                                                        value={form.relatedCase}
                                                        onChange={handleChange('relatedCase')}
                                                        disabled={isReadOnly}
                                                        className={cn(
                                                            "w-full rounded-[8px] border border-gray-200 bg-white pl-10 pr-3 py-2.5 text-sm text-gray-900 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100",
                                                            isReadOnly && 'cursor-not-allowed opacity-70'
                                                        )}
                                                        placeholder="Ex: documento pendente, etapa crítica..."
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div className="space-y-2">
                                            <label className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">
                                                Observações internas
                                            </label>
                                            <textarea
                                                value={form.notes}
                                                onChange={handleChange('notes')}
                                                disabled={isReadOnly}
                                                className={cn(
                                                    "w-full min-h-[90px] resize-y rounded-[8px] border border-gray-200 bg-white px-4 py-3 text-sm text-gray-900 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100",
                                                    isReadOnly && 'cursor-not-allowed opacity-70'
                                                )}
                                                placeholder="Contextualize decisões, riscos ou próximos passos."
                                            />
                                            {!isReadOnly && (
                                                <MentionHelper
                                                    users={users}
                                                    query={notesMentionQuery}
                                                    onInsert={(alias) => {
                                                        setForm(prev => ({
                                                            ...prev,
                                                            notes: insertMention(prev.notes, alias),
                                                        }));
                                                    }}
                                                />
                                            )}
                                        </div>

                                        <div className="flex items-start gap-3 rounded-[8px] border border-gray-100 bg-gray-50 px-4 py-3 dark:border-gray-700/60 dark:bg-gray-900/40">
                                            <button
                                                type="button"
                                                onClick={togglePublic}
                                                disabled={isReadOnly}
                                                className={cn(
                                                    'relative inline-flex h-6 w-11 items-center rounded-full transition',
                                                    form.isPublic ? 'bg-brand-blue/90' : 'bg-gray-300 dark:bg-gray-600',
                                                    isReadOnly && 'opacity-50 cursor-not-allowed'
                                                )}
                                                role="switch"
                                                aria-checked={form.isPublic}
                                            >
                                                <span
                                                    className={cn(
                                                        'inline-block h-4 w-4 transform rounded-full bg-white shadow transition',
                                                        form.isPublic ? 'translate-x-5' : 'translate-x-1'
                                                    )}
                                                />
                                            </button>
                                            <div>
                                                <p className="text-sm font-medium text-gray-700 dark:text-gray-200">
                                                    Disponibilizar para toda a equipe
                                                </p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                    Quando ativa, a tarefa aparece nos painéis globais.
                                                </p>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center justify-end gap-3">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                onClick={loadTask}
                                                disabled={saving}
                                                className="text-sm"
                                            >
                                                Recarregar
                                            </Button>
                                            <Button
                                                type="submit"
                                                disabled={saving || isReadOnly}
                                                className="text-sm"
                                            >
                                                {saving ? 'Salvando...' : 'Salvar alterações'}
                                            </Button>
                                        </div>
                                    </form>
                                </CardContent>
                            </Card>
                        </div>
                        <div className="space-y-4">
                            <div className="rounded-[10px] border border-gray-100 bg-[#FBFBFD] p-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-gray-800/70 dark:bg-slate-900/40">
                                <div className="border-b border-gray-200 pb-3 dark:border-gray-800">
                                    <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Contexto da tarefa
                                    </h3>
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        Relações diretas com processos, atendimentos ou notas.
                                    </p>
                                </div>
                                <div className="space-y-4 pt-4 text-sm">
                                    {task?.contact && (
                                        <div className="flex gap-3 rounded-[8px] border border-gray-200/70 bg-white px-3 py-3 dark:border-gray-700/60 dark:bg-gray-900/60">
                                            <div className="mt-1 text-blue-500">
                                                <Icons.Contact className="h-4 w-4" />
                                            </div>
                                            <div className="flex-1">
                                                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">Cliente relacionado</p>
                                                <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{task.contact.name}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{task.contact.type}</p>
                                                <dl className="mt-2 grid grid-cols-1 gap-1 text-[11px] text-gray-500 dark:text-gray-400">
                                                    <div className="flex justify-between">
                                                        <span>Telefone</span>
                                                        <span className="font-medium text-gray-800 dark:text-gray-100">{task.contact.phone ?? '—'}</span>
                                                    </div>
                                                    <div className="flex justify-between">
                                                        <span>E-mail</span>
                                                        <span className="font-medium text-gray-800 dark:text-gray-100">{task.contact.email ?? '—'}</span>
                                                    </div>
                                                </dl>
                                                <div className="mt-2">
                                                    <Link
                                                        to={`/app/contatos/${task.contact.id}`}
                                                        className="inline-flex items-center text-xs font-medium text-brand-blue hover:underline"
                                                    >
                                                        Ver cliente
                                                    </Link>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                    {contextItems.length === 0 ? (
                                        <p className="text-gray-500 dark:text-gray-400">
                                            Nenhum vínculo registrado. Utilize o formulário para associar processos, contatos ou atendimentos.
                                        </p>
                                    ) : (
                                        contextItems.map(item => (
                                            <div key={item.key} className="flex gap-3 rounded-[8px] border border-gray-200/70 bg-white px-3 py-2 dark:border-gray-700/60 dark:bg-gray-900/50">
                                                <div className="mt-1 text-gray-500">{item.icon}</div>
                                                <div className="flex-1">
                                                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gray-500 dark:text-gray-400">{item.title}</p>
                                                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{item.label}</p>
                                                    {item.subtitle && <p className="text-xs text-gray-500 dark:text-gray-400">{item.subtitle}</p>}
                                                    {item.meta && <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">{item.meta}</p>}
                                                    {item.to && (
                                                        <Link to={item.to} className="mt-2 inline-flex items-center text-xs font-medium text-brand-blue hover:underline">
                                                            {item.actionLabel ?? 'Ver detalhes'}
                                                        </Link>
                                                    )}
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </div>
                            </div>
                            <div className="rounded-[10px] border border-gray-100 bg-[#FBFBFD] p-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] dark:border-gray-800/70 dark:bg-slate-900/40">
                                <div className="border-b border-gray-200 pb-3 dark:border-gray-800">
                                    <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Lembretes rápidos
                                    </h3>
                                    <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                        Resumo das datas e próximos passos.
                                    </p>
                                </div>
                                <div className="space-y-3 pt-4 text-sm text-gray-600 dark:text-gray-300">
                                    <p className="flex items-center gap-2">
                                        <Icons.Clock className="h-4 w-4 text-amber-500" />
                                        {form.dueDate ? `Vence em ${new Date(form.dueDate).toLocaleDateString('pt-BR')}` : 'Defina um prazo para garantir o acompanhamento.'}
                                    </p>
                                    <p className="flex items-center gap-2">
                                        <Icons.CheckCircle className={cn('h-4 w-4', task?.status === 'Concluída' ? 'text-emerald-500' : 'text-gray-400')} />
                                        {task?.status === 'Concluída' ? 'Tarefa concluída.' : 'Marque como concluída quando finalizar.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {!loading && task && id && (
                    <div className="rounded-[10px] border border-gray-200 bg-white shadow-[0_4px_12px_rgba(0,0,0,0.04)] dark:border-gray-700 dark:bg-gray-900/80">
                        <div className="flex items-center justify-between border-b border-gray-100/80 px-5 py-4 dark:border-gray-800/70">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900 dark:text-gray-100">Comentários e histórico</h3>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    Linha do tempo colaborativa e eventos desta tarefa.
                                </p>
                            </div>
                        </div>
                        <div className="px-2 py-4 sm:px-5">
                            <div className="relative pl-4">
                                <span className="absolute left-3 top-4 bottom-4 w-px bg-gray-200 dark:bg-gray-700" aria-hidden />
                                <div className="relative">
                                    <CommentsSection resource="tasks" resourceId={id} />
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </ContentWrapper>
    );
};

export default TaskDetail;
