
import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Task } from '../types';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';
import { useAuth } from '../hooks/useAuth';

const chartData = [
  { name: 'Tarefa', Concluídas: 0, Atrasadas: 0, 'A concluir': 1 },
  { name: 'Evento', Concluídas: 0, Atrasadas: 0, 'A concluir': 0 },
];

const DashboardSkeleton: React.FC = () => (
    <div className="space-y-4 p-4">
        <div className="flex justify-between items-center">
            <Skeleton className="h-8 w-48" />
            <div className="flex items-center space-x-2">
                <Skeleton className="h-8 w-8" />
                <Skeleton className="h-8 w-8" />
            </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="lg:col-span-2 space-y-4">
                <Card><CardContent className="p-3"><Skeleton className="h-40 w-full" /></CardContent></Card>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card><CardContent className="p-3"><Skeleton className="h-32 w-full" /></CardContent></Card>
                    <Card><CardContent className="p-3"><Skeleton className="h-32 w-full" /></CardContent></Card>
                </div>
            </div>
            <div className="space-y-4">
                <Card><CardContent className="p-3"><Skeleton className="h-64 w-full" /></CardContent></Card>
                <Card><CardContent className="p-3"><Skeleton className="h-48 w-full" /></CardContent></Card>
            </div>
        </div>
    </div>
);

