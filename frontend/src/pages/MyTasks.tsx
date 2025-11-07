import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Skeleton } from '../components/ui/Skeleton';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';
import { Task } from '../types';
import api from '../lib/api';
import NewTaskModal from '../components/modals/NewTaskModal';
import { useAuth } from '../hooks/useAuth';

type FetchOptions = {
    silent?: boolean;
};

const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: 'short',
    }).format(date);
};

const parseDate = (value: string | null) => {
    if (!value) {
        return null;
    }

    const iso = `${value}T00:00:00`;
    const parsed = new Date(iso);

    return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const getDueBadge = (task: Task) => {
    const due = parseDate(task.dueDate);
    if (!due) {
        return { label: 'Sem data definida', tone: 'text-gray-500' };
    }

    const today = new Date();
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const dueStart = new Date(due.getFullYear(), due.getMonth(), due.getDate());
    const diff = Math.ceil((dueStart.getTime() - todayStart.getTime()) / 86400000);

    if (task.status === 'Concluída') {
        return { label: `Concluída em ${formatDate(dueStart)}`, tone: 'text-emerald-600' };
    }

    if (diff < 0) {
        return {
            label: `${Math.abs(diff)} ${Math.abs(diff) === 1 ? 'dia em atraso' : 'dias em atraso'}`,
            tone: 'text-red-500',
        };
    }

    if (diff === 0) {
        return { label: 'Hoje', tone: 'text-amber-600' };
    }

    if (diff === 1) {
        return { label: 'Amanhã', tone: 'text-amber-600' };
    }

    if (diff <= 7) {
        return { label: `Em ${diff} dias`, tone: 'text-sky-600' };
    }

    return { label: formatDate(dueStart), tone: 'text-gray-500' };
};

const sortByDueDateAsc = (tasks: Task[]) => {
    return [...tasks].sort((a, b) => {
        const dateA = parseDate(a.dueDate);
        const dateB = parseDate(b.dueDate);

        if (!dateA && !dateB) return 0;
        if (!dateA) return 1;
        if (!dateB) return -1;

        return dateA.getTime() - dateB.getTime();
    });
};

const sortCompleted = (tasks: Task[]) => {
    return [...tasks].sort((a, b) => {
        const dateA = parseDate(a.dueDate);
        const dateB = parseDate(b.dueDate);

        if (!dateA && !dateB) return 0;
        if (!dateA) return 1;
        if (!dateB) return -1;

        return dateB.getTime() - dateA.getTime();
    });
};

const buildContextChips = (task: Task) => {
    const chips: Array<{
        id: string;
        label: string;
        tone: string;
        to?: string;
        icon?: React.ReactNode;
    }> = [];

    if (task.case) {
        chips.push({
            id: `case-${task.case.id}`,
            label: task.case.title,
            tone: 'bg-blue-50 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
            to: `/app/processos/${task.case.id}`,
            icon: <Icons.Case className="w-3.5 h-3.5" />,
        });
    }

    if (task.atendimento) {
        chips.push({
            id: `atendimento-${task.atendimento.id}`,
            label: task.atendimento.title,
            tone: 'bg-purple-50 text-purple-700 dark:bg-purple-900/40 dark:text-purple-200',
            to: '/app/atendimentos',
            icon: <Icons.Atendimentos className="w-3.5 h-3.5" />,
        });
    }

    if (task.contact) {
        chips.push({
            id: `contact-${task.contact.id}`,
            label: task.contact.name,
            tone: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200',
            to: '/app/contatos',
            icon: <Icons.Contact className="w-3.5 h-3.5" />,
        });
    }

    if (chips.length === 0 && task.relatedCase) {
        chips.push({
            id: `related-${task.id}`,
            label: task.relatedCase,
            tone: 'bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300',
        });
    }

    return chips;
};

const MyTasks: React.FC = () => {
    const { user, isLoading: authLoading } = useAuth();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
    const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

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

    const fetchTasks = useCallback(async ({ silent = false }: FetchOptions = {}) => {
        if (silent) {
            setIsRefreshing(true);
        } else {
            setLoading(true);
        }
        setError(null);

        try {
            const response = await api.get<Task[]>('/tasks');
            setTasks(filterVisibleTasks(response.data));
        } catch (err) {
            console.error('Falha ao carregar tarefas', err);
            setError('Não foi possível carregar as tarefas. Tente novamente em instantes.');
        } finally {
            if (silent) {
                setIsRefreshing(false);
            } else {
                setLoading(false);
            }
        }
    }, [filterVisibleTasks]);

    useEffect(() => {
        fetchTasks();
    }, [fetchTasks]);

    const today = useMemo(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), now.getDate());
    }, []);

    const { upcomingTasks, overdueTasks, completedTasks, undatedTasks } = useMemo(() => {
        const active = tasks.filter(task => task.status !== 'Concluída');

        const overdue = active.filter(task => {
            const due = parseDate(task.dueDate);
            if (!due) {
                return false;
            }
            return due < today;
        });

        const upcoming = active.filter(task => {
            const due = parseDate(task.dueDate);
            if (!due) {
                return false;
            }
            return due >= today;
        });

        const withoutDate = active.filter(task => !task.dueDate);

        const completed = tasks.filter(task => task.status === 'Concluída');

        return {
            upcomingTasks: sortByDueDateAsc(upcoming),
            overdueTasks: sortByDueDateAsc(overdue),
            completedTasks: sortCompleted(completed),
            undatedTasks: sortByDueDateAsc(withoutDate),
        };
    }, [tasks, today]);

    const metrics = useMemo(() => {
        const total = tasks.length;
        const active = tasks.filter(task => task.status !== 'Concluída').length;
        const overdue = overdueTasks.length;
        const completed = tasks.filter(task => task.status === 'Concluída').length;

        return {
            total,
            active,
            overdue,
            completed,
        };
    }, [tasks, overdueTasks]);

    const handleToggleStatus = async (task: Task) => {
        setUpdatingTaskId(task.id);
        setError(null);

        const nextStatus = task.status === 'Concluída' ? 'Pendente' : 'Concluída';

        if (!task.assigneeId) {
            setError('Não foi possível atualizar a tarefa porque o responsável não está definido.');
            setUpdatingTaskId(null);
            return;
        }

        try {
            await api.put(`/tasks/${task.id}`, {
                title: task.title,
                due_date: task.dueDate,
                assignee_id: task.assigneeId,
                status: nextStatus,
                related_case: task.relatedCase ?? 'Sem vínculo',
                case_id: task.caseId,
                contact_id: task.contactId,
                atendimento_id: task.atendimentoId,
                notes: task.notes ?? null,
                is_public: task.isPublic,
            });

            await fetchTasks({ silent: true });
        } catch (err) {
            console.error('Falha ao atualizar a tarefa', err);
            setError('Não foi possível atualizar a tarefa. Tente novamente.');
        } finally {
            setUpdatingTaskId(null);
        }
    };

    const handleTaskCreated = async () => {
        setIsNewTaskModalOpen(false);
        await fetchTasks({ silent: true });
    };

    const handleRefresh = async () => {
        await fetchTasks({ silent: tasks.length > 0 });
    };

    const renderSkeleton = () => (
        <div className="space-y-4">
            <Card>
                <CardContent className="p-3">
                    <Skeleton className="h-6 w-32 mb-4" />
                    <Skeleton className="h-5 w-full mb-2" />
                    <Skeleton className="h-5 w-3/4 mb-2" />
                    <Skeleton className="h-5 w-2/3" />
                </CardContent>
            </Card>
            <Card>
                <CardContent className="p-3 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[...Array(4)].map((_, index) => (
                        <div key={index} className="border border-dashed border-gray-200 dark:border-gray-700 rounded-lg p-4">
                            <Skeleton className="h-4 w-32 mb-3" />
                            <Skeleton className="h-5 w-full mb-2" />
                            <Skeleton className="h-5 w-2/3" />
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );

    const renderTaskList = (title: string, items: Task[], emptyMessage: string, accent?: 'warning' | 'danger' | 'success') => (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <CardTitle className="text-base font-semibold text-gray-800 dark:text-gray-100 flex items-center gap-2">
                    {accent === 'danger' && <Icons.Alertas className="w-5 h-5 text-red-500" />}
                    {accent === 'warning' && <Icons.Clock className="w-5 h-5 text-amber-500" />}
                    {accent === 'success' && <Icons.CheckCircle className="w-5 h-5 text-emerald-500" />}
                    {title}
                </CardTitle>
                {items.length > 0 && (
                    <span className="text-xs font-medium text-gray-400 dark:text-gray-500">
                        {items.length} {items.length === 1 ? 'tarefa' : 'tarefas'}
                    </span>
                )}
            </CardHeader>
            <CardContent className="space-y-3">
                {items.length === 0 ? (
                    <p className="text-sm text-gray-500 dark:text-gray-400">{emptyMessage}</p>
                ) : (
                    <ul className="space-y-3">
                        {items.map(task => {
                            const badge = getDueBadge(task);
                            const isCompleting = updatingTaskId === task.id;

                            return (
                                <li key={task.id} className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 hover:border-brand-blue/40 transition-colors">
                                    <div className="flex items-start justify-between gap-3">
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(task)}
                                                    disabled={isCompleting}
                                                    className={cn(
                                                        'inline-flex items-center justify-center h-8 w-8 rounded-full border transition-colors',
                                                        task.status === 'Concluída'
                                                            ? 'border-emerald-500 text-emerald-600 hover:bg-emerald-500/10'
                                                            : 'border-gray-300 text-gray-400 hover:border-brand-blue hover:text-brand-blue',
                                                        isCompleting && 'opacity-50 cursor-not-allowed'
                                                    )}
                                                >
                                                    <Icons.CheckCircle className={cn('w-4 h-4', task.status === 'Concluída' && 'fill-emerald-500/20 stroke-emerald-600')} />
                                                </button>
                                                <div>
                                                    <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-gray-800 dark:text-gray-100 hover:text-brand-blue transition-colors">
                                                        {task.title}
                                                    </Link>
                                                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500 dark:text-gray-400">
                                                        <span className={cn('font-medium', badge.tone)}>{badge.label}</span>
                                                        <span>{task.assignee}</span>
                                                    </div>
                                                    <div className="mt-2 flex flex-wrap items-center gap-2">
                                                        {buildContextChips(task).map(chip => {
                                                            const chipContent = (
                                                                <span
                                                                    className={cn(
                                                                        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium',
                                                                        chip.tone
                                                                    )}
                                                                >
                                                                    {chip.icon}
                                                                    {chip.label}
                                                                </span>
                                                            );

                                                            if (chip.to) {
                                                                return (
                                                                    <Link key={chip.id} to={chip.to} className="transition-opacity hover:opacity-90">
                                                                        {chipContent}
                                                                    </Link>
                                                                );
                                                            }

                                                            return (
                                                                <span key={chip.id}>{chipContent}</span>
                                                            );
                                                        })}
                                                    </div>
                                                    {task.isPublic && (
                                                        <div className="mt-2 flex items-center gap-1 text-xs text-blue-600 dark:text-blue-300">
                                                            <Icons.Info className="w-3 h-3" />
                                                            <span>Esta tarefa é visível para todos os colaboradores.</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                        <div className="flex flex-col gap-2">
                                            <Link
                                                to={`/app/tarefas/${task.id}`}
                                                className="text-xs font-medium text-brand-blue hover:underline"
                                            >
                                                Detalhes
                                            </Link>
                                            {task.status === 'Concluída' ? (
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(task)}
                                                    disabled={isCompleting}
                                                    className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                                                >
                                                    Reabrir
                                                </button>
                                            ) : null}
                                        </div>
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </CardContent>
        </Card>
    );

    return (
        <ContentWrapper>
            <div className="p-4 space-y-4">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-1">
                        <h1 className="text-2xl font-light text-gray-900 dark:text-gray-100">Minhas tarefas</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Acompanhe prioridades, resolva pendências e mantenha o fluxo de trabalho organizado.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={loading || isRefreshing}
                        >
                            {isRefreshing ? 'Atualizando...' : 'Atualizar'}
                        </Button>
                        <Button type="button" size="sm" onClick={() => setIsNewTaskModalOpen(true)}>
                            <Icons.Plus className="w-4 h-4 mr-2" />
                            Nova tarefa
                        </Button>
                    </div>
                </div>

                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-900/20 dark:text-red-200">
                        {error}
                    </div>
                )}

                {loading ? (
                    renderSkeleton()
                ) : (
                    <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                            <Card className="border border-gray-200 dark:border-gray-700">
                                <CardContent className="p-3">
                                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Ativas</p>
                                    <p className="mt-2 text-2xl font-light text-gray-900 dark:text-gray-100">{metrics.active}</p>
                                </CardContent>
                            </Card>
                            <Card className="border border-gray-200 dark:border-gray-700">
                                <CardContent className="p-3">
                                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Em atraso</p>
                                    <p className="mt-2 text-2xl font-light text-red-500">{metrics.overdue}</p>
                                </CardContent>
                            </Card>
                            <Card className="border border-gray-200 dark:border-gray-700">
                                <CardContent className="p-3">
                                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Concluídas</p>
                                    <p className="mt-2 text-2xl font-light text-emerald-500">{metrics.completed}</p>
                                </CardContent>
                            </Card>
                            <Card className="border border-gray-200 dark:border-gray-700">
                                <CardContent className="p-3">
                                    <p className="text-xs uppercase text-gray-500 dark:text-gray-400">Total</p>
                                    <p className="mt-2 text-2xl font-light text-gray-900 dark:text-gray-100">{metrics.total}</p>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                            {renderTaskList('Próximas tarefas', upcomingTasks, 'Nenhuma tarefa agendada para os próximos dias.', 'warning')}
                            {renderTaskList('Em atraso', overdueTasks, 'Nenhuma tarefa está atrasada. Ótimo trabalho!', 'danger')}
                            {renderTaskList('Sem data definida', undatedTasks, 'Todas as tarefas possuem uma data planejada.')}
                            {renderTaskList('Concluídas recentemente', completedTasks.slice(0, 10), 'Nenhuma tarefa concluída por enquanto.', 'success')}
                        </div>
                    </>
                )}
            </div>

            <NewTaskModal
                open={isNewTaskModalOpen}
                onClose={() => setIsNewTaskModalOpen(false)}
                onCreated={handleTaskCreated}
            />
        </ContentWrapper>
    );
};

export default MyTasks;
