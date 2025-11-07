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
import MentionHelper from '../components/MentionHelper';
import CommentsSection from '../components/comments/CommentsSection';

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

    const loadTask = useCallback(async () => {
        if (!id) {
            return;
        }

        setLoading(true);
        setError(null);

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
        } catch (err) {
            console.error('Falha ao carregar a tarefa', err);
            setError('Não foi possível carregar os dados da tarefa.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadTask();
    }, [loadTask]);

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

    const handleChange = (field: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const value = event.target.value;
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const handlePublicToggle = (event: React.ChangeEvent<HTMLInputElement>) => {
        const checked = event.target.checked;
        setForm(prev => ({ ...prev, isPublic: checked }));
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

        if (task.contact) {
            items.push({
                key: `contact-${task.contact.id}`,
                title: 'Contato vinculado',
                label: task.contact.name,
                subtitle: task.contact.email ?? task.contact.phone ?? undefined,
                meta: task.contact.type,
                to: '/app/contatos',
                actionLabel: 'Ver contatos',
                icon: <Icons.Contact className="w-4 h-4 text-emerald-500" />,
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
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
                <Card>
                    <CardContent className="space-y-4 p-6">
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
                    <CardContent className="space-y-3 p-6">
                        <Skeleton className="h-5 w-2/3" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="space-y-3 p-6">
                        <Skeleton className="h-5 w-1/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );

    return (
        <ContentWrapper>
            <div className="p-6 space-y-6">
                <header className="flex flex-col gap-4 rounded-3xl border border-white/70 bg-gradient-to-br from-brand-blue/10 via-white to-white/90 px-6 py-6 shadow-inner shadow-brand-blue/10 sm:flex-row sm:items-center sm:justify-between dark:border-gray-700/60 dark:from-blue-500/10 dark:via-gray-900/80 dark:to-gray-900">
                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center text-sm text-brand-blue transition-colors hover:text-brand-blue/90"
                        >
                            <Icons.ArrowLeft className="mr-2 h-4 w-4" />
                            Voltar
                        </button>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold text-gray-800 dark:text-gray-100">{task?.title ?? 'Detalhes da tarefa'}</h1>
                            {task && (
                                <span
                                    className={cn(
                                        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
                                        task.status === 'Concluída'
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                                            : task.status === 'Atrasada'
                                                ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200'
                                                : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200'
                                    )}
                                >
                                    <Icons.Task className="h-3 w-3" />
                                    {task.status}
                                </span>
                            )}
                            {task?.isPublic && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-900/40 dark:text-blue-200">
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
                        <dl className="grid grid-cols-1 gap-3 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-md border border-white/70 bg-white/80 px-3 py-2 backdrop-blur dark:border-gray-700/60 dark:bg-gray-900/50">
                                <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Data de vencimento</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">
                                    {task?.dueDate ? formatDate(task.dueDate) : 'Sem data'}
                                </dd>
                            </div>
                            <div className="rounded-md border border-white/70 bg-white/80 px-3 py-2 backdrop-blur dark:border-gray-700/60 dark:bg-gray-900/50">
                                <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Responsável</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">
                                    {task?.assignee || 'Não definido'}
                                </dd>
                            </div>
                            <div className="rounded-md border border-white/70 bg-white/80 px-3 py-2 backdrop-blur dark:border-gray-700/60 dark:bg-gray-900/50">
                                <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Visibilidade</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">
                                    {task?.isPublic ? 'Disponível para todos' : 'Restrita ao responsável'}
                                </dd>
                            </div>
                            <div className="rounded-md border border-white/70 bg-white/80 px-3 py-2 backdrop-blur dark:border-gray-700/60 dark:bg-gray-900/50">
                                <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Identificador</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">
                                    {task?.id ?? '—'}
                                </dd>
                            </div>
                        </dl>
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                        {quickLinks.map(link => (
                            <Link
                                key={link.key}
                                to={link.to!}
                                className="inline-flex items-center justify-center rounded-md border border-brand-blue/40 px-4 py-2 text-sm font-medium text-brand-blue transition-colors hover:border-brand-blue hover:text-brand-blue/90 dark:border-blue-500/40 dark:text-blue-200 dark:hover:border-blue-400"
                            >
                                {link.actionLabel ?? 'Ver detalhes'}
                            </Link>
                        ))}
                        <Button
                            type="button"
                            variant="secondary"
                            onClick={handleComplete}
                            disabled={saving || deleting || task?.status === 'Concluída'}
                            className="w-full sm:w-auto"
                        >
                            Marcar como concluída
                        </Button>
                        <Button
                            type="button"
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting || saving}
                            className="w-full sm:w-auto"
                        >
                            {deleting ? 'Excluindo...' : 'Excluir tarefa'}
                        </Button>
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

                {loading ? (
                    renderSkeleton()
                ) : (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2 space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Informações gerais</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <form onSubmit={handleSubmit} className="space-y-6">
                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                Descrição <span className="text-red-500">*</span>
                                            </label>
                                            <textarea
                                                value={form.title}
                                                onChange={handleChange('title')}
                                                disabled={isReadOnly}
                                                className="w-full min-h-[96px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                placeholder="Descreva a tarefa"
                                            />
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                    Data de vencimento <span className="text-red-500">*</span>
                                                </label>
                                                <input
                                                    type="date"
                                                    value={form.dueDate}
                                                    onChange={handleChange('dueDate')}
                                                    disabled={isReadOnly}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                    Status
                                                </label>
                                                <select
                                                    value={form.status}
                                                    onChange={handleChange('status')}
                                                    disabled={isReadOnly}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                >
                                                    {STATUS_OPTIONS.map(option => (
                                                        <option key={option} value={option}>
                                                            {option}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                    Responsável <span className="text-red-500">*</span>
                                                </label>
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
                                                        "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200",
                                                        (usersLoading || isReadOnly) && 'cursor-not-allowed opacity-80'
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
                                                {usersError && (
                                                    <p className="mt-1 text-xs text-red-500">{usersError}</p>
                                                )}
                                            </div>
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                    Anotações rápidas
                                                </label>
                                                <input
                                                    type="text"
                                                    value={form.relatedCase}
                                                    onChange={handleChange('relatedCase')}
                                                    disabled={isReadOnly}
                                                    className={cn(
                                                        "w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200",
                                                        isReadOnly && 'cursor-not-allowed opacity-80'
                                                    )}
                                                    placeholder="Ex: documentos pendentes, protocolo, etc."
                                                />
                                            </div>
                                        </div>

                                        <div>
                                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                                Observações
                                            </label>
                                            <textarea
                                                value={form.notes}
                                                onChange={handleChange('notes')}
                                                disabled={isReadOnly}
                                                className={cn(
                                                    "w-full min-h-[96px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200",
                                                    isReadOnly && 'cursor-not-allowed opacity-80'
                                                )}
                                                placeholder="Registre observações internas (opcional)"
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

                                        <div className="flex items-start gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/60">
                                            <input
                                                id="task-detail-public"
                                                type="checkbox"
                                                checked={form.isPublic}
                                                onChange={handlePublicToggle}
                                                disabled={isReadOnly}
                                                className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-blue focus:ring-brand-blue dark:border-gray-600 disabled:cursor-not-allowed"
                                            />
                                            <label htmlFor="task-detail-public" className="text-sm text-gray-600 dark:text-gray-300">
                                                Tornar esta tarefa visível para todos os colaboradores.
                                                <span className="block text-xs text-gray-500 dark:text-gray-400">
                                                    Tarefas públicas aparecem em destaque nas listas da equipe.
                                                </span>
                                            </label>
                                        </div>

                                        <div className="flex items-center justify-end gap-3">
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
                            <Card>
                                <CardHeader>
                                    <CardTitle>Contexto da tarefa</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4 text-sm">
                                    {contextItems.length === 0 ? (
                                        <p className="text-gray-500 dark:text-gray-400">
                                            Nenhum vínculo registrado. Utilize as tarefas para conectar processos, contatos ou atendimentos.
                                        </p>
                                    ) : (
                                        contextItems.map(item => (
                                            <div key={item.key} className="rounded-lg border border-gray-200 px-3 py-3 dark:border-gray-700">
                                                <div className="flex items-start gap-2">
                                                    <div className="mt-0.5">{item.icon}</div>
                                                    <div className="flex-1">
                                                        <p className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">{item.title}</p>
                                                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{item.label}</p>
                                                        {item.subtitle && <p className="text-xs text-gray-500 dark:text-gray-400">{item.subtitle}</p>}
                                                        {item.meta && <p className="text-[11px] text-gray-400 dark:text-gray-500 mt-1">{item.meta}</p>}
                                                        {item.to && (
                                                            <Link to={item.to} className="mt-2 inline-flex items-center text-xs font-medium text-brand-blue hover:underline">
                                                                {item.actionLabel ?? 'Ver detalhes'}
                                                            </Link>
                                                        )}
                                                    </div>
                                                </div>
                                            </div>
                                        ))
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Lembretes rápidos</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
                                    <p className="flex items-center gap-2">
                                        <Icons.Clock className="w-4 h-4 text-amber-500" />
                                        {form.dueDate ? `Vence em ${new Date(form.dueDate).toLocaleDateString('pt-BR')}` : 'Defina um prazo para garantir o acompanhamento.'}
                                    </p>
                                    <p className="flex items-center gap-2">
                                        <Icons.CheckCircle className={cn('w-4 h-4', task?.status === 'Concluída' ? 'text-emerald-500' : 'text-gray-400')} />
                                        {task?.status === 'Concluída' ? 'Tarefa concluída.' : 'Marque como concluída quando finalizar.'}
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {!loading && task && id && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Comentários e histórico</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <CommentsSection resource="tasks" resourceId={id} />
                        </CardContent>
                    </Card>
                )}
            </div>
        </ContentWrapper>
    );
};

export default TaskDetail;
