
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { useMockData } from '../hooks/useMockData';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';

const chartData = [
  { name: 'Tarefa', Concluídas: 0, Atrasadas: 0, 'A concluir': 1 },
  { name: 'Evento', Concluídas: 0, Atrasadas: 0, 'A concluir': 0 },
];

const Dashboard: React.FC = () => {
    const { tasks } = useMockData();
    const pendingTasks = tasks.filter(t => t.status === 'Pendente' || t.status === 'Atrasada');

    const getStatusClasses = (status: 'Pendente' | 'Concluída' | 'Atrasada') => {
        switch (status) {
            case 'Atrasada': return 'text-red-500';
            case 'Concluída': return 'text-green-500';
            default: return 'text-yellow-600';
        }
    };
    
    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-light text-gray-800">Área de trabalho</h2>
                <div className="flex items-center space-x-2">
                    <Button variant="primary" className="px-4 py-2">ADICIONAR TAREFA</Button>
                    <Button variant="ghost" className="p-2"><Icons.Printer className="w-5 h-5"/></Button>
                    <Button variant="ghost" className="p-2"><Icons.Paperclip className="w-5 h-5"/></Button>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 space-y-6">
                    <Card>
                        <CardContent>
                            <div className="flex items-center space-x-2 mb-4">
                                <Button variant="secondary" className="bg-white border text-black font-normal py-1 px-3 h-auto">TODAS AS LISTAS</Button>
                            </div>
                            {pendingTasks.length > 0 ? (
                                <ul className="space-y-4">
                                    {pendingTasks.map(task => (
                                        <li key={task.id} className="flex items-start space-x-3">
                                            <Icons.Star className={cn("w-4 h-4 mt-1 flex-shrink-0", task.status === 'Atrasada' ? 'text-red-500' : 'text-yellow-400')} />
                                            <div>
                                                <p className="text-sm text-gray-800">
                                                    <a href="#" className="text-brand-blue hover:underline">{task.title}</a> - {task.dueDate}
                                                </p>
                                                <p className="text-xs text-gray-500">{task.relatedCase} • <span className={getStatusClasses(task.status)}>{task.status}</span> • {task.assignee}</p>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-gray-500">Nenhuma tarefa pendente.</p>
                            )}
                        </CardContent>
                    </Card>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Processos e casos</CardTitle>
                                <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer"/>
                            </CardHeader>
                            <CardContent>
                                <select className="w-full p-2 border rounded-md text-sm mb-4">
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
                                <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer"/>
                            </CardHeader>
                            <CardContent className="text-sm space-y-2">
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

                <div className="space-y-6">
                    <Card>
                        <CardHeader>
                            <CardTitle>Minhas atividades</CardTitle>
                            <div className="flex items-center space-x-2">
                                <select className="p-1 border rounded-md text-xs">
                                    <option>Este mês</option>
                                </select>
                            </div>
                        </CardHeader>
                        <CardContent>
                            <div className="flex justify-around text-center mb-4">
                                <div>
                                    <p className="text-2xl font-light">0</p>
                                    <p className="text-xs text-gray-500">Concluídas</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-light text-red-500">0</p>
                                    <p className="text-xs text-gray-500">Atrasadas</p>
                                </div>
                                <div>
                                    <p className="text-2xl font-light">1</p>
                                    <p className="text-xs text-gray-500">A concluir</p>
                                </div>
                            </div>
                            <div style={{ width: '100%', height: 150 }}>
                                <ResponsiveContainer>
                                    <BarChart data={chartData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                                        <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                                        <YAxis tick={{ fontSize: 12 }} domain={[0, 4]} ticks={[0, 1, 2, 3, 4]} />
                                        <Tooltip />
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
                            <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer"/>
                        </CardHeader>
                        <CardContent className="text-sm space-y-4">
                            <div>
                                <h4 className="font-semibold">HOJE:</h4>
                                <p className="text-gray-500">Sem compromissos agendados</p>
                            </div>
                            <div>
                                <h4 className="font-semibold">AMANHÃ:</h4>
                                <p className="text-gray-500">Sem compromissos agendados</p>
                            </div>
                            <div>
                                <h4 className="font-semibold">FUTUROS: próximos 5 compromissos</h4>
                                <div className="flex items-start mt-1">
                                    <Icons.Clock className="w-4 h-4 mr-2 mt-0.5 text-blue-500"/>
                                    <p><a href="#" className="text-brand-blue hover:underline">10 nov: ligar para cliente, pedir documentos</a><br/><span className="text-gray-500 text-xs">planejamento previdenciário</span></p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
