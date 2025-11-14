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
import { useTheme } from '../components/ThemeProvider';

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
            tone: 'bg-brand-blue/10 text-brand-blue dark:bg-brand-blue/40 dark:text-brand-blue/80',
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
    const { theme } = useTheme();
    const [isDark, setIsDark] = useState(false);

    useEffect(() => {
        const checkDarkMode = () => {
            if (theme === 'dark') {
                setIsDark(true);
            } else if (theme === 'light') {
                setIsDark(false);
            } else {
                // system theme - check media query
                setIsDark(window.matchMedia('(prefers-color-scheme: dark)').matches);
            }
        };
        
        checkDarkMode();
        
        if (theme === 'system') {
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            const handleChange = () => setIsDark(mediaQuery.matches);
            mediaQuery.addEventListener('change', handleChange);
            return () => mediaQuery.removeEventListener('change', handleChange);
        }
    }, [theme]);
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

    const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
    const [draggedListType, setDraggedListType] = useState<string | null>(null);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const [listOrders, setListOrders] = useState<Record<string, string[]>>({});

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

        const baseLists = {
            upcomingTasks: sortByDueDateAsc(upcoming),
            overdueTasks: sortByDueDateAsc(overdue),
            completedTasks: sortCompleted(completed),
            undatedTasks: sortByDueDateAsc(withoutDate),
        };

        // Apply custom ordering if available
        const applyOrder = (list: Task[], listType: string): Task[] => {
            const order = listOrders[listType];
            if (!order || order.length === 0) return list;
            
            const orderedTasks: Task[] = [];
            const taskMap = new Map(list.map(t => [t.id, t]));
            
            // Add tasks in the custom order
            order.forEach(id => {
                const task = taskMap.get(id);
                if (task) {
                    orderedTasks.push(task);
                    taskMap.delete(id);
                }
            });
            
            // Add any remaining tasks that weren't in the order
            taskMap.forEach(task => orderedTasks.push(task));
            
            return orderedTasks;
        };

        return {
            upcomingTasks: applyOrder(baseLists.upcomingTasks, 'upcoming'),
            overdueTasks: applyOrder(baseLists.overdueTasks, 'overdue'),
            completedTasks: applyOrder(baseLists.completedTasks, 'completed'),
            undatedTasks: applyOrder(baseLists.undatedTasks, 'undated'),
        };
    }, [tasks, today, listOrders]);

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

    const handleDragStart = (taskId: string, listType: string, index: number) => {
        setDraggedTaskId(taskId);
        setDraggedListType(listType);
        setDraggedIndex(index);
    };

    const handleDragOver = (e: React.DragEvent, index: number) => {
        e.preventDefault();
        setDragOverIndex(index);
    };

    const handleDragLeave = () => {
        setDragOverIndex(null);
    };

    const handleDrop = (e: React.DragEvent, targetIndex: number, listType: string, currentItems: Task[]) => {
        e.preventDefault();
        
        if (!draggedTaskId || !draggedListType || draggedListType !== listType) {
            setDraggedTaskId(null);
            setDraggedListType(null);
            setDragOverIndex(null);
            return;
        }

        const draggedIndex = currentItems.findIndex(task => task.id === draggedTaskId);
        if (draggedIndex === -1 || draggedIndex === targetIndex) {
            setDraggedTaskId(null);
            setDraggedListType(null);
            setDragOverIndex(null);
            return;
        }

        // Reorder tasks
        const newItems = [...currentItems];
        const [removed] = newItems.splice(draggedIndex, 1);
        newItems.splice(targetIndex, 0, removed);

        // Update the order for this list
        const newOrder = newItems.map(item => item.id);
        setListOrders(prev => ({
            ...prev,
            [listType]: newOrder
        }));
        
        setDraggedTaskId(null);
        setDraggedListType(null);
        setDraggedIndex(null);
        setDragOverIndex(null);
    };

    const handleDragEnd = () => {
        setDraggedTaskId(null);
        setDraggedListType(null);
        setDraggedIndex(null);
        setDragOverIndex(null);
    };

    const renderTaskList = (title: string, items: Task[], emptyMessage: string, listType: string) => (
        <Card className="rounded-xl border border-gray-200/80 bg-gray-100 shadow-sm dark:border-[#1C222D] dark:bg-gray-900">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-6 border-b-0">
                <div className="flex items-center gap-2">
                    <CardTitle className="text-base font-bold text-gray-800 dark:text-gray-100">
                        {title}
                    </CardTitle>
                    {items.length > 0 && (
                        <span className="text-xs font-medium text-gray-500 dark:text-gray-400">
                            {items.length} {items.length === 1 ? 'tarefa' : 'tarefas'}
                        </span>
                    )}
                </div>
                <Button 
                    type="button" 
                    size="sm" 
                    onClick={() => setIsNewTaskModalOpen(true)}
                    className="bg-gray-200/50 text-gray-600 dark:text-gray-300 hover:bg-brand-blue/90 px-3 py-1.5 font-bold text-xs"
                >
                    <Icons.Plus className="w-3 h-3 mr-1" />
                    Nova tarefa
                </Button>
            </CardHeader>
            <CardContent className="px-2 pb-2 space-y-4">
                {items.length === 0 ? (
                    <p className="text-sm px-4 text-gray-500 dark:text-gray-400">{emptyMessage}</p>
                ) : (
                    <ul className="space-y-1">
                        {items.map((task, index) => {
                            const hasLink = task.caseId || task.contactId || task.atendimentoId;
                            const hasAttachments = task.notes && task.notes.length > 0;
                            const commentCount = task.notes ? (task.notes.length > 0 ? 1 : 0) : 0; // Simplified: using notes as comments
                            const assigneeInitials = task.assignee ? task.assignee.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) : 'NA';
                            const isDragging = draggedTaskId === task.id && draggedListType === listType;
                            const isDragOver = dragOverIndex === index && draggedListType === listType && !isDragging;
                            const isOriginalPosition = draggedIndex === index && draggedListType === listType && draggedTaskId !== null && !isDragging;
                            
                            return (
                                <li 
                                    key={task.id} 
                                    draggable
                                    onDragStart={() => handleDragStart(task.id, listType, index)}
                                    onDragOver={(e) => handleDragOver(e, index)}
                                    onDragLeave={handleDragLeave}
                                    onDrop={(e) => handleDrop(e, index, listType, items)}
                                    onDragEnd={handleDragEnd}
                                    className={`rounded-xl border border-gray-200 bg-white p-3 shadow-sm hover:shadow-sm cursor-move transition-all dark:border-gray-700 dark:bg-gray-800 ${
                                        isDragging ? 'opacity-50' : ''
                                    } ${
                                        isDragOver ? 'bg-gray-200 dark:bg-gray-700' : ''
                                    } ${
                                        isOriginalPosition ? 'bg-gray-200 dark:bg-gray-700 border-2 border-gray-400 dark:border-gray-500' : ''
                                    }`}
                                >
                                    <div className="flex items-center gap-3">
                                        {/* Drag Handle */}
                                        <div className="flex-shrink-0 cursor-grab active:cursor-pointer">
                                            <Icons.GripHorizontal className="w-4 h-4 text-gray-400 dark:text-gray-500" />
                                        </div>
                                        
                                        {/* Task Title */}
                                        <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-gray-900 dark:text-gray-100 hover:text-brand-blue transition-colors flex-shrink-0">
                                            {task.title}
                                        </Link>
                                        
                                        {/* Link/Attachment Icons */}
                                        <div className="flex items-center gap-1.5 flex-shrink-0">
                                            {hasLink && (
                                                <Icons.Link className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                            )}
                                            {hasAttachments && (
                                                <>
                                                    <Icons.Paperclip className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                    <Icons.Folder className="w-3.5 h-3.5 text-gray-400 dark:text-gray-500" />
                                                </>
                                            )}
                                        </div>
                                        
                                        {/* Comment Count */}
                                        {commentCount > 0 && (
                                            <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400 flex-shrink-0">
                                                <Icons.MessageCircle className="w-3.5 h-3.5" />
                                                <span>{commentCount} {commentCount === 1 ? 'comentário' : 'comentários'}</span>
                                            </div>
                                        )}
                                        
                                        {/* Spacer */}
                                        <div className="flex-1"></div>
                                        
                                        {/* User Avatars */}
                                        <div className="flex items-center -space-x-2 flex-shrink-0">
                                            <div className="w-6 h-6 rounded-full bg-brand-blue text-white text-[10px] font-semibold flex items-center justify-center border-2 border-white dark:border-gray-800">
                                                {assigneeInitials}
                                            </div>
                                            {task.assignee && task.assignee !== 'Não atribuído' && (
                                                <div className="w-6 h-6 rounded-full bg-gray-300 dark:bg-gray-600 text-gray-700 dark:text-gray-300 text-[10px] font-semibold flex items-center justify-center border-2 border-white dark:border-gray-800">
                                                    {assigneeInitials[0]}
                                                </div>
                                            )}
                                        </div>
                                        
                                        {/* Tags */}
                                        <div className="flex items-center gap-1.5 flex-shrink-0">
                                            {buildContextChips(task).slice(0, 1).map(chip => {
                                                const chipContent = (
                                                    <span
                                                        className="inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase"
                                                        style={{
                                                            backgroundColor: chip.label.includes('MARKETING') ? (isDark ? '#1e3a8a' : '#dbeafe') : 
                                                                            chip.label.includes('DEVELOPMENT') ? (isDark ? '#78350f' : '#fef3c7') : 
                                                                            chip.label.includes('AI TRAINING') ? (isDark ? '#92400e' : '#fde68a') : 
                                                                            chip.label.includes('ENGINEERING') ? (isDark ? '#831843' : '#fce7f3') : 
                                                                            chip.label.includes('GROWTH') ? (isDark ? '#064e3b' : '#d1fae5') : 
                                                                            chip.label.includes('REPORTS') ? (isDark ? '#78350f' : '#fef3c7') : 
                                                                            (isDark ? '#374151' : '#e5e7eb'),
                                                            color: chip.label.includes('MARKETING') ? (isDark ? '#93c5fd' : '#1e40af') : 
                                                                   chip.label.includes('DEVELOPMENT') ? (isDark ? '#fde68a' : '#92400e') : 
                                                                   chip.label.includes('AI TRAINING') ? (isDark ? '#fef3c7' : '#78350f') : 
                                                                   chip.label.includes('ENGINEERING') ? (isDark ? '#f9a8d4' : '#9f1239') : 
                                                                   chip.label.includes('GROWTH') ? (isDark ? '#6ee7b7' : '#065f46') : 
                                                                   chip.label.includes('REPORTS') ? (isDark ? '#fde68a' : '#92400e') : 
                                                                   (isDark ? '#d1d5db' : '#374151')
                                                        }}
                                                    >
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
                                        
                                        {/* Ellipsis Menu */}
                                        <button
                                            type="button"
                                            className="flex-shrink-0 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                // Menu action can be added here
                                            }}
                                        >
                                            <Icons.MoreVertical className="w-4 h-4" />
                                        </button>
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
            <div className="p-6 lg:p-8 space-y-6">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Minhas tarefas</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Acompanhe prioridades, resolva pendências e mantenha o fluxo de trabalho organizado.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={handleRefresh}
                            disabled={loading || isRefreshing}
                            className="bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 font-bold text-sm border border-gray-300 dark:border-gray-600 px-4 py-5"
                        >
                            {isRefreshing ? 'Refrescante...' : 'Atualizar'}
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
                            <Card className="border border-gray-200/80 dark:border-gray-900 rounded-lg bg-gray-100 dark:bg-gray-900 shadow-sm">
                                <CardContent className="p-2">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="px-2 flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">ATIVAS</p>
                                        </div>
                                        <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                            <Icons.MoreVertical className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                        <p className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight">{metrics.active}</p>
                                    </div>
                                </CardContent>
                            </Card>
                            <Card className="border border-gray-200/80 dark:border-gray-900 rounded-lg bg-gray-100 dark:bg-gray-900 shadow-sm">
                                <CardContent className="p-2">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="px-2 flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-red-500 flex-shrink-0"></div>
                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">EM ATRASO</p>
                                        </div>
                                        <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                            <Icons.MoreVertical className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                        <p className="text-2xl lg:text-3xl font-bold text-red-500 dark:text-red-400 leading-tight">{metrics.overdue}</p>
                                    </div>
                                </CardContent>
                            </Card>
                            <Card className="border border-gray-200/80 dark:border-gray-900 rounded-lg bg-gray-100 dark:bg-gray-900 shadow-sm">
                                <CardContent className="p-2">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="px-2 flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 flex-shrink-0"></div>
                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">CONCLUÍDAS</p>
                                        </div>
                                        <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                            <Icons.MoreVertical className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                        <p className="text-2xl lg:text-3xl font-bold text-emerald-500 dark:text-emerald-400 leading-tight">{metrics.completed}</p>
                                    </div>
                                </CardContent>
                            </Card>
                            <Card className="border border-gray-200/80 dark:border-gray-900 rounded-lg bg-gray-100 dark:bg-gray-900 shadow-sm">
                                <CardContent className="p-2">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="px-2 flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">TOTAL</p>
                                        </div>
                                        <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                            <Icons.MoreVertical className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                        <p className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight">{metrics.total}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="space-y-6">
                            {renderTaskList('Próximas tarefas', upcomingTasks, 'Nenhuma tarefa agendada para os próximos dias.', 'upcoming')}
                            {renderTaskList('Em atraso', overdueTasks, 'Nenhuma tarefa está atrasada. Ótimo trabalho!', 'overdue')}
                            {renderTaskList('Concluídas recentemente', completedTasks.slice(0, 10), 'Nenhuma tarefa concluída por enquanto.', 'completed')}
                            {renderTaskList('Sem data definida', undatedTasks, 'Todas as tarefas possuem uma data planejada.', 'undated')}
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
