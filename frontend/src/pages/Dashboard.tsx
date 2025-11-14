
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Task, User } from '../types';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';
import { useAuth } from '../hooks/useAuth';
import useUsers from '../hooks/useUsers';
import NewTaskModal from '../components/modals/NewTaskModal';
import { Toaster, useToastState } from '../components/ui/Toast';

type TaskGroupKey = 'Próximas' | 'Hoje' | 'Amanhã' | 'Sem data';

type TaskUpdatePayload = {
    title: string;
    due_date: string | null;
    assignee_id: number | null;
    status: Task['status'];
    related_case: string | null;
    case_id: string | null | undefined;
    contact_id: string | null | undefined;
    atendimento_id: string | null | undefined;
    notes: string | null;
    is_public: boolean;
};

const normalizeDate = (value: Date) => {
    const normalized = new Date(value);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
};

const parseTaskDate = (value: string | null) => {
    if (!value) {
        return null;
    }
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

const groupTasksByDueDate = (items: Task[]) => {
    const groups: Record<TaskGroupKey, Task[]> = {
        'Próximas': [],
        'Hoje': [],
        'Amanhã': [],
        'Sem data': [],
    };

    const today = normalizeDate(new Date());
    const tomorrow = normalizeDate(new Date(today));
    tomorrow.setDate(today.getDate() + 1);

    items.forEach(task => {
        const dueDate = parseTaskDate(task.dueDate);
        let bucket: TaskGroupKey = 'Sem data';

        if (dueDate) {
            const normalizedDue = normalizeDate(dueDate);
            if (isSameDay(normalizedDue, today)) {
                bucket = 'Hoje';
            } else if (isSameDay(normalizedDue, tomorrow)) {
                bucket = 'Amanhã';
            } else {
                bucket = 'Próximas';
            }
        }

        groups[bucket].push(task);
    });

    return groups;
};

const formatTaskDate = (value: string | null) => {
    const parsed = parseTaskDate(value);
    if (!parsed) {
        return 'Sem data definida';
    }
    return parsed.toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
    });
};

const formatTableDate = (value: string | null) => {
    const parsed = parseTaskDate(value);
    if (!parsed) {
        return '-';
    }
    return parsed.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
    });
};

const buildTaskUpdatePayload = (
    task: Task,
    overrides: Partial<TaskUpdatePayload> = {}
): TaskUpdatePayload => ({
    title: task.title,
    due_date: task.dueDate,
    assignee_id: task.assigneeId ?? null,
    status: task.status,
    related_case: task.relatedCase ?? 'Sem vínculo',
    case_id: task.caseId ?? null,
    contact_id: task.contactId ?? null,
    atendimento_id: task.atendimentoId ?? null,
    notes: task.notes ?? null,
    is_public: task.isPublic,
    ...overrides,
});

const statsHighlights = [
    {
        label: 'Atendimentos ativos',
        value: '1',
        icon: Icons.Atendimentos,
        tone: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
    },
    {
        label: 'Honorários a faturar',
        value: 'R$ 0,00',
        icon: Icons.Financeiro,
        tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
    },
    {
        label: 'Despesas a faturar',
        value: 'R$ 0,00',
        icon: Icons.Pecas,
        tone: 'bg-amber-50 text-amber-700 dark:bg-amber-900/40 dark:text-amber-200',
    },
    {
        label: 'Horas registradas (30d)',
        value: '0h',
        icon: Icons.Indicadores,
        tone: 'bg-brand-blue/10 text-brand-blue dark:bg-brand-blue/40 dark:text-brand-blue/80',
    },
];

const remindersSections = [
    {
        title: 'Hoje',
        items: [] as Array<{ time: string; title: string; context?: string }>,
    },
    {
        title: 'Amanhã',
        items: [] as Array<{ time: string; title: string; context?: string }>,
    },
    {
        title: 'Próximos',
        items: [
            {
                time: '10 nov',
                title: 'Ligar para cliente, solicitar documentos',
                context: 'Planejamento previdenciário',
            },
        ],
    },
];

const DashboardSkeleton: React.FC = () => (
    <div className="space-y-6 p-4 lg:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-8 w-64" />
            </div>
            <div className="flex items-center gap-2">
                <Skeleton className="h-10 w-10 rounded-full" />
                <Skeleton className="h-10 w-10 rounded-full" />
            </div>
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
        <div className="grid gap-6 lg:grid-cols-2">
            {[...Array(4)].map((_, index) => (
                <Skeleton key={index} className="h-56 w-full rounded-2xl" />
            ))}
        </div>
    </div>
);

type ReassignModalProps = {
    open: boolean;
    task: Task | null;
    users: User[];
    isLoading: boolean;
    error: string | null;
    onClose: () => void;
    onSelect: (user: User) => void;
    isSubmitting: boolean;
};

