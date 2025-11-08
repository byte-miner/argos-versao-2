import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Case, Task, Atendimento } from '../types';
import { Icons } from '../components/icons/Icons';
import Button from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, formatDate } from '../lib/utils';
import { cn } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';
import CommentsSection from '../components/comments/CommentsSection';
import NewTaskModal from '../components/modals/NewTaskModal';
import ContactInsightCard from '../components/contacts/ContactInsightCard';
import { NewAttendanceModal } from '../components/modals/NewAttendanceModal';
import NewContactModal from '../components/modals/NewContactModal';

const CaseDetailSkeleton: React.FC = () => (
    <div className="space-y-4">
        <div className="flex justify-between items-start">
            <div>
                <Skeleton className="h-4 w-48 mb-2" />
                <Skeleton className="h-8 w-80 mb-2" />
                <Skeleton className="h-4 w-96" />
            </div>
            <div className="flex items-center space-x-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-9 w-9" />
                ))}
            </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
                <div className="flex space-x-6 border-b">
                    <Skeleton className="h-10 w-24" />
                    <Skeleton className="h-10 w-24" />
                </div>
                <Card>
                    <CardContent className="p-3">
                        <Skeleton className="h-48 w-full" />
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-4">
                {Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i}>
                        <CardContent className="p-3">
                            <Skeleton className="h-16 w-full" />
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    </div>
);

