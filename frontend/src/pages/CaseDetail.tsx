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
import { NewAttendanceModal } from '../components/modals/NewAttendanceModal';
import NewContactModal from '../components/modals/NewContactModal';

const CaseDetailSkeleton: React.FC = () => (
    <div className="space-y-4">
        <div className="flex items-start justify-between">
            <div>
                <Skeleton className="mb-2 h-4 w-48" />
                <Skeleton className="mb-2 h-8 w-80" />
                <Skeleton className="h-4 w-96" />
            </div>
            <div className="flex items-center space-x-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-9 w-9" />
                ))}
            </div>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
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
        { label: 'Criar tarefa', icon: Icons.Task, action: () => setTaskModalOpen(true), iconBg: 'bg-emerald-500' },
        { label: 'Criar processo', icon: Icons.Case, action: () => navigate(processCreationUrl), iconBg: 'bg-blue-500' },
        { label: 'Criar atendimento', icon: Icons.Atendimentos, action: () => setAttendanceModalOpen(true), iconBg: 'bg-indigo-500' },
        { label: 'Novo contato', icon: Icons.Contact, action: () => setContactModalOpen(true), iconBg: 'bg-emerald-500' },
    ];

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Resumo':
                return (
                    <div className="space-y-4">
                        {/* Process Data Section */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-200">Dados do Processo</CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-1 p-4 gap-4 text-sm sm:grid-cols-2">
                                <div className="space-y-3">
                                    <div>
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Ação:</span>
                                        <p className="mt-1 text-gray-800 dark:text-gray-200">{caseData.action}</p>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Juízo:</span>
                                        <p className="mt-1 text-gray-800 dark:text-gray-200">{caseData.court}</p>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Distribuído em:</span>
                                        <p className="mt-1 text-gray-800 dark:text-gray-200">{formatDate(caseData.distributedDate)}</p>
                                    </div>
                                </div>
                                <div className="space-y-3">
                                    <div>
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Número:</span>
                                        <p className="mt-1 text-gray-800 dark:text-gray-200">{caseData.caseNumber}</p>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Valor da causa:</span>
                                        <p className="mt-1 text-gray-800 dark:text-gray-200">{formatCurrency(caseData.value)}</p>
                                    </div>
                                    <div>
                                        <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">Criado em:</span>
                                        <p className="mt-1 text-gray-800 dark:text-gray-200">{formatDate(caseData.createdDate)}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Linked Tasks Section */}
                        <Card>
                            <CardHeader className="flex items-center justify-between">
                                <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-200">Tarefas vinculadas</CardTitle>
                                <div className="flex items-center gap-3">
                                    <Link to="/app/tarefas" className="text-sm font-medium text-brand-blue dark:text-light-blue hover:underline">
                                        Gerenciar tarefas
                                    </Link>
                                    <Link to="/app/tarefas" className="text-sm font-medium text-brand-blue dark:text-light-blue hover:underline">
                                        Ver detalhes
                                    </Link>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-3">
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
                                    <ul>
                                        {caseTasks.map(task => (
                                            <li key={task.id} className="border-b border-gray-200 px-4 py-2 dark:border-gray-700">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex-1">
                                                        <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-gray-800 hover:text-brand-blue dark:text-gray-100">
                                                            {task.title}
                                                        </Link>
                                                        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-500 dark:text-gray-400">
                                                            <span>{task.assignee}</span>
                                                            {task.dueDate && (
                                                                <>
                                                                    <span>•</span>
                                                                    <span>Vence em {new Date(task.dueDate).toLocaleDateString('pt-BR')}</span>
                                                                </>
                                                            )}
                                                            <span
                                                                className={cn(
                                                                    'inline-flex items-center rounded px-2 py-0.5 text-[11px] font-medium',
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
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>

                        {/* Comments and History Section */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-200">Comentários e histórico</CardTitle>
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
            <div className="p-2 space-y-3 sm:p-3">
                {/* Header - Full Width */}
                <div className="space-y-2">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="inline-flex items-center text-sm text-brand-blue transition-colors hover:text-brand-blue/90"
                    >
                        <Icons.ArrowLeft className="w-4 h-4 mr-2" /> Voltar
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
                        <div>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{caseData.caseNumber}</p>
                            <h1 className="mt-0.5 text-2xl font-bold leading-tight text-gray-800 dark:text-gray-100">{caseData.title}</h1>
                        </div>
                        <span
                            className={cn(
                                'inline-flex items-center gap-1 rounded px-3 py-1 text-xs font-semibold uppercase tracking-wide',
                                caseData.status === 'Arquivado'
                                    ? 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-200'
                                    : caseData.status === 'Suspenso'
                                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200'
                                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200'
                            )}
                        >
                            {caseData.status}
                        </span>
                    </div>
                </div>

                {/* Two Column Layout - Starting at Case Summary level */}
                <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
                    {/* Left Column - Main Content */}
                    <div className="flex flex-col space-y-4">
                        {/* Case Summary - 5 Info Blocks */}
                        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2 lg:grid-cols-5">
                            <div className="flex flex-col justify-around rounded-md border-2 border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50 shadow-sm h-[90px]">
                                <dt className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Cliente</dt>
                                <dd className="mt-1 text-md font-medium text-gray-800 dark:text-gray-100">
                                    {caseData.contact?.id ? (
                                        <Link to={`/app/contatos/${caseData.contact.id}`} className="text-brand-blue hover:underline">
                                            {caseData.client}
                                        </Link>
                                    ) : (
                                        <span>{caseData.client}</span>
                                    )}
                                </dd>
                            </div>
                            <div className="flex flex-col justify-around rounded-md border-2 border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50 shadow-sm h-[90px]">
                                <dt className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Juízo</dt>
                                <dd className="mt-1 text-md font-medium text-gray-800 dark:text-gray-100">{caseData.court || '—'}</dd>
                            </div>
                            <div className="flex flex-col justify-around rounded-md border-2 border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50 shadow-sm h-[90px]">
                                <dt className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Responsável</dt>
                                <dd className="mt-1 text-md font-medium text-gray-800 dark:text-gray-100">{caseData.responsible || 'Não informado'}</dd>
                            </div>
                            <div className="flex flex-col justify-around rounded-md border-2 border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50 shadow-sm h-[90px]">
                                <dt className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Valor da causa</dt>
                                <dd className="mt-1 text-md font-medium text-gray-800 dark:text-gray-100">{formatCurrency(caseData.value)}</dd>
                            </div>
                            <div className="flex flex-col justify-around rounded-md border-2 border-gray-200 bg-white/80 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/50 shadow-sm h-[90px]">
                                <dt className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">Distribuído em</dt>
                                <dd className="mt-1 text-md font-medium text-gray-800 dark:text-gray-100">{formatDate(caseData.distributedDate)}</dd>
                            </div>
                        </dl>

                        {/* Tab Navigation */}
                        <div className="border-b border-gray-200 dark:border-gray-700">
                            <nav className="-mb-px flex space-x-5" aria-label="Tabs">
                                {['Resumo', 'Atividades', 'Histórico'].map(tab => (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className={cn(
                                            'whitespace-nowrap py-2.5 px-1 border-b-2 font-medium text-sm transition-colors',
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

                        {/* Tab Content */}
                        <div className="flex-1">
                            {renderTabContent()}
                        </div>
                    </div>

                    {/* Right Column - Sidebar */}
                    <div className="flex flex-col space-y-3">
                        {/* Quick Actions */}
                        <Card className="border-2 border-gray-200 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-gray-900/60">
                            <CardHeader className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-3 py-2.5">
                                <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    Ações rápidas
                                </p>
                            </CardHeader>
                            <CardContent className="flex items-center justify-center gap-3 px-3 py-2">
                                {quickActions.map(action => (
                                    <button
                                        key={action.label}
                                        type="button"
                                        aria-label={action.label}
                                        onClick={action.action}
                                        className="group relative flex items-center justify-center transition focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/60"
                                    >
                                        <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${action.iconBg || 'bg-gray-500'} text-white transition-transform group-hover:scale-105`}>
                                            <action.icon className="h-5 w-5" />
                                        </div>
                                        <span className="pointer-events-none absolute bottom-full mb-2 min-w-[110px] translate-y-1 rounded-md bg-gray-900 px-2 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition duration-150 group-hover:translate-y-0 group-hover:opacity-100">
                                            {action.label}
                                        </span>
                                    </button>
                                ))}
                            </CardContent>
                        </Card>

                        {/* Related Services */}
                        <Card className="border border-gray-200 bg-white shadow-md dark:border-gray-900 dark:bg-gray-900">
                            <CardHeader className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-3 py-2.5">
                                <CardTitle className="text-sm font-semibold text-gray-800 dark:text-gray-200">Atendimentos relacionados</CardTitle>
                                <Icons.Atendimentos className="w-5 h-5 text-gray-400" />
                            </CardHeader>
                            <CardContent className="px-3 py-3 text-sm text-gray-600 dark:text-gray-300">
                                {relatedAttendancesLoading ? (
                                    <div className="space-y-2">
                                        {Array.from({ length: 3 }).map((_, index) => (
                                            <Skeleton key={index} className="h-10 w-full" />
                                        ))}
                                    </div>
                                ) : relatedAttendancesError ? (
                                    <p className="text-sm text-red-500">{relatedAttendancesError}</p>
                                ) : relatedAttendances.length === 0 ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Nenhum atendimento relacionado encontrado.
                                    </p>
                                ) : (
                                    <ul className="space-y-2">
                                        {relatedAttendances.slice(0, 3).map(item => (
                                            <li key={item.id} className="rounded-lg border border-gray-200 px-3 py-2 dark:border-gray-700">
                                                <div className="flex items-start justify-between gap-3">
                                                    <div>
                                                        <Link to={`/app/atendimentos/${item.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                            {item.title}
                                                        </Link>
                                                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                            <span>{formatDate(item.startDate)}</span>
                                                            <span>{item.responsible}</span>
                                                            <span className="inline-flex rounded-full bg-gray-100 px-2 py-0.5 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                                {item.status}
                                                            </span>
                                                        </div>
                                                    </div>
                                                    <Link to={`/app/atendimentos/${item.id}`} className="text-xs font-medium text-brand-blue hover:underline">
                                                        Ver
                                                    </Link>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </CardContent>
                        </Card>

                        {/* Other Customer Processes */}
                        <Card className="border border-gray-200 bg-white shadow-md dark:border-gray-900 dark:bg-gray-900">
                            <CardHeader className="flex items-center justify-between border-b border-gray-200 dark:border-gray-700 px-3 py-2.5">
                                <CardTitle className="text-sm font-semibold text-gray-800 dark:text-gray-200">Outros processos do cliente</CardTitle>
                                <Icons.Case className="w-5 h-5 text-gray-400" />
                            </CardHeader>
                            <CardContent className="px-3 py-3 text-sm text-gray-600 dark:text-gray-300">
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
                                    <ul className="space-y-2">
                                        {relatedCases.map(item => (
                                            <li key={item.id} className="rounded-lg border border-gray-200 p-2.5 dark:border-gray-700">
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