const ReassignModal: React.FC<ReassignModalProps> = ({
    open,
    task,
    users,
    isLoading,
    error,
    onClose,
    onSelect,
    isSubmitting,
}) => {
    if (!open || !task) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-sm">
            <div className="absolute inset-0" onClick={onClose} />
            <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
                <div className="flex items-start justify-between gap-4">
                    <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-500 dark:text-gray-400">
                            Reatribuir
                        </p>
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{task.title}</h3>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Escolha um responsável para esta tarefa.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                        aria-label="Fechar modal"
                    >
                        <Icons.X className="h-5 w-5" />
                    </button>
                </div>

                <div className="mt-4 space-y-3">
                    {isLoading && (
                        <div className="space-y-2">
                            {[...Array(3)].map((_, index) => (
                                <Skeleton key={index} className="h-11 w-full rounded-xl" />
                            ))}
                        </div>
                    )}

                    {!isLoading && error && (
                        <p className="rounded-lg bg-rose-50/80 p-3 text-sm text-rose-600 dark:bg-rose-900/30 dark:text-rose-200">
                            {error}
                        </p>
                    )}

                    {!isLoading && !error && users.length === 0 && (
                        <p className="rounded-lg bg-gray-50/80 p-3 text-sm text-gray-500 dark:bg-gray-900/60 dark:text-gray-300">
                            Nenhum usuário disponível para reatribuição.
                        </p>
                    )}

                    {!isLoading && users.length > 0 && (
                        <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                            {users.map(user => (
                                <button
                                    key={user.id}
                                    type="button"
                                    disabled={isSubmitting}
                                    onClick={() => onSelect(user)}
                                    className={cn(
                                        'w-full rounded-xl border border-gray-200 px-3 py-2 text-left transition hover:border-brand-blue/40 hover:bg-blue-50/60 dark:border-gray-700 dark:hover:border-brand-blue/60 dark:hover:bg-blue-900/20',
                                        isSubmitting && 'opacity-70'
                                    )}
                                >
                                    <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{user.name}</p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const Dashboard: React.FC = () => {
    const navigate = useNavigate();
    const { user, isLoading: authLoading } = useAuth();
    const { users: teamUsers, loading: usersLoading, error: usersError } = useUsers();
    const { toasts, addToast, removeToast } = useToastState();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
    const [isReassignModalOpen, setIsReassignModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [completingTaskId, setCompletingTaskId] = useState<string | null>(null);
    const [reassigningTaskId, setReassigningTaskId] = useState<string | null>(null);
    const [completedHighlights, setCompletedHighlights] = useState<Record<string, boolean>>({});
    const [reassignedHighlights, setReassignedHighlights] = useState<Record<string, boolean>>({});

    const filterVisibleTasks = useCallback(
        (items: Task[]) => {
            if (authLoading) {
                return items;
            }
            if (!user) {
                return items.filter(task => task.isPublic);
            }
            return items.filter(task => task.isPublic || task.assigneeId === user.id);
        },
        [user, authLoading]
    );

    const fetchTasks = useCallback(async () => {
        setLoading(true);
        try {
            const tasksResponse = await api.get('/tasks');
            setTasks(filterVisibleTasks(tasksResponse.data));
        } catch (error) {
            console.error('Failed to fetch dashboard data', error);
        } finally {
            setLoading(false);
        }
    }, [filterVisibleTasks]);

    useEffect(() => {
        void fetchTasks();
    }, [fetchTasks]);

    const pendingTasks = tasks.filter(
        t => t.status === 'Pendente' || t.status === 'Atrasada' || completedHighlights[t.id]
    );
    const taskGroups = useMemo(() => groupTasksByDueDate(pendingTasks), [pendingTasks]);
    const taskGroupOrder: TaskGroupKey[] = ['Hoje', 'Amanhã', 'Próximas', 'Sem data'];

    const activityBreakdown = useMemo(() => ({
        completed: tasks.filter(t => t.status === 'Concluída').length,
        late: tasks.filter(t => t.status === 'Atrasada').length,
        todo: tasks.filter(t => t.status === 'Pendente').length,
    }), [tasks]);

    const activitySegments = [
        { label: 'Concluídas', value: activityBreakdown.completed, color: 'bg-emerald-500' },
        { label: 'Atrasadas', value: activityBreakdown.late, color: 'bg-rose-500' },
        { label: 'A concluir', value: activityBreakdown.todo, color: 'bg-blue-500' },
    ];
    const totalActivities = Math.max(
        activityBreakdown.completed + activityBreakdown.late + activityBreakdown.todo,
        1
    );

    const processesSummary = {
        total: 1073,
        withoutMovement: 1072,
        withMovement: 1,
    };

    const reminders = remindersSections;

    const handleOpenNewTaskModal = () => setIsNewTaskModalOpen(true);
    const handleTaskModalClose = () => setIsNewTaskModalOpen(false);
    const handleTaskCreated = () => {
        setIsNewTaskModalOpen(false);
        void fetchTasks();
    };

    const handleCompleteTask = async (task: Task) => {
        if (!task.assigneeId) {
            console.warn('Não é possível concluir uma tarefa sem responsável definido.');
            return;
        }
        setCompletingTaskId(task.id);
        try {
            const payload = buildTaskUpdatePayload(task, { status: 'Concluída' });
            await api.put(`/tasks/${task.id}`, payload);
            setTasks(prev => prev.map(current => current.id === task.id ? { ...current, status: 'Concluída' } : current));
            setCompletedHighlights(prev => ({ ...prev, [task.id]: true }));
            addToast({
                title: 'Tarefa concluída',
                description: `${task.title} foi marcada como finalizada.`,
                variant: 'success',
            });
        } catch (error) {
            console.error('Failed to conclude task', error);
            addToast({
                title: 'Falha ao concluir tarefa',
                description: 'Tente novamente em instantes.',
                variant: 'error',
            });
        } finally {
            setCompletingTaskId(null);
        }
    };

    const handleOpenReassignModal = (task: Task) => {
        setSelectedTask(task);
        setIsReassignModalOpen(true);
    };

    const handleCloseReassignModal = () => {
        setIsReassignModalOpen(false);
        setSelectedTask(null);
    };

    const handleReassignSelection = async (newOwner: User) => {
        if (!selectedTask) {
            return;
        }
        const taskId = selectedTask.id;
        setReassigningTaskId(taskId);
        handleCloseReassignModal();
        try {
            const payload = buildTaskUpdatePayload(selectedTask, { assignee_id: newOwner.id });
            await api.put(`/tasks/${taskId}`, payload);
            setTasks(prev => prev.map(task => task.id === taskId ? { ...task, assigneeId: newOwner.id, assignee: newOwner.name } : task));
            setReassignedHighlights(prev => ({ ...prev, [taskId]: true }));
            addToast({
                title: 'Tarefa reatribuída',
                description: `${selectedTask.title} agora está com ${newOwner.name}.`,
                variant: 'info',
            });
        } catch (error) {
            console.error('Failed to reassign task', error);
            addToast({
                title: 'Falha ao reatribuir tarefa',
                description: 'Tente novamente em instantes.',
                variant: 'error',
            });
        } finally {
            setReassigningTaskId(null);
        }
    };

    const buildContextBadges = (task: Task) => {
        const badges: Array<{
            id: string;
            label: string;
            to?: string;
            icon?: React.ReactNode;
            tone: string;
        }> = [];

        if (task.case) {
            badges.push({
                id: `case-${task.case.id}`,
                label: task.case.title,
                to: `/app/processos/${task.case.id}`,
                icon: <Icons.Case className="w-3.5 h-3.5" />,
                tone: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
            });
        }

        if (task.atendimento) {
            badges.push({
                id: `atendimento-${task.atendimento.id}`,
                label: task.atendimento.title,
                to: `/app/atendimentos`,
                icon: <Icons.Atendimentos className="w-3.5 h-3.5" />,
                tone: 'bg-brand-blue/20 text-brand-blue dark:bg-brand-blue/40 dark:text-brand-blue/80',
            });
        }

        if (task.contact) {
            badges.push({
                id: `contact-${task.contact.id}`,
                label: task.contact.name,
                to: `/app/contatos`,
                icon: <Icons.Contact className="w-3.5 h-3.5" />,
                tone: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
            });
        }

        if (badges.length === 0 && task.relatedCase) {
            badges.push({
                id: `related-${task.id}`,
                label: task.relatedCase,
                tone: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
            });
        }

        return badges;
    };

    if (loading) {
        return <ContentWrapper><DashboardSkeleton /></ContentWrapper>;
    }
    
    return (
        <ContentWrapper>
            <div className="p-4 lg:p-6">
                <div className="space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <h2 className="text-3xl font-semibold text-gray-900 dark:text-gray-100">Área de trabalho</h2>
                    </div>

                    <div className="space-y-6">
                        {/* KPI Cards Section */}
                        <Card className="rounded-2xl border-2 border-gray-200 bg-white/90 shadow-sm dark:border-[#1C222D] dark:bg-gray-900">
                            <CardContent className="p-6">
                                <div className="flex flex-wrap gap-4 lg:gap-6">
                                    <Card className="flex-1 min-w-[200px] rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm">
                                        <CardHeader className="flex items-center justify-between border-b-0 p-4 pb-0">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                <CardTitle className="text-sm font-semibold text-gray-900 dark:text-gray-100">Tarefas Concluídas</CardTitle>
                                            </div>
                                            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                                <Icons.MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </CardHeader>
                                        <CardContent className="p-4 pt-3">
                                            <div className="flex items-center justify-between mb-2">
                                                <p className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100">
                                                    125,450
                                                </p>
                                                <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900/30 rounded-md px-2 py-1">
                                                    <svg className="w-3.5 h-3.5 text-green-600 dark:text-green-400" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M2 10 L6 6 L9 9 L14 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        <path d="M11 4 H14 V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                    <span className="text-xs font-semibold text-green-600 dark:text-green-400">20%</span>
                                                </div>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Tarefas finalizadas no último mês
                                            </p>
                                        </CardContent>
                                    </Card>

                                    <Card className="flex-1 min-w-[200px] rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm">
                                        <CardHeader className="flex items-center justify-between border-b-0 p-4 pb-0">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                <CardTitle className="text-sm font-semibold text-gray-900 dark:text-gray-100">Tarefas em Progresso</CardTitle>
                                            </div>
                                            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                                <Icons.MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </CardHeader>
                                        <CardContent className="p-4 pt-3">
                                            <div className="flex items-center justify-between mb-2">
                                                <p className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100">
                                                    1,200
                                                </p>
                                                <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900/30 rounded-md px-2 py-1">
                                                    <svg className="w-3.5 h-3.5 text-green-600 dark:text-green-400" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M2 10 L6 6 L9 9 L14 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        <path d="M11 4 H14 V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                    <span className="text-xs font-semibold text-green-600 dark:text-green-400">20%</span>
                                                </div>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Atualmente em trabalho
                                            </p>
                                        </CardContent>
                                    </Card>

                                    <Card className="flex-1 min-w-[200px] rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm">
                                        <CardHeader className="flex items-center justify-between border-b-0 p-4 pb-0">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                <CardTitle className="text-sm font-semibold text-gray-900 dark:text-gray-100">Aprovações Pendentes</CardTitle>
                                            </div>
                                            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                                <Icons.MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </CardHeader>
                                        <CardContent className="p-4 pt-3">
                                            <div className="flex items-center justify-between mb-2">
                                                <p className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100">
                                                    450
                                                </p>
                                                <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900/30 rounded-md px-2 py-1">
                                                    <svg className="w-3.5 h-3.5 text-green-600 dark:text-green-400" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M2 10 L6 6 L9 9 L14 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        <path d="M11 4 H14 V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                    <span className="text-xs font-semibold text-green-600 dark:text-green-400">20%</span>
                                                </div>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Tarefas aguardando revisão
                                            </p>
                                        </CardContent>
                                    </Card>

                                    <Card className="flex-1 min-w-[200px] rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm">
                                        <CardHeader className="flex items-center justify-between border-b-0 p-4 pb-0">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                <CardTitle className="text-sm font-semibold text-gray-900 dark:text-gray-100">Tarefas Atrasadas</CardTitle>
                                            </div>
                                            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                                <Icons.MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </CardHeader>
                                        <CardContent className="p-4 pt-3">
                                            <div className="flex items-center justify-between mb-2">
                                                <p className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100">
                                                    12
                                                </p>
                                                <div className="flex items-center gap-1 bg-green-100 dark:bg-green-900/30 rounded-md px-2 py-1">
                                                    <svg className="w-3.5 h-3.5 text-green-600 dark:text-green-400" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M2 10 L6 6 L9 9 L14 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        <path d="M11 4 H14 V7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                    <span className="text-xs font-semibold text-green-600 dark:text-green-400">20%</span>
                                                </div>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Prazos perdidos este mês
                                            </p>
                                        </CardContent>
                                    </Card>

                                    <Card className="flex-1 min-w-[200px] rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm">
                                        <CardHeader className="flex items-center justify-between border-b-0 p-4 pb-0">
                                            <div className="flex items-center gap-2">
                                                <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                <CardTitle className="text-sm font-semibold text-gray-900 dark:text-gray-100">Novas Tarefas Atribuídas</CardTitle>
                                            </div>
                                            <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                                <Icons.MoreHorizontal className="w-4 h-4" />
                                            </button>
                                        </CardHeader>
                                        <CardContent className="p-4 pt-3">
                                            <div className="flex items-center justify-between mb-2">
                                                <p className="text-3xl lg:text-4xl font-bold text-gray-900 dark:text-gray-100">
                                                    980
                                                </p>
                                                <div className="flex items-center gap-1 bg-red-100 dark:bg-red-900/30 rounded-md px-2 py-1">
                                                    <svg className="w-3.5 h-3.5 text-red-600 dark:text-red-400" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                        <path d="M2 6 L6 10 L9 7 L14 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                        <path d="M11 12 H14 V9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                                                    </svg>
                                                    <span className="text-xs font-semibold text-red-600 dark:text-red-400">20%</span>
                                                </div>
                                            </div>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                Tarefas atribuídas este mês
                                            </p>
                                        </CardContent>
                                    </Card>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Tasks Table Section */}
                        <Card className="rounded-2xl border-2 border-gray-200 bg-white/90 shadow-sm dark:border-[#1C222D] dark:bg-gray-900">
                            <CardHeader className="flex flex-wrap items-start gap-4 border-b-0 p-6 pb-0">
                                <div>                 
                                    <CardTitle className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Tarefas</CardTitle>
                                </div>
                                <div className="ml-auto flex flex-wrap gap-2">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={handleOpenNewTaskModal}
                                        className="rounded-lg bg-gray-200 px-4 text-sm font-medium dark:bg-gray-800 dark:text-gray-200"
                                    >
                                        Nova tarefa
                                    </Button>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-6 p-6">
                                {pendingTasks.length === 0 && (
                                    <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50/80 p-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-300">
                                        Tudo em dia! Nenhuma tarefa pendente no momento.
                                    </div>
                                )}
                                {taskGroupOrder.map(group => {
                                    const currentTasks = taskGroups[group];
                                    if (!currentTasks || currentTasks.length === 0) {
                                        return null;
                                    }
                                    return (
                                        <section key={group} className="space-y-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-4 h-4 bg-brand-blue rounded flex-shrink-0"></div>
                                                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                                                    {group}
                                                </h3>
                                                <span className="text-sm text-gray-500 dark:text-gray-400">
                                                    {currentTasks.length}
                                                </span>
                                                <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                                    <Icons.MoreHorizontal className="w-4 h-4" />
                                                </button>
                                            </div>
                                            <div className="overflow-x-auto rounded-lg">
                                                <table className="w-full text-sm text-left">
                                                    <thead className="text-xs text-gray-400 dark:text-gray-400 bg-gray-200/50 dark:bg-gray-700">
                                                        <tr>
                                                            <th className="p-3 font-bold text-gray-400 dark:text-gray-300">Nomeie a tarefa</th>
                                                            <th className="p-3 font-bold text-gray-400 dark:text-gray-300">Cedente</th>
                                                            <th className="p-3 font-bold text-gray-400 dark:text-gray-300">Data de início</th>
                                                            <th className="p-3 font-bold text-gray-400 dark:text-gray-300">Data de vencimento</th>
                                                            <th className="p-3 font-bold text-gray-400 dark:text-gray-300">Pessoas</th>
                                                            <th className="p-3 font-bold text-gray-400 dark:text-gray-300">Status</th>
                                                            <th className="p-3 font-bold text-gray-400 dark:text-gray-300">Ações</th>
                                                        </tr>
                                                    </thead>
                                                    <tbody>
                                                        {currentTasks.map(task => {
                                                            const isTaskCompleting = completingTaskId === task.id;
                                                            const isTaskReassigning = reassigningTaskId === task.id;
                                                            const isTaskCompletedHighlight = completedHighlights[task.id];
                                                            const isTaskReassignedHighlight = reassignedHighlights[task.id] && !isTaskCompletedHighlight;
                                                            const disableActions = isTaskReassignedHighlight || isTaskCompleting;
                                                            const assigneeInitials = task.assignee ? task.assignee.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'NA';
                                                            
                                                            const rowClasses = cn(
                                                                'border-b dark:border-gray-700',
                                                                isTaskCompletedHighlight && 'bg-emerald-50/80 dark:bg-emerald-900/30',
                                                                !isTaskCompletedHighlight && isTaskReassignedHighlight && 'bg-sky-50/80 dark:bg-sky-900/30'
                                                            );

                                                            return (
                                                                <tr key={task.id} className={rowClasses}>
                                                                    <td className="p-3">
                                                                        <Link
                                                                            to={`/app/tarefas/${task.id}`}
                                                                            className="font-semibold text-gray-700 dark:text-gray-200 hover:text-brand-blue transition-colors"
                                                                        >
                                                                            {task.title}
                                                                        </Link>
                                                                    </td>
                                                                    <td className="p-3">
                                                                        <div className="flex items-center gap-2">
                                                                            <div className="w-8 h-8 rounded-full bg-brand-blue text-white text-xs font-semibold flex items-center justify-center border-2 border-white dark:border-gray-800 relative">
                                                                                {assigneeInitials}
                                                                                <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-white dark:border-gray-800"></div>
                                                                            </div>
                                                                            <span className="text-gray-700 dark:text-gray-200">{task.assignee}</span>
                                                                        </div>
                                                                    </td>
                                                                    <td className="p-3 text-gray-500 dark:text-gray-300">
                                                                        {formatTableDate(task.dueDate)}
                                                                    </td>
                                                                    <td className="p-3 text-gray-500 dark:text-gray-300">
                                                                        {formatTableDate(task.dueDate)}
                                                                    </td>
                                                                    <td className="p-3">
                                                                        <div className="flex items-center -space-x-2">
                                                                            <div className="w-6 h-6 rounded-full bg-brand-blue text-white text-[10px] font-semibold flex items-center justify-center border-2 border-white dark:border-gray-800">
                                                                                {assigneeInitials}
                                                                            </div>
                                                                            {task.assignee && task.assignee !== 'Não atribuído' && (
                                                                                <div className="w-6 h-6 rounded-full bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-[10px] font-semibold flex items-center justify-center border-2 border-white dark:border-gray-800">
                                                                                    {assigneeInitials[0]}
                                                                                </div>
                                                                            )}
                                                                        </div>
                                                                    </td>
                                                                    <td className="p-3">
                                                                        <span className={cn(
                                                                            'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium',
                                                                            task.status === 'Atrasada'
                                                                                ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-200'
                                                                                : task.status === 'Concluída'
                                                                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-200'
                                                                                : task.status === 'Pendente'
                                                                                ? 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200'
                                                                                : 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300'
                                                                        )}>
                                                                            {task.status || 'Pendente'}
                                                                        </span>
                                                                    </td>
                                                                    <td className="p-3">
                                                                        <div className="flex items-center gap-2">
                                                                            <button
                                                                                type="button"
                                                                                title="Concluir tarefa"
                                                                                aria-label="Concluir tarefa"
                                                                                disabled={disableActions}
                                                                                onClick={() => handleCompleteTask(task)}
                                                                                className={cn(
                                                                                    'rounded-md bg-emerald-500 p-2 text-white transition hover:bg-emerald-600 dark:bg-emerald-600 dark:hover:bg-emerald-700',
                                                                                    (isTaskCompleting || isTaskReassignedHighlight) && 'opacity-50 cursor-not-allowed'
                                                                                )}
                                                                            >
                                                                                <Icons.CheckCircle className={cn('h-4 w-4', isTaskCompleting && 'animate-pulse')} />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                title="Editar tarefa"
                                                                                aria-label="Editar tarefa"
                                                                                disabled={disableActions}
                                                                                onClick={() => navigate(`/app/tarefas/${task.id}`)}
                                                                                className={cn(
                                                                                    'rounded-md bg-gray-500 p-2 text-white transition hover:bg-gray-600 dark:bg-gray-600 dark:hover:bg-gray-700',
                                                                                    isTaskReassignedHighlight && 'opacity-50 cursor-not-allowed'
                                                                                )}
                                                                            >
                                                                                <Icons.Edit className="h-4 w-4" />
                                                                            </button>
                                                                            <button
                                                                                type="button"
                                                                                title="Reatribuir tarefa"
                                                                                aria-label="Reatribuir tarefa"
                                                                                disabled={disableActions || isTaskReassigning}
                                                                                onClick={() => handleOpenReassignModal(task)}
                                                                                className={cn(
                                                                                    'rounded-md bg-sky-500 p-2 text-white transition hover:bg-sky-600 dark:bg-sky-600 dark:hover:bg-sky-700',
                                                                                    isTaskReassigning && 'opacity-70'
                                                                                )}
                                                                            >
                                                                                <Icons.Contatos className={cn('h-4 w-4', isTaskReassigning && 'animate-pulse')} />
                                                                            </button>
                                                                        </div>
                                                                    </td>
                                                                </tr>
                                                            );
                                                        })}
                                                    </tbody>
                                                </table>
                                            </div>
                                        </section>
                                    );
                                })}
                            </CardContent>
                        </Card>

                        {/* Charts Section */}
                        <div className="grid gap-6 lg:grid-cols-2">
                                    {/* Monthly Productivity Overview */}
                                    <Card className="rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm">
                                        <CardHeader className="border-b-0 p-6 pb-0">
                                            <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
                                                Visão Geral de Produtividade Mensal
                                            </CardTitle>
                                            <p className="text-sm text-gray-500 dark:text-gray-400">
                                                Acompanhe o progresso e as taxas de conclusão das tarefas ao longo do tempo.
                                            </p>
                                        </CardHeader>
                                        <CardContent className="p-6">
                                            <ResponsiveContainer width="100%" height={300}>
                                                <BarChart
                                                    data={[
                                                        { month: 'Jan', Pending: 14560, Completed: 21238 },
                                                        { month: 'Fev', Pending: 15200, Completed: 22800 },
                                                        { month: 'Mar', Pending: 13800, Completed: 24500 },
                                                        { month: 'Abr', Pending: 16200, Completed: 25800 },
                                                        { month: 'Mai', Pending: 14800, Completed: 27200 },
                                                        { month: 'Jun', Pending: 15500, Completed: 26500 },
                                                        { month: 'Jul', Pending: 14200, Completed: 24800 },
                                                        { month: 'Ago', Pending: 16800, Completed: 28200 },
                                                        { month: 'Set', Pending: 15200, Completed: 27500 },
                                                    ]}
                                                    margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                                                >
                                                    <defs>
                                                        <linearGradient id="gradPending" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="#6366f1" stopOpacity={1} />
                                                            <stop offset="100%" stopColor="#4f46e5" stopOpacity={1} />
                                                        </linearGradient>
                                                        <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="0%" stopColor="#a7a9fc" stopOpacity={1} />
                                                            <stop offset="100%" stopColor="#818cf8" stopOpacity={1} />
                                                        </linearGradient>
                                                    </defs>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                                                    <XAxis dataKey="month" stroke="#9ca3af" />
                                                    <YAxis stroke="#9ca3af" domain={[0, 3000]} ticks={[0, 500, 1500, 2000, 2500, 3000]} />
                                                    <Tooltip
                                                        contentStyle={{
                                                            backgroundColor: 'white',
                                                            border: '1px solid #e5e7eb',
                                                            borderRadius: '8px',
                                                            padding: '12px',
                                                        }}
                                                        formatter={(value: number, name: string) => {
                                                            const formatted = value.toLocaleString('pt-BR');
                                                            return [formatted, name === 'Completed' ? 'Tarefas Concluídas' : 'Tarefas Pendentes'];
                                                        }}
                                                        labelFormatter={(label) => `Domingo, 01 ${label} 2025`}
                                                    />
                                                    <Bar dataKey="Pending" stackId="a" fill="url(#gradPending)" radius={[0, 0, 0, 0]} />
                                                    <Bar dataKey="Completed" stackId="a" fill="url(#gradCompleted)" radius={[8, 8, 0, 0]} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </CardContent>
                                    </Card>

                                    {/* Task Distribution & Activity */}
                                    <Card className="rounded-lg border border-gray-200/80 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm">
                                        <CardHeader className="border-b-0 p-6 pb-0">
                                            <div className="flex items-start w-full justify-between mb-2">
                                                <div>
                                                    <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-1">
                                                        Distribuição de Tarefas e Atividade
                                                    </CardTitle>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                                        Monitore o status das tarefas em tempo real.
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                                                        <Icons.Refresh className="w-4 h-4" />
                                                    </button>
                                                    <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
                                                        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                            <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                                                        </svg>
                                                    </button>
                                                </div>
                                            </div>
                                        </CardHeader>
                                        <CardContent className="p-6 space-y-4">
                                            {/* Priority Metrics - First Row */}
                                            <div className="grid grid-cols-3 gap-3">
                                                <div className="flex flex-col p-3 bg-white dark:bg-gray-900 rounded-lg">
                                                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Prioridade Alta</span>
                                                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">819</span>
                                                </div>
                                                <div className="flex flex-col p-3 bg-white dark:bg-gray-900 rounded-lg">
                                                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Prioridade Média</span>
                                                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">182</span>
                                                </div>
                                                <div className="flex flex-col p-3 bg-white dark:bg-gray-900 rounded-lg">
                                                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Prioridade Baixa</span>
                                                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">981</span>
                                                </div>
                                            </div>

                                            {/* Activity Metrics - Second Row */}
                                            <div className="grid grid-cols-3 gap-3">
                                                <div className="flex flex-col p-3 bg-white dark:bg-gray-900 rounded-lg">
                                                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Atribuídas Hoje</span>
                                                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                                        721<span className="text-xs font-normal text-gray-400 dark:text-gray-500">/10,000</span>
                                                    </span>
                                                </div>
                                                <div className="flex flex-col p-3 bg-white dark:bg-gray-900 rounded-lg">
                                                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Com Comentários</span>
                                                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                                        25<span className="text-xs font-normal text-gray-400 dark:text-gray-500">/10,000</span>
                                                    </span>
                                                </div>
                                                <div className="flex flex-col p-3 bg-white dark:bg-gray-900 rounded-lg">
                                                    <span className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">Tarefas Reabertas</span>
                                                    <span className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                                        825<span className="text-xs font-normal text-gray-400 dark:text-gray-500">/10,000</span>
                                                    </span>
                                                </div>
                                            </div>

                                            {/* Activity Chart */}
                                            <div className="pt-4">
                                                <ResponsiveContainer width="100%" height={100}>
                                                    <BarChart
                                                        data={[
                                                            { value: 65, peak: 95 },
                                                            { value: 45, peak: 85 },
                                                            { value: 35, peak: 75 },
                                                            { value: 55, peak: 90 },
                                                            { value: 70, peak: 100 },
                                                            { value: 50, peak: 88 },
                                                            { value: 40, peak: 80 },
                                                            { value: 60, peak: 92 },
                                                            { value: 75, peak: 98 },
                                                            { value: 55, peak: 87 },
                                                            { value: 45, peak: 82 },
                                                            { value: 65, peak: 94 },
                                                            { value: 80, peak: 100 },
                                                            { value: 50, peak: 85 },
                                                            { value: 40, peak: 78 },
                                                            { value: 70, peak: 96 },
                                                            { value: 55, peak: 89 },
                                                            { value: 45, peak: 83 },
                                                            { value: 60, peak: 91 },
                                                            { value: 75, peak: 99 },
                                                            { value: 50, peak: 86 },
                                                            { value: 35, peak: 76 },
                                                            { value: 65, peak: 93 },
                                                            { value: 80, peak: 100 },
                                                            { value: 55, peak: 88 },
                                                            { value: 45, peak: 81 },
                                                            { value: 70, peak: 97 },
                                                            { value: 50, peak: 84 },
                                                        ]}
                                                        margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
                                                    >
                                                        <defs>
                                                            <linearGradient id="gradPeak" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="0%" stopColor="#a7a9fc" stopOpacity={0.3} />
                                                                <stop offset="100%" stopColor="#818cf8" stopOpacity={0.3} />
                                                            </linearGradient>
                                                            <linearGradient id="gradValue" x1="0" y1="0" x2="0" y2="1">
                                                                <stop offset="0%" stopColor="#6366f1" stopOpacity={1} />
                                                                <stop offset="100%" stopColor="#4f46e5" stopOpacity={1} />
                                                            </linearGradient>
                                                        </defs>
                                                        <Bar 
                                                            dataKey="peak" 
                                                            fill="url(#gradPeak)" 
                                                            radius={[8, 8, 8, 8]}
                                                        />
                                                        <Bar 
                                                            dataKey="value" 
                                                            fill="url(#gradValue)" 
                                                            radius={[8, 8, 8, 8]}
                                                        />
                                                    </BarChart>
                                                </ResponsiveContainer>
                                            </div>
                                        </CardContent>
                                    </Card>
                                </div>

                        {/* Charts Section */}
                        <div className="grid gap-6 lg:grid-cols-2">
                            <Card className="rounded-2xl border-2 border-gray-200 bg-white/90 transition hover:-translate-y-0.5 hover:shadow-md dark:border-[#1C222D] dark:bg-gray-900">
                                <CardHeader className="flex items-start justify-between gap-4 border-b-0 p-6 pb-0">
                                    <div>
                                        <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">Processos e casos</CardTitle>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Resumo dos últimos 30 dias.</p>
                                    </div>
                                    <Link to="/app/processos" className="text-sm font-medium text-brand-blue hover:underline">
                                        Ver todos
                                    </Link>
                                </CardHeader>
                                <CardContent className="space-y-5 p-6">
                                    <Link to="/app/processos" className="group inline-flex flex-col gap-1 text-left">
                                        <span className="text-5xl font-semibold text-gray-900 transition-colors group-hover:text-brand-blue dark:text-gray-100">
                                            {processesSummary.total.toLocaleString('pt-BR')}
                                        </span>
                                        <span className="text-sm text-gray-500 dark:text-gray-400">
                                            processos ativos nos últimos 30 dias
                                        </span>
                                    </Link>
                                    <div className="grid gap-3 sm:grid-cols-2">
                                        <Card className="border border-gray-200/80 dark:border-gray-700 rounded-lg bg-gray-200/50 dark:bg-gray-900 shadow-sm">
                                            <CardContent className="p-2">
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="px-2 flex items-center gap-2">
                                                        <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                        <p className="text-sm font-bold text-gray-700 dark:text-gray-300">Sem movimentação</p>
                                                    </div>
                                                </div>
                                                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                                    <p className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight">
                                                        {processesSummary.withoutMovement}
                                                    </p>
                                                </div>
                                            </CardContent>
                                        </Card>
                                        <Card className="border border-gray-200/80 dark:border-gray-700 rounded-lg bg-gray-200/50 dark:bg-gray-900 shadow-sm">
                                            <CardContent className="p-2">
                                                <div className="flex items-center justify-between mb-3">
                                                    <div className="px-2 flex items-center gap-2">
                                                        <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                        <p className="text-sm font-bold text-gray-700 dark:text-gray-300">Com movimentação</p>
                                                    </div>
                                                </div>
                                                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                                    <p className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight">
                                                        {processesSummary.withMovement}
                                                    </p>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        Clique em qualquer número para abrir a lista filtrada na página de Processos.
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl border-2 border-gray-200 bg-white/90 transition hover:-translate-y-0.5 hover:shadow-md dark:border-[#1C222D] dark:bg-gray-900">
                                <CardHeader className="border-b-0 p-6 pb-0">
                                    <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">Estatísticas</CardTitle>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Indicadores rápidos para decisões.
                                    </p>
                                </CardHeader>
                                <CardContent className="p-6">
                                    <div className="grid grid-cols-2 gap-3">
                                        {statsHighlights.map(item => (
                                            <Card key={item.label} className="border border-gray-200/80 dark:border-gray-700 rounded-lg bg-gray-200/50 dark:bg-gray-900 shadow-sm">
                                                <CardContent className="p-2">
                                                    <div className="flex items-center justify-between mb-3">
                                                        <div className="px-2 flex items-center gap-2">
                                                            <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">{item.label}</p>
                                                        </div>
                                                        <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                                            <Icons.MoreVertical className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                                        <p className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight">{item.value}</p>
                                                    </div>
                                                </CardContent>
                                            </Card>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl border-2 border-gray-200 bg-white/90 shadow-lg transition hover:-translate-y-0.5 hover:shadow-md dark:border-[#1C222D] dark:bg-gray-900">
                                <CardHeader className="flex flex-wrap items-center gap-3 border-b-0 p-6 pb-0">
                                    <div className="flex-1">
                                        <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">Minhas atividades</CardTitle>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Resultados consolidados do período.</p>
                                    </div>
                                    <select className="rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                                        <option>Este mês</option>
                                        <option>Últimos 30 dias</option>
                                    </select>
                                </CardHeader>
                                <CardContent className="p-6">
                                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                        <ResponsiveContainer width="100%" height={180}>
                                            <PieChart>
                                                <defs>
                                                    <linearGradient id="gradConcluidas" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#10b981" stopOpacity={1} />
                                                        <stop offset="100%" stopColor="#059669" stopOpacity={1} />
                                                    </linearGradient>
                                                    <linearGradient id="gradAtrasadas" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#f43f5e" stopOpacity={1} />
                                                        <stop offset="100%" stopColor="#e11d48" stopOpacity={1} />
                                                    </linearGradient>
                                                    <linearGradient id="gradAConcluir" x1="0" y1="0" x2="0" y2="1">
                                                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={1} />
                                                        <stop offset="100%" stopColor="#2563eb" stopOpacity={1} />
                                                    </linearGradient>
                                                </defs>
                                                <Pie
                                                    data={activitySegments.map(s => ({ name: s.label, value: s.value }))}
                                                    cx="50%"
                                                    cy="50%"
                                                    labelLine={false}
                                                    label={false}
                                                    outerRadius={60}
                                                    fill="#8884d8"
                                                    dataKey="value"
                                                >
                                                    {activitySegments.map((segment, index) => {
                                                        const gradientMap: Record<string, string> = {
                                                            'bg-emerald-500': 'url(#gradConcluidas)',
                                                            'bg-rose-500': 'url(#gradAtrasadas)',
                                                            'bg-blue-500': 'url(#gradAConcluir)',
                                                        };
                                                        return (
                                                            <Cell key={`cell-${index}`} fill={gradientMap[segment.color] || segment.color} />
                                                        );
                                                    })}
                                                </Pie>
                                                <Tooltip formatter={(value: number) => `${value} atividades`} />
                                                <Legend 
                                                    verticalAlign="bottom" 
                                                    height={36}
                                                    wrapperStyle={{ fontSize: "12px" }}
                                                    iconType="circle"
                                                    formatter={(value: any, entry: any) => `${value}: ${entry.payload.value}`}
                                                />
                                            </PieChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="text-right mt-4">
                                        <Link to="/app/tarefas" className="text-sm font-medium text-brand-blue hover:underline">
                                            Analisar atividades pelos indicadores
                                        </Link>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl border-2 border-gray-200 bg-white/90 shadow-lg transition hover:-translate-y-0.5 hover:shadow-md dark:border-[#1C222D] dark:bg-gray-900">
                                <CardHeader className="flex flex-wrap items-center gap-3 border-b-0 p-6 pb-0">
                                    <div className="flex-1">
                                        <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">Lembretes</CardTitle>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">
                                            Organize compromissos por período.
                                        </p>
                                    </div>
                                    <Icons.Plus className="h-5 w-5 text-gray-400" />
                                </CardHeader>
                                <CardContent className="space-y-5 p-6">
                                    {reminders.map(section => (
                                        <div key={section.title} className="space-y-2">
                                            <div className="flex items-center gap-2">
                                                <h4 className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-500 dark:text-gray-400">
                                                    {section.title}
                                                </h4>
                                                <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                                            </div>
                                            {section.items.length === 0 ? (
                                                <p className="text-sm text-gray-500 dark:text-gray-400">Sem compromissos agendados.</p>
                                            ) : (
                                                <ul className="space-y-2 text-sm text-gray-700 dark:text-gray-200">
                                                    {section.items.map(item => (
                                                        <li key={`${section.title}-${item.title}`} className="flex items-center justify-between">
                                                            <p className="font-medium">{item.time} • {item.title}</p>
                                                            {item.context && (
                                                                <p className="text-xs text-gray-500 dark:text-gray-400">{item.context}</p>
                                                            )}
                                                        </li>
                                                    ))}
                                                </ul>
                                            )}
                                        </div>
                                    ))}
                                    <div className="flex justify-end">
                                        <Link
                                            to="/app/agenda"
                                            className="inline-flex items-center gap-1 text-sm font-medium text-brand-blue hover:underline"
                                        >
                                            Ver todos
                                            <Icons.ChevronRight className="h-4 w-4" />
                                        </Link>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
        </div>
            <style>{`
                @keyframes task-flash-complete {
                    0% { background: radial-gradient(circle at top left, #d1fae5 0%, #ecfdf5 45%, #ffffff 100%); border-color: #6ee7b7; }
                    60% { background: radial-gradient(circle at top left, #bbf7d0 0%, #ecfdf5 45%, #ffffff 100%); border-color: #34d399; }
                    100% { background: rgba(16, 185, 129, 0.08); border-color: #34d399; }
                }
                @keyframes task-flash-reassign {
                    0% { background: radial-gradient(circle at top right, #dbeafe 0%, #eff6ff 45%, #ffffff 100%); border-color: #93c5fd; }
                    60% { background: radial-gradient(circle at top right, #bfdbfe 0%, #eff6ff 45%, #ffffff 100%); border-color: #60a5fa; }
                    100% { background: rgba(59, 130, 246, 0.08); border-color: #3b82f6; }
                }
                .task-flash-complete {
                    animation: task-flash-complete 1.2s ease forwards;
                }
            .task-flash-reassign {
                animation: task-flash-reassign 1.2s ease forwards;
            }
        `}</style>
            <NewTaskModal
                open={isNewTaskModalOpen}
                onClose={handleTaskModalClose}
                onCreated={handleTaskCreated}
            />
            <ReassignModal
                open={isReassignModalOpen}
                task={selectedTask}
                users={teamUsers}
                isLoading={usersLoading}
                error={usersError}
                onClose={handleCloseReassignModal}
                onSelect={handleReassignSelection}
                isSubmitting={Boolean(reassigningTaskId)}
            />
            <Toaster toasts={toasts} onDismiss={removeToast} />
        </ContentWrapper>
    );
};

export default Dashboard;