const CaseDetail: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [caseData, setCaseData] = useState<Case | null>(null);
    const [activeTab, setActiveTab] = useState('Resumo');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [caseTasks, setCaseTasks] = useState<Task[]>([]);
    const [tasksLoading, setTasksLoading] = useState(true);
    const [tasksError, setTasksError] = useState<string | null>(null);
    const [taskModalOpen, setTaskModalOpen] = useState(false);
    const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
    const [contactModalOpen, setContactModalOpen] = useState(false);
    const [relatedAttendances, setRelatedAttendances] = useState<Atendimento[]>([]);
    const [relatedAttendancesLoading, setRelatedAttendancesLoading] = useState(false);
    const [relatedAttendancesError, setRelatedAttendancesError] = useState<string | null>(null);
    const [relatedCases, setRelatedCases] = useState<Case[]>([]);
    const [relatedCasesLoading, setRelatedCasesLoading] = useState(false);
    const [relatedCasesError, setRelatedCasesError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) {
            setError('Processo não encontrado.');
            setLoading(false);
            return;
        }

        let active = true;
        const fetchCase = async () => {
            setLoading(true);
            try {
                const response = await api.get<Case>(`/cases/${id}`);
                if (!active) {
                    return;
                }
                const data = response.data;
                const sanitized: Case = {
                    ...data,
                    parties: data.parties ?? { author: null, defendant: null },
                };
                setCaseData(sanitized);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch case detail', err);
                setError('Não foi possível carregar os dados do processo.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchCase();
        return () => {
            active = false;
        };
    }, [id]);

    const loadCaseTasks = useCallback(async () => {
        if (!id) {
            return;
        }
        setTasksLoading(true);
        try {
            const response = await api.get<Task[]>('/tasks', { params: { case_id: id } });
            setCaseTasks(response.data);
            setTasksError(null);
        } catch (err) {
            console.error('Failed to fetch tasks for case', err);
            setTasksError('Não foi possível carregar as tarefas deste processo.');
        } finally {
            setTasksLoading(false);
        }
    }, [id]);

    useEffect(() => {
        if (!id) {
            return;
        }
        loadCaseTasks();
    }, [id, loadCaseTasks]);

    const loadRelatedAttendances = useCallback(async (contactId?: string | null, client?: string | null) => {
        if (!contactId && !client) {
            setRelatedAttendances([]);
            return;
        }
        setRelatedAttendancesLoading(true);
        setRelatedAttendancesError(null);
        try {
            const response = await api.get<Atendimento[]>('/attendimentos');
            const filtered = response.data.filter(item => {
                if (contactId && item.contactId) {
                    return item.contactId === contactId;
                }
                if (client) {
                    return item.client.toLowerCase() === (client ?? '').toLowerCase();
                }
                return false;
            });
            setRelatedAttendances(filtered);
        } catch (err) {
            console.error('Failed to load related attendances', err);
            setRelatedAttendancesError('Não foi possível carregar os atendimentos relacionados.');
        } finally {
            setRelatedAttendancesLoading(false);
        }
    }, []);

    const loadRelatedCases = useCallback(async (client?: string | null, currentCaseId?: string) => {
        if (!client) {
            setRelatedCases([]);
            return;
        }
        setRelatedCasesLoading(true);
        setRelatedCasesError(null);
        try {
            const response = await api.get<Case[]>('/cases');
            const filtered = response.data.filter(item =>
                item.client?.toLowerCase() === client.toLowerCase() && item.id !== currentCaseId
            );
            setRelatedCases(filtered);
        } catch (err) {
            console.error('Failed to load related cases', err);
            setRelatedCasesError('Não foi possível carregar outros processos deste cliente.');
        } finally {
            setRelatedCasesLoading(false);
        }
    }, []);

    useEffect(() => {
        if (!caseData) {
            return;
        }
        loadRelatedAttendances(caseData.contactId ?? caseData.contact?.id ?? null, caseData.client ?? null);
        loadRelatedCases(caseData.client ?? null, caseData.id);
    }, [caseData, loadRelatedAttendances, loadRelatedCases]);

    if (loading) {
        return <CaseDetailSkeleton />;
    }

    if (error || !caseData) {
        return (
            <ContentWrapper>
                <div className="p-4 text-center">
                    <p className="text-sm text-red-500">{error ?? 'Processo não encontrado.'}</p>
                    <Button variant="primary" className="mt-4" onClick={() => navigate('/app/processos')}>
                        Voltar para processos
                    </Button>
                </div>
            </ContentWrapper>
        );
    }

    const linkedContactId = caseData.contactId ?? caseData.contact?.id ?? null;
    const processCreationUrl = linkedContactId ? `/app/processos/novo?contactId=${linkedContactId}` : '/app/processos/novo';
    const quickActions = [
        { label: 'Criar tarefa', icon: Icons.Task, action: () => setTaskModalOpen(true) },
        { label: 'Criar processo', icon: Icons.Case, action: () => navigate(processCreationUrl) },
        { label: 'Criar atendimento', icon: Icons.Atendimentos, action: () => setAttendanceModalOpen(true) },
        { label: 'Novo contato', icon: Icons.Contact, action: () => setContactModalOpen(true) },
    ];

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Resumo':
                return (
                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle>Dados do Processo</CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-2 gap-4 text-sm">
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Ação:</span> {caseData.action}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Número:</span> {caseData.caseNumber}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Juízo:</span> {caseData.court}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Valor da causa:</span> {formatCurrency(caseData.value)}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Distribuído em:</span> {formatDate(caseData.distributedDate)}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Criado em:</span> {formatDate(caseData.createdDate)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <CardTitle>Tarefas vinculadas</CardTitle>
                                <Link to="/app/tarefas" className="text-sm text-brand-blue hover:underline">
                                    Gerenciar tarefas
                                </Link>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {tasksLoading ? (
                                    <div className="space-y-3">
                                        {Array.from({ length: 3 }).map((_, index) => (
                                            <div key={index} className="flex items-center justify-between rounded border border-dashed border-gray-200 p-3 dark:border-gray-700">
                                                <div className="flex-1 space-y-2">
                                                    <Skeleton className="h-4 w-48" />
                                                    <Skeleton className="h-3 w-32" />
                                                </div>
                                                <Skeleton className="h-4 w-16" />
                                            </div>
                                        ))}
                                    </div>
                                ) : tasksError ? (
                                    <p className="text-sm text-red-500">{tasksError}</p>
                                ) : caseTasks.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma tarefa vinculada a este processo no momento.</p>
                                ) : (
                                    <ul className="space-y-3">
                                        {caseTasks.map(task => (
                                            <li key={task.id} className="rounded-lg border border-gray-200 px-3 py-3 hover:border-brand-blue/40 dark:border-gray-700">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-gray-800 hover:text-brand-blue dark:text-gray-100">
                                                            {task.title}
                                                        </Link>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                            <span>{task.assignee}</span>
                                                            {task.dueDate && <span>Vence em {new Date(task.dueDate).toLocaleDateString('pt-BR')}</span>}
                                                            <span
                                                                className={cn(
                                                                    'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                                                                    task.status === 'Concluída'
                                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                                                                        : task.status === 'Atrasada'
                                                                            ? 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-200'
                                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200'
                                                                )}
                                                            >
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
                        <Card>
                            <CardHeader>
                                <CardTitle>Comentários e histórico</CardTitle>
                            </CardHeader>
                            <CardContent>
                                {id && <CommentsSection resource="cases" resourceId={id} />}
                            </CardContent>
                        </Card>
                    </div>
                );
            case 'Atividades':
                return (
                    <Card>
                        <CardContent>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma atividade registrada para este processo.</p>
                        </CardContent>
                    </Card>
                );
            case 'Histórico':
                return (
                    <Card>
                        <CardContent>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Histórico em breve.</p>
                        </CardContent>
                    </Card>
                );
            default:
                return null;
        }
    };

    return (
        <ContentWrapper>
            <div className="p-4 space-y-4">
                <header className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
                    <div className="space-y-3">
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center text-sm text-brand-blue transition-colors hover:text-brand-blue/90"
                        >
                            <Icons.ArrowLeft className="w-4 h-4 mr-2" /> Voltar
                        </button>
                        <div className="flex flex-wrap items-center gap-3">
                            <div>
                                <p className="eyebrow">{caseData.caseNumber}</p>
                                <h1 className="mt-1 text-3xl font-semibold text-gray-800 dark:text-gray-100">{caseData.title}</h1>
                            </div>
                            <span
                                className={cn(
                                    'inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide',
                                    caseData.status === 'Arquivado'
                                        ? 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-200'
                                        : caseData.status === 'Suspenso'
                                            ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200'
                                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                                )}
                            >
                                <Icons.Case className="w-3 h-3" />
                                {caseData.status}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                            <span>Cliente:</span>
                            {caseData.contact?.id ? (
                                <Link to={`/app/contatos/${caseData.contact.id}`} className="font-medium text-brand-blue hover:underline">
                                    {caseData.client}
                                </Link>
                            ) : (
                                <span className="font-medium">{caseData.client}</span>
                            )}
                        </div>
                        <dl className="grid grid-cols-1 gap-3 text-sm text-gray-600 dark:text-gray-300 sm:grid-cols-2 lg:grid-cols-4">
                            <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                <dt className="eyebrow">Juízo</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{caseData.court || '—'}</dd>
                            </div>
                            <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                <dt className="eyebrow">Responsável</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{caseData.responsible || 'Não informado'}</dd>
                            </div>
                            <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                <dt className="eyebrow">Valor da causa</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{formatCurrency(caseData.value)}</dd>
                            </div>
                            <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                <dt className="eyebrow">Distribuído em</dt>
                                <dd className="mt-1 font-medium text-gray-800 dark:text-gray-100">{formatDate(caseData.distributedDate)}</dd>
                            </div>
                        </dl>
                        {caseData.description && (
                            <div className="rounded-md border border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50">
                                <p className="eyebrow">Descrição</p>
                                <p
                                    className="mt-1 text-sm text-gray-600 dark:text-gray-300"
                                    style={{
                                        display: '-webkit-box',
                                        WebkitLineClamp: 2,
                                        WebkitBoxOrient: 'vertical',
                                        overflow: 'hidden',
                                    }}
                                >
                                    {caseData.description}
                                </p>
                            </div>
                        )}
                    </div>
                    <div className="flex w-full flex-col gap-3 sm:w-auto sm:min-w-[280px]">
                        <div className="rounded-2xl border border-gray-200 bg-white/80 p-3 shadow-sm dark:border-gray-700 dark:bg-gray-900/60">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                <Button
                                    variant="primary"
                                    className="w-full px-4 py-2 sm:flex-1"
                                    onClick={() => setTaskModalOpen(true)}
                                    disabled={!caseData}
                                >
                                    Nova tarefa
                                </Button>
                                <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-white/80 p-1 sm:justify-end dark:border-gray-700 dark:bg-gray-900/60">
                                    {quickActions.map(action => (
                                        <button
                                            key={action.label}
                                            type="button"
                                            title={action.label}
                                            aria-label={action.label}
                                            onClick={action.action}
                                            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-gray-500 transition hover:bg-brand-blue/10 hover:text-brand-blue focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/60 dark:text-gray-300"
                                        >
                                            <action.icon className="h-5 w-5" />
                                        </button>
                                    ))}
                                </div>
                            </div>
                            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                Passe o mouse sobre os ícones para ver as ações rápidas.
                            </p>
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                    <div className="space-y-4 xl:col-span-2">
                        <div className="border-b border-gray-200 dark:border-gray-700">
                            <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                                {['Resumo', 'Atividades', 'Histórico'].map(tab => (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className={cn(
                                            'whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm',
                                            activeTab === tab
                                                ? 'border-brand-blue text-brand-blue'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                                        )}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </nav>
                        </div>
                        {renderTabContent()}
                    </div>

                    <div className="space-y-4 xl:sticky xl:top-6">
                        <ContactInsightCard
                            contactId={caseData.contactId ?? caseData.contact?.id ?? null}
                            initialContact={
                                caseData.contact
                                    ? {
                                        ...caseData.contact,
                                        email: caseData.contact.email ?? undefined,
                                        phone: caseData.contact.phone ?? undefined,
                                    }
                                    : null
                            }
                        />
                        <Card>
                            <CardHeader className="py-3 px-4 flex items-center justify-between">
                                <CardTitle className="text-base font-medium">Atendimentos relacionados</CardTitle>
                                <Icons.Atendimentos className="w-5 h-5 text-gray-400" />
                            </CardHeader>
                            <CardContent className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300 space-y-3">
                                {relatedAttendancesLoading ? (
                                    <div className="space-y-2">
                                        {Array.from({ length: 3 }).map((_, index) => (
                                            <Skeleton key={index} className="h-12 w-full" />
                                        ))}
                                    </div>
                                ) : relatedAttendancesError ? (
                                    <p className="text-sm text-red-500">{relatedAttendancesError}</p>
                                ) : relatedAttendances.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Nenhum atendimento relacionado encontrado.
                                    </p>
                                ) : (
                                    <ul className="space-y-3">
                                        {relatedAttendances.map(item => (
                                            <li key={item.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <Link to={`/app/atendimentos/${item.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                            {item.title}
                                                        </Link>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                            <span>{formatDate(item.startDate)}</span>
                                                            <span>{item.responsible}</span>
                                                            <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                                {item.status}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <Link to={`/app/atendimentos/${item.id}`} className="text-xs font-medium text-brand-blue hover:underline">
                                                        Detalhes
                                                    </Link>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="py-3 px-4 flex items-center justify-between">
                                <CardTitle className="text-base font-medium">Outros processos do cliente</CardTitle>
                                <Icons.Case className="w-5 h-5 text-gray-400" />
                            </CardHeader>
                            <CardContent className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300 space-y-3">
                                {relatedCasesLoading ? (
                                    <div className="space-y-2">
                                        {Array.from({ length: 3 }).map((_, index) => (
                                            <Skeleton key={index} className="h-12 w-full" />
                                        ))}
                                    </div>
                                ) : relatedCasesError ? (
                                    <p className="text-sm text-red-500">{relatedCasesError}</p>
                                ) : relatedCases.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Nenhum outro processo encontrado para este cliente.
                                    </p>
                                ) : (
                                    <ul className="space-y-3">
                                        {relatedCases.map(item => (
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
                                                        Detalhes
                                                    </Link>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader className="py-3 px-4 flex items-center justify-between">
                                <CardTitle className="text-base font-medium">Tarefas relacionadas ao processo</CardTitle>
                                <Icons.Task className="w-5 h-5 text-gray-400" />
                            </CardHeader>
                            <CardContent className="py-3 px-4 text-sm text-gray-600 dark:text-gray-300 space-y-3">
                                {tasksLoading ? (
                                    <div className="space-y-2">
                                        {Array.from({ length: 3 }).map((_, index) => (
                                            <Skeleton key={index} className="h-12 w-full" />
                                        ))}
                                    </div>
                                ) : tasksError ? (
                                    <p className="text-sm text-red-500">{tasksError}</p>
                                ) : caseTasks.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Nenhuma tarefa vinculada ao processo.
                                    </p>
                                ) : (
                                    <ul className="space-y-3">
                                        {caseTasks.slice(0, 5).map(task => (
                                            <li key={task.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                            {task.title}
                                                        </Link>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                            <span>{task.assignee}</span>
                                                            {task.dueDate && <span>Vence em {new Date(task.dueDate).toLocaleDateString('pt-BR')}</span>}
                                                            <span
                                                                className={cn(
                                                                    'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                                                                    task.status === 'Concluída'
                                                                        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                                                                        : task.status === 'Atrasada'
                                                                            ? 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-200'
                                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200'
                                                                )}
                                                            >
                                                                {task.status}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <Link to={`/app/tarefas/${task.id}`} className="text-xs font-medium text-brand-blue hover:underline">
                                                        Detalhes
                                                    </Link>
                                                </div>
                                            </li>
                                        ))}
                                        {caseTasks.length > 5 && (
                                            <Link to="/app/tarefas" className="block text-xs font-medium text-brand-blue hover:underline">
                                                Ver todas as tarefas
                                            </Link>
                                        )}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
            {caseData && (
                <>
                    <NewTaskModal
                        open={taskModalOpen}
                        onClose={() => setTaskModalOpen(false)}
                        onCreated={() => {
                            setTaskModalOpen(false);
                            loadCaseTasks();
                        }}
                        defaultLink={{
                            id: caseData.id,
                            type: 'case',
                            label: caseData.title,
                            description: caseData.client,
                        }}
                        defaults={{
                            status: 'Pendente',
                        }}
                        fixedContactId={linkedContactId ?? undefined}
                    />
                    <NewAttendanceModal
                        open={attendanceModalOpen}
                        onClose={() => setAttendanceModalOpen(false)}
                        onCreated={() => {
                            setAttendanceModalOpen(false);
                            loadRelatedAttendances(linkedContactId, caseData.client ?? null);
                        }}
                        defaultContactId={linkedContactId ?? undefined}
                    />
                </>
            )}
            <NewContactModal
                open={contactModalOpen}
                onClose={() => setContactModalOpen(false)}
                onCreated={() => setContactModalOpen(false)}
            />
        </ContentWrapper>
    );
};

export default CaseDetail;
