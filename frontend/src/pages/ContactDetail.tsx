import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import api from '../lib/api';
import { Case, Contact, Atendimento } from '../types';
import { formatDate } from '../lib/utils';
import NewAttendanceModal from '../components/modals/NewAttendanceModal';
import NewTaskModal from '../components/modals/NewTaskModal';
import { cn } from '../lib/utils';
import CommentsSection from '../components/comments/CommentsSection';
import useUsers from '../hooks/useUsers';

const STATUS_COLORS: Record<Atendimento['status'], string> = {
    'Em andamento': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
    'Concluído': 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200',
    'Cancelado': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
};

const ContactDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { users, loading: usersLoading } = useUsers();

    const [contact, setContact] = useState<Contact | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
    const [taskModalOpen, setTaskModalOpen] = useState(false);

    const [linkedCases, setLinkedCases] = useState<Case[]>([]);
    const [casesLoading, setCasesLoading] = useState(true);
    const [casesError, setCasesError] = useState<string | null>(null);

    const [isEditingInfo, setIsEditingInfo] = useState(false);
    const [infoError, setInfoError] = useState<string | null>(null);
    const [savingInfo, setSavingInfo] = useState(false);
    const [infoForm, setInfoForm] = useState({
        name: '',
        email: '',
        phone: '',
        cpf: '',
        address: '',
        civilStatus: '',
        profession: '',
        responsible: '',
        responsibleUserId: null as number | null,
    });

    const fetchContact = useCallback(async () => {
        if (!id) {
            return;
        }
        setLoading(true);
        try {
            const response = await api.get<Contact>(`/contacts/${id}`);
            const data = response.data;
            const sanitized: Contact = {
                ...data,
                tags: Array.isArray(data.tags) ? data.tags : [],
                attendimentos: Array.isArray(data.attendimentos) ? data.attendimentos : [],
                tasks: Array.isArray(data.tasks) ? data.tasks : [],
                notes: Array.isArray(data.notes) ? data.notes : [],
            };
            setContact(sanitized);
            setError(null);
        } catch (err) {
            console.error('Failed to load contact detail', err);
            setError('Não foi possível carregar os dados do contato.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchContact();
    }, [fetchContact]);

    useEffect(() => {
        if (!contact) {
            return;
        }
        setInfoForm({
            name: contact.name ?? '',
            email: contact.email ?? '',
            phone: contact.phone ?? '',
            cpf: contact.cpf ?? '',
            address: contact.address ?? '',
            civilStatus: contact.civilStatus ?? '',
            profession: contact.profession ?? '',
            responsible: contact.responsible ?? '',
            responsibleUserId: contact.responsibleUserId ?? null,
        });
    }, [contact]);

    useEffect(() => {
        if (!id) {
            return;
        }

        let active = true;
        const loadCases = async () => {
            setCasesLoading(true);
            try {
                const response = await api.get<Case[]>('/cases');
                if (!active) {
                    return;
                }
                const related = response.data.filter(item => item.contactId === id);
                setLinkedCases(related);
                setCasesError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to load linked cases', err);
                setCasesError('Não foi possível carregar os processos vinculados.');
            } finally {
                if (active) {
                    setCasesLoading(false);
                }
            }
        };

        loadCases();
        return () => {
            active = false;
        };
    }, [id]);

    const attendimentos = useMemo(() => contact?.attendimentos ?? [], [contact]);
    const tasks = useMemo(() => contact?.tasks ?? [], [contact]);

    const handleInfoChange = (field: keyof typeof infoForm) => (event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
        const value = event.target.value;
        setInfoForm(prev => ({
            ...prev,
            [field]: field === 'responsibleUserId' ? (value ? Number(value) : null) : value,
        }));
    };

    const handleSaveInfo = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!contact) {
            return;
        }

        setSavingInfo(true);
        setInfoError(null);

        try {
            await api.put(`/contacts/${contact.id}`, {
                name: infoForm.name.trim(),
                type: contact.type,
                cpf: infoForm.cpf.trim() || null,
                email: infoForm.email.trim() || null,
                phone: infoForm.phone.trim() || null,
                address: infoForm.address.trim() || null,
                civil_status: infoForm.civilStatus.trim() || null,
                profession: infoForm.profession.trim() || null,
                responsible: infoForm.responsible.trim() || (infoForm.responsibleUserId ? undefined : null),
                responsible_user_id: infoForm.responsibleUserId,
                tags: contact.tags ?? [],
            });

            setIsEditingInfo(false);
            fetchContact();
        } catch (err: any) {
            console.error('Failed to update contact', err);
            const message = err?.response?.data?.message ?? 'Não foi possível salvar as informações.';
            setInfoError(message);
        } finally {
            setSavingInfo(false);
        }
    };

    const handleCancelEdit = () => {
        if (contact) {
            setInfoForm({
                name: contact.name ?? '',
                email: contact.email ?? '',
                phone: contact.phone ?? '',
                cpf: contact.cpf ?? '',
                address: contact.address ?? '',
                civilStatus: contact.civilStatus ?? '',
                profession: contact.profession ?? '',
                responsible: contact.responsible ?? '',
                responsibleUserId: contact.responsibleUserId ?? null,
            });
        }
        setInfoError(null);
        setIsEditingInfo(false);
    };

    const handleDeleteContact = async () => {
        if (!contact?.id) {
            return;
        }
        const confirmed = window.confirm('Deseja realmente excluir este contato?');
        if (!confirmed) {
            return;
        }
        try {
            await api.delete(`/contacts/${contact.id}`);
            navigate('/app/contatos', { replace: true });
        } catch (err) {
            console.error('Failed to delete contact', err);
            setError('Não foi possível excluir o contato.');
        }
    };

    const renderSkeleton = () => (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
                <Card>
                    <CardContent className="space-y-3 p-6">
                        <Skeleton className="h-6 w-1/2" />
                        <Skeleton className="h-4 w-1/3" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-full" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="space-y-2 p-6">
                        <Skeleton className="h-5 w-1/3" />
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-3/4" />
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-4">
                <Card>
                    <CardContent className="space-y-2 p-6">
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-2/3" />
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="space-y-2 p-6">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-1/2" />
                    </CardContent>
                </Card>
            </div>
        </div>
    );

    if (loading) {
        return (
            <ContentWrapper>
                <div className="p-6">{renderSkeleton()}</div>
            </ContentWrapper>
        );
    }

    if (error || !contact) {
        return (
            <ContentWrapper>
                <div className="p-6 text-center space-y-4">
                    <p className="text-sm text-red-500">{error ?? 'Contato não encontrado.'}</p>
                    <Button variant="primary" onClick={() => navigate('/app/contatos')}>
                        Voltar para contatos
                    </Button>
                </div>
            </ContentWrapper>
        );
    }

    return (
        <ContentWrapper>
            <div className="p-6 space-y-6">
                <header className="flex flex-col gap-4 rounded-3xl border border-white/70 bg-gradient-to-br from-brand-rose/10 via-white to-white/90 px-6 py-6 shadow-inner shadow-rose-200/40 md:flex-row md:items-center md:justify-between dark:border-gray-700/60 dark:from-pink-500/10 dark:via-gray-900/80 dark:to-gray-900">
                    <div className="space-y-2">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center text-sm text-brand-blue transition-colors hover:text-brand-blue/90"
                        >
                            <Icons.ArrowLeft className="w-4 h-4 mr-2" /> Voltar
                        </button>
                        <div className="flex flex-wrap items-center gap-3">
                            <h1 className="text-2xl font-semibold text-gray-800 dark:text-gray-100">{contact?.name ?? 'Contato'}</h1>
                            {contact && (
                                <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-blue-700 dark:bg-blue-900/40 dark:text-blue-200">
                                    <Icons.Contact className="w-3 h-3" />
                                    {contact.type}
                                </span>
                            )}
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Visualize e gerencie todas as informações deste contato.
                        </p>
                        {contact && (
                            <dl className="grid grid-cols-1 gap-3 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-2 lg:grid-cols-4">
                                <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">E-mail</dt>
                                    <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{contact.email || '—'}</dd>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Telefone</dt>
                                    <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{contact.phone || '—'}</dd>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Responsável</dt>
                                    <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{contact.responsible || 'Não informado'}</dd>
                                </div>
                                <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                    <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Tags</dt>
                                    <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">
                                        {contact.tags.length > 0 ? contact.tags.join(', ') : '—'}
                                    </dd>
                                </div>
                            </dl>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setAttendanceModalOpen(true)}>
                            <Icons.Atendimentos className="w-4 h-4 mr-2" /> Novo atendimento
                        </Button>
                        <Button variant="primary" size="sm" onClick={() => setTaskModalOpen(true)}>
                            <Icons.Plus className="w-4 h-4 mr-2" /> Nova tarefa
                        </Button>
                        <Button variant="destructive" size="sm" onClick={handleDeleteContact}>
                            <Icons.Trash className="w-4 h-4 mr-2" /> Excluir contato
                        </Button>
                    </div>
                </header>

                <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
                    <div className="space-y-6 xl:col-span-2">
                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <CardTitle>Informações principais</CardTitle>
                                {!isEditingInfo && (
                                    <Button variant="ghost" size="sm" onClick={() => setIsEditingInfo(true)}>
                                        <Icons.Edit className="w-4 h-4 mr-2" /> Editar
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent>
                                {infoError && (
                                    <div className="mb-4 rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                                        {infoError}
                                    </div>
                                )}

                                {isEditingInfo ? (
                                    <form onSubmit={handleSaveInfo} className="space-y-4 rounded-lg border border-gray-200 bg-gray-50/70 p-4 dark:border-gray-700 dark:bg-gray-900/40">
                                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Nome completo
                                                </label>
                                                <input
                                                    type="text"
                                                    value={infoForm.name}
                                                    onChange={handleInfoChange('name')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    E-mail
                                                </label>
                                                <input
                                                    type="email"
                                                    value={infoForm.email}
                                                    onChange={handleInfoChange('email')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Telefone
                                                </label>
                                                <input
                                                    type="text"
                                                    value={infoForm.phone}
                                                    onChange={handleInfoChange('phone')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    CPF / CNPJ
                                                </label>
                                                <input
                                                    type="text"
                                                    value={infoForm.cpf}
                                                    onChange={handleInfoChange('cpf')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div className="md:col-span-2">
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Endereço
                                                </label>
                                                <input
                                                    type="text"
                                                    value={infoForm.address}
                                                    onChange={handleInfoChange('address')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Estado civil
                                                </label>
                                                <input
                                                    type="text"
                                                    value={infoForm.civilStatus}
                                                    onChange={handleInfoChange('civilStatus')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Profissão
                                                </label>
                                                <input
                                                    type="text"
                                                    value={infoForm.profession}
                                                    onChange={handleInfoChange('profession')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Responsável (usuário)
                                                </label>
                                                <select
                                                    value={infoForm.responsibleUserId ?? ''}
                                                    onChange={handleInfoChange('responsibleUserId')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                >
                                                    <option value="">
                                                        {usersLoading ? 'Carregando...' : 'Não vincular a um usuário'}
                                                    </option>
                                                    {users.map(user => (
                                                        <option key={user.id} value={user.id}>
                                                            {user.name}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div>
                                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                                    Responsável (nome exibido)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={infoForm.responsible}
                                                    onChange={handleInfoChange('responsible')}
                                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex justify-end gap-2">
                                            <Button type="button" variant="ghost" onClick={handleCancelEdit}>
                                                Cancelar
                                            </Button>
                                            <Button type="submit" disabled={savingInfo}>
                                                {savingInfo ? 'Salvando...' : 'Salvar alterações'}
                                            </Button>
                                        </div>
                                    </form>
                                ) : (
                                    <dl className="grid grid-cols-1 gap-4 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-2">
                                        {[
                                            { label: 'Nome completo', value: contact.name },
                                            { label: 'E-mail', value: contact.email ?? 'Não informado' },
                                            { label: 'Telefone', value: contact.phone ?? 'Não informado' },
                                            { label: 'CPF / CNPJ', value: contact.cpf ?? 'Não informado' },
                                            { label: 'Endereço', value: contact.address ?? 'Não informado' },
                                            { label: 'Estado civil', value: contact.civilStatus ?? 'Não informado' },
                                            { label: 'Profissão', value: contact.profession ?? 'Não informado' },
                                            { label: 'Responsável', value: contact.responsible ?? 'Não informado' },
                                        ].map(item => (
                                            <div key={item.label} className="rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-800">
                                                <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">{item.label}</dt>
                                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{item.value}</dd>
                                            </div>
                                        ))}
                                        {contact.tags.length > 0 && (
                                            <div className="rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-gray-700 dark:bg-gray-800 sm:col-span-2">
                                                <dt className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500">Tags</dt>
                                                <dd className="mt-2 flex flex-wrap gap-2">
                                                    {contact.tags.map(tag => (
                                                        <span
                                                            key={tag}
                                                            className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-1 text-xs font-medium text-purple-700 dark:bg-purple-900/40 dark:text-purple-200"
                                                        >
                                                            {tag}
                                                        </span>
                                                    ))}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <CardTitle>Atendimentos</CardTitle>
                                <Button variant="ghost" size="sm" onClick={() => setAttendanceModalOpen(true)}>
                                    <Icons.Plus className="w-4 h-4 mr-2" /> Novo
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {attendimentos.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Nenhum atendimento registrado para este contato.
                                    </p>
                                ) : (
                                    <ul className="space-y-3">
                                        {attendimentos.map(item => (
                                            <li key={item.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <Link to={`/app/atendimentos/${item.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                            {item.title}
                                                        </Link>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                            <span className="inline-flex rounded-full px-2.5 py-1 font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                                {item.channel}
                                                            </span>
                                                            <span>{formatDate(item.startDate)}</span>
                                                            <span>{item.responsible}</span>
                                                            <span className={cn('inline-flex rounded-full px-2.5 py-1 font-medium', STATUS_COLORS[item.status])}>
                                                                {item.status}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <Link to={`/app/atendimentos/${item.id}`} className="text-xs font-medium text-brand-blue hover:underline">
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
                            <CardHeader className="flex items-center justify-between">
                                <CardTitle>Tarefas recentes</CardTitle>
                                <Button variant="ghost" size="sm" onClick={() => setTaskModalOpen(true)}>
                                    <Icons.Plus className="w-4 h-4 mr-2" /> Nova tarefa
                                </Button>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {tasks.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Nenhuma tarefa vinculada diretamente a este contato.
                                    </p>
                                ) : (
                                    <ul className="space-y-3">
                                        {tasks.map(task => (
                                            <li key={task.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                            {task.title}
                                                        </Link>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                            <span>{task.assignee}</span>
                                                            {task.dueDate && <span>Vence em {formatDate(task.dueDate)}</span>}
                                                            <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                                {task.status}
                                                            </span>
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
                    </div>
                    <div className="space-y-6 xl:sticky xl:top-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Processos vinculados</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-3">
                                {casesLoading ? (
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

                        <Card>
                            <CardHeader>
                                <CardTitle>Anotações</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {contact.notes && contact.notes.length > 0 ? (
                                    contact.notes.map(note => (
                                        <div key={note.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                            <p className="text-sm text-gray-700 dark:text-gray-200">{note.content}</p>
                                            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                                {note.author && <span className="mr-2">{note.author}</span>}
                                                {note.createdAt && <span>{new Date(note.createdAt).toLocaleString('pt-BR')}</span>}
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma anotação registrada para este contato.</p>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>

            <Card>
                <CardHeader>
                    <CardTitle>Comentários e histórico</CardTitle>
                </CardHeader>
                <CardContent>
                    {id && <CommentsSection resource="contacts" resourceId={id} />}
                </CardContent>
            </Card>

            </div>

            <NewAttendanceModal
                open={attendanceModalOpen}
                onClose={() => setAttendanceModalOpen(false)}
                onCreated={() => {
                    setAttendanceModalOpen(false);
                    fetchContact();
                }}
                defaultContactId={contact.id}
            />
            <NewTaskModal
                open={taskModalOpen}
                onClose={() => setTaskModalOpen(false)}
                onCreated={() => {
                    setTaskModalOpen(false);
                    fetchContact();
                }}
                defaultLink={{
                    id: contact.id,
                    type: 'contact',
                    label: contact.name,
                    description: contact.email ?? contact.phone ?? undefined,
                }}
                fixedContactId={contact.id}
            />
        </ContentWrapper>
    );
};

export default ContactDetail;
