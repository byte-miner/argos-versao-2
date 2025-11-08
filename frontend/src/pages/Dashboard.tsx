
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
        tone: 'bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-200',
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
                        className="rounded-full p-1 text-gray-400 transition hover:text-gray-600 dark:hover:text-gray-200"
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
                tone: 'bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-200',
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
                        <Card className="rounded-2xl border border-gray-200/80 bg-white/90 shadow-sm dark:border-gray-700 dark:bg-gray-900/90">
                            <CardHeader className="flex flex-wrap items-start gap-4 border-b-0 p-6 pb-0">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-500 dark:text-gray-400">
                                        Prioridades
                                    </p>
                                    <CardTitle className="text-2xl font-semibold text-gray-900 dark:text-gray-100">Tarefas</CardTitle>
                                </div>
                                <div className="ml-auto flex flex-wrap gap-2">
                                    <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={handleOpenNewTaskModal}
                                        className="rounded-full bg-white/90 px-4 text-sm font-medium dark:bg-gray-800"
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
                                                <h3 className="text-xs font-semibold uppercase tracking-[0.3em] text-gray-500 dark:text-gray-400">
                                                    {group}
                                                </h3>
                                                <div className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
                                                <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                                    {currentTasks.length}
                                                </span>
                                            </div>
                                            <div className="space-y-3">
                                                {currentTasks.map(task => {
                                                    const isTaskCompleting = completingTaskId === task.id;
                                                    const isTaskReassigning = reassigningTaskId === task.id;
                                                    const isTaskCompletedHighlight = completedHighlights[task.id];
                                                    const isTaskReassignedHighlight = reassignedHighlights[task.id] && !isTaskCompletedHighlight;
                                                    const cardClasses = cn(
                                                        'group flex items-start gap-4 rounded-2xl border border-gray-200/80 bg-white/80 p-4 shadow-sm transition-all hover:-translate-y-0.5 hover:border-brand-blue/40 hover:shadow-md dark:border-gray-700/80 dark:bg-gray-900/70',
                                                        isTaskCompletedHighlight && 'border-emerald-200 bg-emerald-50/80 dark:border-emerald-500/40 dark:bg-emerald-900/30',
                                                        !isTaskCompletedHighlight && isTaskReassignedHighlight && 'border-sky-200 bg-sky-50/80 dark:border-sky-500/40 dark:bg-sky-900/30',
                                                        isTaskCompletedHighlight && 'task-flash-complete',
                                                        !isTaskCompletedHighlight && isTaskReassignedHighlight && 'task-flash-reassign'
                                                    );

                                                    const disableActions = isTaskReassignedHighlight || isTaskCompleting;

                                                    return (
                                                        <div key={task.id} className={cardClasses}>
                                                            <div className="flex-1 space-y-3">
                                                                <div>
                                                                    <div className="flex flex-wrap items-center gap-2">
                                                                        <Link
                                                                            to={`/app/tarefas/${task.id}`}
                                                                            className="text-base font-semibold text-gray-900 transition-colors hover:text-brand-blue dark:text-gray-100"
                                                                        >
                                                                            {task.title}
                                                                        </Link>
                                                                        <span className={cn(
                                                                            'rounded-full px-2 py-0.5 text-[11px] font-medium',
                                                                            task.status === 'Atrasada'
                                                                                ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/30 dark:text-rose-200'
                                                                                : task.status === 'Concluída'
                                                                                ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-200'
                                                                                : 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-200'
                                                                        )}>
                                                                            {task.status}
                                                                        </span>
                                                                    </div>
                                                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                                                        <span className="font-medium text-gray-700 dark:text-gray-200">{task.assignee}</span>
                                                                        {' • '}
                                                                        {formatTaskDate(task.dueDate)}
                                                                    </p>
                                                                </div>
                                                                <div className="flex flex-wrap gap-2 text-xs">
                                                                    {buildContextBadges(task).map(badge => {
                                                                        const badgeContent = (
                                                                            <span className={cn(
                                                                                'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium',
                                                                                badge.tone
                                                                            )}>
                                                                                {badge.icon}
                                                                                {badge.label}
                                                                            </span>
                                                                        );
                                                                        return badge.to ? (
                                                                            <Link key={badge.id} to={badge.to} className="transition-opacity hover:opacity-80">
                                                                                {badgeContent}
                                                                            </Link>
                                                                        ) : (
                                                                            <span key={badge.id}>{badgeContent}</span>
                                                                        );
                                                                    })}
                                                                </div>
                                                                {task.isPublic && (
                                                                    <div className="flex items-center gap-1 text-xs text-brand-blue dark:text-blue-300">
                                                                        <Icons.Info className="h-3 w-3" />
                                                                        <span>Tarefa visível para todos os colaboradores.</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-2 self-start">
                                                                <button
                                                                    type="button"
                                                                    title="Concluir tarefa"
                                                                    aria-label="Concluir tarefa"
                                                                    disabled={disableActions}
                                                                    onClick={() => handleCompleteTask(task)}
                                                                    className={cn(
                                                                        'rounded-full border border-gray-200 bg-white/90 p-2 text-emerald-500 transition hover:border-emerald-200 hover:text-emerald-600 dark:border-gray-700 dark:bg-gray-900',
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
                                                                        'rounded-full border border-gray-200 bg-white/90 p-2 text-gray-500 transition hover:border-gray-300 hover:text-gray-700 dark:border-gray-700 dark:bg-gray-900',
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
                                                                        'rounded-full border border-gray-200 bg-white/90 p-2 text-sky-500 transition hover:border-sky-200 hover:text-sky-600 dark:border-gray-700 dark:bg-gray-900',
                                                                        isTaskReassigning && 'opacity-70'
                                                                    )}
                                                                >
                                                                    <Icons.Contatos className={cn('h-4 w-4', isTaskReassigning && 'animate-pulse')} />
                                                                </button>
                                                            </div>
                                                        </div>
                                                    );
                                                })}
                                            </div>
                                        </section>
                                    );
                                })}
                            </CardContent>
                        </Card>

                        <div className="grid gap-6 lg:grid-cols-2">
                            <Card className="rounded-2xl border border-gray-200/80 bg-white/90 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-700 dark:bg-gray-900/90">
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
                                    <div className="grid gap-4 rounded-2xl bg-gray-50/80 p-4 dark:bg-gray-900/60 sm:grid-cols-2">
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">Sem movimentação</p>
                                            <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
                                                {processesSummary.withoutMovement}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">Com movimentação</p>
                                            <p className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
                                                {processesSummary.withMovement}
                                            </p>
                                        </div>
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">
                                        Clique em qualquer número para abrir a lista filtrada na página de Processos.
                                    </p>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl border border-gray-200/80 bg-white/90 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-700 dark:bg-gray-900/90">
                                <CardHeader className="border-b-0 p-6 pb-0">
                                    <CardTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">Estatísticas</CardTitle>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        Indicadores rápidos para decisões.
                                    </p>
                                </CardHeader>
                                <CardContent className="space-y-3 p-6">
                                    {statsHighlights.map(item => (
                                        <div key={item.label} className="flex items-center gap-3 rounded-xl border border-gray-200/80 bg-white/80 p-3 dark:border-gray-700 dark:bg-gray-900/80">
                                            <div className={cn('flex h-10 w-10 items-center justify-center rounded-full text-base', item.tone)}>
                                                <item.icon className="h-5 w-5" />
                                            </div>
                                            <div>
                                                <p className="text-sm text-gray-500 dark:text-gray-400">{item.label}</p>
                                                <p className="text-base font-semibold text-gray-900 dark:text-gray-100">{item.value}</p>
                                            </div>
                                        </div>
                                    ))}
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl border border-gray-200/80 bg-white/90 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-700 dark:bg-gray-900/90">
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
                                <CardContent className="space-y-5 p-6">
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-3">
                                            <div className="flex-1 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                                                <div className="flex h-3 w-full">
                                                    {activitySegments.map(segment => (
                                                        <span
                                                            key={segment.label}
                                                            style={{ width: `${(segment.value / totalActivities) * 100}%` }}
                                                            className={cn(segment.color, 'h-full transition-all')}
                                                        />
                                                    ))}
                                                </div>
                                            </div>
                                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                                {totalActivities === 1 ? '1 atividade' : `${totalActivities} atividades`}
                                            </span>
                                        </div>
                                    </div>
                                    <div className="grid gap-3 text-sm">
                                        {activitySegments.map(segment => (
                                            <div key={segment.label} className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <span className={cn('inline-block h-2.5 w-2.5 rounded-full', segment.color)} />
                                                    <span className="text-gray-600 dark:text-gray-300">{segment.label}</span>
                                                </div>
                                                <span className="font-semibold text-gray-900 dark:text-gray-100">
                                                    {segment.value}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                    <div className="text-right">
                                        <Link to="/app/tarefas" className="text-sm font-medium text-brand-blue hover:underline">
                                            Analisar atividades pelos indicadores
                                        </Link>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="rounded-2xl border border-gray-200/80 bg-white/90 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-700 dark:bg-gray-900/90">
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
                                                        <li key={`${section.title}-${item.title}`} className="flex items-start gap-3">
                                                            <Icons.Clock className="mt-0.5 h-4 w-4 text-brand-blue" />
                                                            <div>
                                                                <p className="font-medium">{item.time} • {item.title}</p>
                                                                {item.context && (
                                                                    <p className="text-xs text-gray-500 dark:text-gray-400">{item.context}</p>
                                                                )}
                                                            </div>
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
