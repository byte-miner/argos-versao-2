import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import CommentsSection from '../components/comments/CommentsSection';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import NewTaskModal from '../components/modals/NewTaskModal';
import api from '../lib/api';
import { Atendimento, Case, Task } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { cn } from '../lib/utils';

const TASK_STATUS_COLORS: Record<Task['status'], string> = {
    Pendente: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200',
    Concluída: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
    Atrasada: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
};

type FormState = {
    title: string;
    channel: Atendimento['channel'];
    status: Atendimento['status'];
    startDate: string;
    responsible: string;
    value: string;
};

const AttendanceDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [attendance, setAttendance] = useState<Atendimento | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [taskModalOpen, setTaskModalOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [isEditingInfo, setIsEditingInfo] = useState(false);
    const [linkedCases, setLinkedCases] = useState<Case[]>([]);
    const [casesLoading, setCasesLoading] = useState(false);
    const [casesError, setCasesError] = useState<string | null>(null);

    const [form, setForm] = useState<FormState>({
        title: '',
        channel: 'Presencial',
        status: 'Em andamento',
        startDate: new Date().toISOString().substring(0, 10),
        responsible: '',
        value: '',
    });

    const fetchAttendance = useCallback(async () => {
        if (!id) {
            return;
        }
        setLoading(true);
        try {
            const response = await api.get<Atendimento>(`/attendimentos/${id}`);
            const data = response.data;
            const sanitized: Atendimento = {
                ...data,
                tasks: Array.isArray(data.tasks) ? data.tasks : [],
            };
            setAttendance(sanitized);
            setError(null);
        } catch (err) {
            console.error('Failed to load attendance', err);
            setError('Não foi possível carregar os dados do atendimento.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchAttendance();
    }, [fetchAttendance]);

    useEffect(() => {
        if (!attendance) {
            return;
        }

        setForm({
            title: attendance.title,
            channel: attendance.channel,
            status: attendance.status,
            startDate: attendance.startDate,
            responsible: attendance.responsible,
            value: attendance.value ? String(attendance.value) : '',
        });
        setIsEditingInfo(false);
    }, [attendance]);

    const handleChange = (field: keyof FormState) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const value = event.target.value;
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const tasks = useMemo(() => attendance?.tasks ?? [], [attendance]);

    const handleSave = async () => {
        if (!attendance || !id) {
            return;
        }

        if (!form.title.trim()) {
            setError('Informe o título do atendimento.');
            return;
        }

        setSaving(true);
        setError(null);
        setSuccess(null);

        try {
            await api.put(`/attendimentos/${id}`, {
                contact_id: attendance.contactId,
                title: form.title.trim(),
                responsible: form.responsible.trim() || attendance.responsible,
                status: form.status,
                start_date: form.startDate,
                channel: form.channel,
                value: form.value ? Number(form.value) : 0,
                notes: attendance.notes ?? null,
            });
            setSuccess('Atendimento atualizado com sucesso.');
            await fetchAttendance();
            setIsEditingInfo(false);
        } catch (err) {
            console.error('Failed to update attendance', err);
            setError('Não foi possível atualizar o atendimento.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!attendance?.id) {
            return;
        }

        const confirmed = window.confirm('Deseja realmente excluir este atendimento?');
        if (!confirmed) {
            return;
        }

        setDeleting(true);
        setError(null);

        try {
            await api.delete(`/attendimentos/${attendance.id}`);
            navigate('/app/atendimentos', { replace: true });
        } catch (err) {
            console.error('Failed to delete attendance', err);
            setError('Não foi possível excluir o atendimento.');
        } finally {
            setDeleting(false);
        }
    };

    useEffect(() => {
        if (!attendance?.contactId) {
            setLinkedCases([]);
            return;
        }

        let active = true;
        setCasesLoading(true);
        setCasesError(null);

        api.get<Case[]>('/cases')
            .then(response => {
                if (!active) {
                    return;
                }
                const filtered = response.data.filter(item => item.contactId === attendance.contactId);
                setLinkedCases(filtered);
            })
            .catch(err => {
                if (!active) {
                    return;
                }
                console.error('Failed to load linked cases', err);
                setCasesError('Não foi possível carregar os processos vinculados.');
            })
            .finally(() => {
                if (active) {
                    setCasesLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [attendance?.contactId]);

    const cancelEditing = () => {
        if (!attendance) {
            return;
        }

        setForm({
            title: attendance.title,
            channel: attendance.channel,
            status: attendance.status,
            startDate: attendance.startDate,
            responsible: attendance.responsible,
            value: attendance.value ? String(attendance.value) : '',
        });
        setIsEditingInfo(false);
    };

    const renderSkeleton = () => (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
                <Card>
                    <CardContent className="space-y-4 p-6">
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-10 w-full" />
                        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                            <Skeleton className="h-10 w-full" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-4">
                <Card><CardContent className="space-y-2 p-6"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-full" /></CardContent></Card>
                <Card><CardContent className="space-y-2 p-6"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-2/3" /></CardContent></Card>
            </div>
        </div>
    );

    return (
        <ContentWrapper>
            <div className="p-6 space-y-6">
                <header className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-2">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center text-sm text-brand-blue transition-colors hover:text-brand-blue/90"
                        >
                            <Icons.ArrowLeft className="w-4 h-4 mr-2" /> Voltar
                        </button>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold text-gray-800 dark:text-gray-100">{attendance?.title ?? 'Atendimento'}</h1>
                            {attendance && (
                                <span
                                    className={cn(
                                        'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
                                        attendance.status === 'Concluído'
                                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                                            : attendance.status === 'Cancelado'
                                                ? 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200'
                                                : 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200'
                                    )}
                                >
                                    <Icons.Atendimentos className="w-3 h-3" />
                                    {attendance.status}
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Consulte o histórico, registre notas e gere tarefas vinculadas a este atendimento.
                        </p>
                        {attendance && (
                            <dl className="grid grid-cols-1 gap-3 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-3">
                                <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Responsável</dt>
                                    <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{attendance.responsible || 'Não informado'}</dd>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Canal</dt>
                                    <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{attendance.channel}</dd>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Iniciado em</dt>
                                    <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{formatDate(attendance.startDate)}</dd>
                                </div>
                            </dl>
                        )}
                    </div>
                    <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center sm:justify-end">
                        <Button className="w-full sm:w-auto" variant="primary" size="sm" onClick={handleSave} disabled={saving || loading || !isEditingInfo}>
                            {saving ? 'Salvando...' : 'Salvar alterações'}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => (isEditingInfo ? cancelEditing() : setIsEditingInfo(true))}
                            disabled={loading}
                            className="w-full sm:w-auto"
                        >
                            <Icons.Edit className="w-4 h-4 mr-2" /> {isEditingInfo ? 'Cancelar edição' : 'Editar informações'}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setTaskModalOpen(true)}
                            disabled={!attendance}
                            className="w-full sm:w-auto"
                        >
                            <Icons.Plus className="w-4 h-4 mr-2" /> Nova tarefa
                        </Button>
                        <Button
                            variant="destructive"
                            size="sm"
                            onClick={handleDelete}
                            disabled={deleting || loading}
                            className="w-full sm:w-auto"
                        >
                            <Icons.Trash className="w-4 h-4 mr-2" /> {deleting ? 'Excluindo...' : 'Excluir atendimento'}
                        </Button>
                    </div>
                </header>

                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-200">
                        {success}
                    </div>
                )}

                {loading || !attendance ? (
                    renderSkeleton()
                ) : (
                    <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                        <div className="space-y-6 xl:col-span-2">
                            <Card>
                                <CardHeader className="flex items-center justify-between">
                                    <div>
                                        <CardTitle>Informações do atendimento</CardTitle>
                                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                            Resumo dos dados principais. Expanda para editar os campos detalhados.
                                        </p>
                                    </div>
                                    {!isEditingInfo && (
                                        <Button size="sm" variant="ghost" onClick={() => setIsEditingInfo(true)}>
                                            <Icons.Edit className="w-4 h-4 mr-2" /> Editar
                                        </Button>
                                    )}
                                </CardHeader>
                                <CardContent>
                                    {isEditingInfo ? (
                                        <div className="space-y-5 rounded-lg border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-900/40">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Assunto</label>
                                                <input
                                                    type="text"
                                                    value={form.title}
                                                    onChange={handleChange('title')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Canal</label>
                                                    <select
                                                        value={form.channel}
                                                        onChange={handleChange('channel')}
                                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                    >
                                                        {['Presencial', 'Telefone', 'WhatsApp', 'E-mail', 'Videochamada', 'Outro'].map(option => (
                                                            <option key={option} value={option}>{option}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                                                    <select
                                                        value={form.status}
                                                        onChange={handleChange('status')}
                                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                    >
                                                        {(['Em andamento', 'Concluído', 'Cancelado'] as Atendimento['status'][]).map(option => (
                                                            <option key={option} value={option}>{option}</option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Data</label>
                                                    <input
                                                        type="date"
                                                        value={form.startDate}
                                                        onChange={handleChange('startDate')}
                                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                    />
                                                </div>
                                            </div>
                                            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Responsável</label>
                                                    <input
                                                        type="text"
                                                        value={form.responsible}
                                                        onChange={handleChange('responsible')}
                                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valor (opcional)</label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        step="0.01"
                                                        value={form.value}
                                                        onChange={handleChange('value')}
                                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                    />
                                                </div>
                                            </div>
                                            <div className="flex justify-end gap-2">
                                                <Button type="button" variant="ghost" size="sm" onClick={cancelEditing} disabled={saving}>
                                                    Cancelar
                                                </Button>
                                                <Button type="button" variant="primary" size="sm" onClick={handleSave} disabled={saving || loading}>
                                                    {saving ? 'Salvando...' : 'Salvar alterações'}
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                            {[
                                                { label: 'Assunto', value: attendance.title },
                                                { label: 'Status', value: attendance.status },
                                                { label: 'Canal', value: attendance.channel },
                                                { label: 'Data de início', value: formatDate(attendance.startDate) },
                                                { label: 'Responsável', value: attendance.responsible || 'Não informado' },
                                                { label: 'Valor', value: formatCurrency(attendance.value) },
                                            ].map(item => (
                                                <div key={item.label} className="rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">{item.label}</dt>
                                                    <dd className="mt-1 text-sm font-medium text-gray-800 dark:text-gray-100">{item.value}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Tarefas vinculadas</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {tasks.length === 0 ? (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Nenhuma tarefa criada a partir deste atendimento ainda.
                                        </p>
                                    ) : (
                                        <ul className="space-y-3">
                                            {tasks.map(task => (
                                                <li key={task.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                    <div className="flex items-center justify-between gap-3">
                                                        <div>
                                                            <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                                {task.title}
                                                            </Link>
                                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                                <span className={cn('inline-flex rounded-full px-2.5 py-1 font-medium', TASK_STATUS_COLORS[task.status] ?? 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300')}>
                                                                    {task.status}
                                                                </span>
                                                                {task.dueDate && <span>Vence em {formatDate(task.dueDate)}</span>}
                                                                {task.assignee && <span>{task.assignee}</span>}
                                                            </div>
                                                            {task.isPublic && (
                                                                <div className="mt-2 flex items-center gap-1 text-xs text-blue-600 dark:text-blue-300">
                                                                    <Icons.Info className="w-3 h-3" />
                                                                    <span>Esta tarefa é visível para todos os colaboradores.</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                        <Link to={`/app/tarefas/${task.id}`} className="text-xs font-medium text-brand-blue hover:underline">
                                                            Ver detalhes
                                                        </Link>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Comentários e histórico</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    {id && <CommentsSection resource="attendimentos" resourceId={id} />}
                                </CardContent>
                            </Card>
                        </div>
                        <div className="space-y-6 xl:sticky xl:top-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Contato</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                                    {attendance.contact ? (
                                        <>
                                            <p className="text-base font-semibold text-gray-800 dark:text-gray-100">{attendance.contact.name}</p>
                                            <p className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Tipo</p>
                                            <p>{attendance.contact.type}</p>
                                            {attendance.contact.email && (
                                                <p><span className="font-medium">E-mail:</span> {attendance.contact.email}</p>
                                            )}
                                            {attendance.contact.phone && (
                                                <p><span className="font-medium">Telefone:</span> {attendance.contact.phone}</p>
                                            )}
                                            <Link to={`/app/contatos/${attendance.contact.id}`} className="inline-flex items-center text-sm text-brand-blue hover:underline mt-2">
                                                <Icons.Contact className="w-4 h-4 mr-2" /> Ver contato
                                            </Link>
                                        </>
                                    ) : (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Sem contato vinculado.</p>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle>Resumo</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-2 text-sm text-gray-600 dark:text-gray-300">
                                    <p><span className="font-medium">Status:</span> {attendance.status}</p>
                                    <p><span className="font-medium">Data:</span> {formatDate(attendance.startDate)}</p>
                                    <p><span className="font-medium">Responsável:</span> {attendance.responsible}</p>
                                    <p><span className="font-medium">Valor:</span> {formatCurrency(attendance.value)}</p>
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle>Processos vinculados do cliente</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {!attendance.contactId ? (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Vincule um contato ao atendimento para visualizar os processos relacionados.
                                        </p>
                                    ) : casesLoading ? (
                                        <div className="space-y-2">
                                            {Array.from({ length: 3 }).map((_, index) => (
                                                <Skeleton key={index} className="h-12 w-full" />
                                            ))}
                                        </div>
                                    ) : casesError ? (
                                        <p className="text-sm text-red-500">{casesError}</p>
                                    ) : linkedCases.length === 0 ? (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Nenhum processo vinculado diretamente a este contato.
                                        </p>
                                    ) : (
                                        <ul className="space-y-3">
                                            {linkedCases.map(item => (
                                                <li key={item.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div>
                                                            <Link to={`/app/processos/${item.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                                {item.title}
                                                            </Link>
                                                            <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 space-y-1">
                                                                <p>Número: {item.caseNumber}</p>
                                                                <p>Status: {item.status}</p>
                                                            </div>
                                                        </div>
                                                        <Link to={`/app/processos/${item.id}`} className="text-xs font-medium text-brand-blue hover:underline">
                                                            Ver detalhes
                                                        </Link>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {attendance && (
                    <NewTaskModal
                        open={taskModalOpen}
                        onClose={() => setTaskModalOpen(false)}
                        onCreated={() => {
                            setTaskModalOpen(false);
                            fetchAttendance();
                        }}
                        defaultLink={{
                            id: attendance.id,
                            type: 'atendimento',
                            label: attendance.title,
                            description: attendance.contact?.name ?? attendance.client,
                        }}
                        fixedContactId={attendance.contactId ?? undefined}
                        fixedAtendimentoId={attendance.id}
                    />
                )}
            </div>
        </ContentWrapper>
    );
};

export default AttendanceDetail;