const Dashboard: React.FC = () => {
    const { user, isLoading: authLoading } = useAuth();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);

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

    useEffect(() => {
        const fetchData = async () => {
            setLoading(true);
            try {
                const tasksResponse = await api.get('/tasks');
                setTasks(filterVisibleTasks(tasksResponse.data));
            } catch (error) {
                console.error("Failed to fetch dashboard data", error);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [filterVisibleTasks]);

    const pendingTasks = tasks.filter(t => t.status === 'Pendente' || t.status === 'Atrasada');

    const getStatusClasses = (status: 'Pendente' | 'Concluída' | 'Atrasada') => {
        switch (status) {
            case 'Atrasada': return 'text-red-500';
            case 'Concluída': return 'text-green-500';
            default: return 'text-yellow-600';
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
            <div className="p-4">
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Área de trabalho</h2>
                        <div className="flex items-center space-x-2">
                            <Button variant="ghost" className="p-2"><Icons.Printer className="w-5 h-5"/></Button>
                            <Button variant="ghost" className="p-2"><Icons.Paperclip className="w-5 h-5"/></Button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                        <div className="lg:col-span-2 space-y-4">
                            <Card>
                                <CardContent>
                                    <div className="flex items-center space-x-2 mb-4">
                                        <Button variant="secondary" className="bg-white dark:bg-gray-700 dark:text-gray-200 border dark:border-gray-600 text-black font-normal py-1 px-3 h-auto">TODAS AS LISTAS</Button>
                                    </div>
                                    {pendingTasks.length > 0 ? (
                                        <ul className="space-y-4">
                                            {pendingTasks.map(task => (
                                                <li key={task.id} className="flex items-start space-x-3">
                                                    <Icons.Star className={cn("w-4 h-4 mt-1 flex-shrink-0", task.status === 'Atrasada' ? 'text-red-500' : 'text-yellow-400')} />
                                                    <div>
                                                        <p className="text-sm text-gray-800 dark:text-gray-200">
                                                            <Link to={`/app/tarefas/${task.id}`} className="text-brand-blue hover:underline">
                                                                {task.title}
                                                            </Link>
                                                            {' '}– {task.dueDate ?? 'Sem data'}
                                                        </p>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                                            <span className={getStatusClasses(task.status)}>{task.status}</span>
                                                            {' • '}
                                                            {task.assignee}
                                                        </p>
                                                        <div className="mt-2 flex flex-wrap items-center gap-2">
                                                            {buildContextBadges(task).map(badge => {
                                                                const content = (
                                                                    <span className={cn(
                                                                        'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium',
                                                                        badge.tone
                                                                    )}>
                                                                        {badge.icon}
                                                                        {badge.label}
                                                                    </span>
                                                                );

                                                                return badge.to ? (
                                                                    <Link key={badge.id} to={badge.to} className="hover:opacity-90 transition-opacity">
                                                                        {content}
                                                                    </Link>
                                                                ) : (
                                                                    <span key={badge.id}>{content}</span>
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
                                                </li>
                                            ))}
                                        </ul>
                                    ) : (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma tarefa pendente.</p>
                                    )}
                                </CardContent>
                            </Card>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Processos e casos</CardTitle>
                                        <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer transition-transform hover:scale-110 hover:text-brand-blue"/>
                                    </CardHeader>
                                    <CardContent>
                                        <select className="w-full p-2 border rounded-md text-sm mb-4 dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200">
                                            <option>Últimos 30 dias</option>
                                            <option>Últimos 60 dias</option>
                                        </select>
                                        <a href="#" className="text-brand-blue hover:underline text-sm">1072 não tiveram movimentação</a>
                                        <br/>
                                        <a href="#" className="text-brand-blue hover:underline text-sm">1 tiveram movimentação</a>
                                    </CardContent>
                                </Card>
                                <Card>
                                    <CardHeader>
                                        <CardTitle>Estatísticas</CardTitle>
                                        <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer transition-transform hover:scale-110 hover:text-brand-blue"/>
                                    </CardHeader>
                                    <CardContent className="text-sm space-y-2 text-gray-800 dark:text-gray-300">
                                        <p><a href="#" className="text-brand-blue hover:underline">Atendimentos ativos: 1</a></p>
                                        <p>Honorários a faturar: R$ 0,00</p>
                                        <p>Despesas a faturar: R$ 0,00</p>
                                        <p>Timesheet 30 dias: 0h</p>
                                        <p>Documentos 30 dias: 0</p>
                                        <p>Históricos 30 dias: 49</p>
                                    </CardContent>
                                </Card>
                            </div>
                        </div>

                        <div className="space-y-4">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Minhas atividades</CardTitle>
                                    <div className="flex items-center space-x-2">
                                        <select className="p-1 border rounded-md text-xs dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200">
                                            <option>Este mês</option>
                                        </select>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="flex justify-around text-center mb-4">
                                        <div>
                                            <p className="text-2xl font-light dark:text-gray-200">0</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Concluídas</p>
                                        </div>
                                        <div>
                                            <p className="text-2xl font-light text-red-500">0</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">Atrasadas</p>
                                        </div>
                                        <div>
                                            <p className="text-2xl font-light dark:text-gray-200">1</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">A concluir</p>
                                        </div>
                                    </div>
                                    <div style={{ width: '100%', height: 150 }}>
                                        <ResponsiveContainer>
                                            <BarChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                                                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'currentColor' }} />
                                                <YAxis tick={{ fontSize: 12, fill: 'currentColor' }} domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} />
                                                <Tooltip contentStyle={{ backgroundColor: 'white', border: '1px solid #ccc' }} />
                                                <Bar dataKey="A concluir" stackId="a" fill="#3b82f6" />
                                            </BarChart>
                                        </ResponsiveContainer>
                                    </div>
                                    <div className="text-center mt-2">
                                        <a href="#" className="text-sm text-brand-blue hover:underline">ANALISAR ATIVIDADES PELOS INDICADORES</a>
                                    </div>
                                </CardContent>
                            </Card>
                             <Card>
                                <CardHeader>
                                    <CardTitle>Lembretes</CardTitle>
                                    <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer transition-transform hover:scale-110 hover:text-brand-blue"/>
                                </CardHeader>
                                <CardContent className="text-sm space-y-4">
                                    <div>
                                        <h4 className="font-semibold dark:text-gray-200">HOJE:</h4>
                                        <p className="text-gray-500 dark:text-gray-400">Sem compromissos agendados</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold dark:text-gray-200">AMANHÃ:</h4>
                                        <p className="text-gray-500 dark:text-gray-400">Sem compromissos agendados</p>
                                    </div>
                                    <div>
                                        <h4 className="font-semibold dark:text-gray-200">FUTUROS: próximos 5 compromissos</h4>
                                        <div className="flex items-start mt-1">
                                            <Icons.Clock className="w-4 h-4 mr-2 mt-0.5 text-blue-500"/>
                                            <p className="dark:text-gray-300"><a href="#" className="text-brand-blue hover:underline">10 nov: ligar para cliente, pedir documentos</a><br/><span className="text-gray-500 dark:text-gray-400 text-xs">planejamento previdenciário</span></p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </ContentWrapper>
    );
};

export default Dashboard;
