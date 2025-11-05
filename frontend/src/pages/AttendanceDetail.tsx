import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import NewTaskModal from '../components/modals/NewTaskModal';
import api from '../lib/api';
import { Atendimento, Task } from '../types';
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
    notes: string;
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

    const [form, setForm] = useState<FormState>({
        title: '',
        channel: 'Presencial',
        status: 'Em andamento',
        startDate: new Date().toISOString().substring(0, 10),
        responsible: '',
        value: '',
        notes: '',
    });

    const fetchAttendance = useCallback(async () => {
        if (!id) {
            return;
        }
        setLoading(true);
        try {
            const response = await api.get<Atendimento>(`/attendimentos/${id}`);
            setAttendance(response.data);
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
            notes: attendance.notes ?? '',
        });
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
                notes: form.notes.trim() || null,
            });
            setSuccess('Atendimento atualizado com sucesso.');
            await fetchAttendance();
        } catch (err) {
            console.error('Failed to update attendance', err);
            setError('Não foi possível atualizar o atendimento.');
        } finally {
            setSaving(false);
        }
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
                        <Skeleton className="h-24 w-full" />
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
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center text-sm text-brand-blue hover:text-brand-blue/90"
                        >
                            <Icons.ArrowLeft className="w-4 h-4 mr-2" /> Voltar
                        </button>
                        <h1 className="text-2xl font-light text-gray-800 dark:text-gray-200">Detalhes do atendimento</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Consulte o histórico, registre notas e gere tarefas vinculadas a este atendimento.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="secondary" size="sm" onClick={handleSave} disabled={saving || loading}>
                            {saving ? 'Salvando...' : 'Salvar alterações'}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setTaskModalOpen(true)}
                            disabled={!attendance}
                        >
                            <Icons.Plus className="w-4 h-4 mr-2" /> Nova tarefa
                        </Button>
                    </div>
                </div>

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
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="space-y-6 lg:col-span-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Informações do atendimento</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-5">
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
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Notas do atendimento</label>
                                        <textarea
                                            value={form.notes}
                                            onChange={handleChange('notes')}
                                            placeholder="Registre o que foi tratado, dúvidas, compromissos e próximos passos"
                                            className="w-full min-h-[120px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                        />
                                    </div>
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
                        </div>
                        <div className="space-y-6">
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
                                    {attendance.notes && (
                                        <p className="text-sm text-gray-500 dark:text-gray-400 border-t border-dashed border-gray-200 pt-3 dark:border-gray-700">
                                            {attendance.notes}
                                        </p>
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
                        defaults={{
                            notes: attendance.notes ?? '',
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
