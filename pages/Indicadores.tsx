import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend, AreaChart, Area } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';
import { formatCurrency } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';

// --- Mock Data for Charts ---
const financialOverviewData = [
  { month: 'Jul', Receitas: 18000, Despesas: 11000 },
  { month: 'Ago', Receitas: 25000, Despesas: 13000 },
  { month: 'Set', Receitas: 22000, Despesas: 14500 },
  { month: 'Out', Receitas: 31000, Despesas: 15000 },
  { month: 'Nov', Receitas: 28000, Despesas: 16000 },
];

const caseStatusData = [
  { name: 'Ativos', value: 1073 },
  { name: 'Arquivados', value: 450 },
  { name: 'Suspensos', value: 88 },
];

const newCasesData = [
  { month: 'Jul', value: 15 },
  { month: 'Ago', value: 22 },
  { month: 'Set', value: 18 },
  { month: 'Out', value: 25 },
  { month: 'Nov', value: 20 },
];

const taskProductivityData = [
    { name: 'Fernando K.', Concluídas: 45, Pendentes: 12, Atrasadas: 3 },
    { name: 'Camila G.', Concluídas: 55, Pendentes: 8, Atrasadas: 1 },
    { name: 'Estagiário', Concluídas: 30, Pendentes: 25, Atrasadas: 10 },
];

const COLORS = ['#6366f1', '#a7a9fc', '#d1d2fe']; // Brand blue tones

const KPI_CARDS = [
    { title: "Faturamento (Mês)", value: formatCurrency(28000), change: "+12%", changeType: 'increase', icon: Icons.Financeiro },
    { title: "Novos Casos (Mês)", value: "20", change: "-5%", changeType: 'decrease', icon: Icons.Processos },
    { title: "Tarefas Concluídas (Mês)", value: "130", change: "+8%", changeType: 'increase', icon: Icons.Task },
    { title: "Clientes Ativos", value: "89", change: "+2 novos", changeType: 'increase', icon: Icons.Contatos },
] as const;

const IndicadoresSkeleton = () => (
    <div className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}><CardContent className="p-4"><Skeleton className="h-20 w-full" /></CardContent></Card>
            ))}
        </div>
        <Card><CardContent className="p-4"><Skeleton className="h-32 w-full" /></CardContent></Card>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card><CardContent className="p-4"><Skeleton className="h-72 w-full" /></CardContent></Card>
            <Card><CardContent className="p-4"><Skeleton className="h-72 w-full" /></CardContent></Card>
        </div>
    </div>
);

const Indicadores: React.FC = () => {
    const [activeTab, setActiveTab] = useState('Visão Geral (IA)');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => setLoading(false), 1000);
        return () => clearTimeout(timer);
    }, []);

    const renderTabContent = () => {
        if (loading) return <IndicadoresSkeleton />;

        switch(activeTab) {
            case 'Visão Geral (IA)': return (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {KPI_CARDS.map(kpi => (
                            <Card key={kpi.title}>
                                <CardContent className="p-4 flex items-center">
                                    <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg mr-4">
                                        <kpi.icon className="w-6 h-6 text-brand-blue" />
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-500 dark:text-gray-400">{kpi.title}</p>
                                        <p className="text-2xl font-semibold dark:text-gray-200">{kpi.value}</p>
                                        <p className={cn("text-xs", kpi.changeType === 'increase' ? 'text-green-600' : 'text-red-600')}>{kpi.change}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                    <Card className="bg-blue-50 dark:bg-indigo-900/30 border-blue-200 dark:border-indigo-800">
                        <CardHeader>
                            <CardTitle className="flex items-center text-blue-900 dark:text-blue-200">
                                <Icons.Indicadores className="w-5 h-5 mr-2" />
                                Análise e Insights (Gerado por I.A.)
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-blue-800 dark:text-blue-200 space-y-2 text-sm">
                             <p><strong>• Ponto de Atenção:</strong> Notamos uma queda de <strong>20% na entrada de casos</strong> de Direito do Consumidor nos últimos 60 dias. <strong>Sugestão:</strong> Avaliar campanhas de marketing direcionadas ou reativar contatos antigos desta área.</p>
                             <p><strong>• Oportunidade:</strong> O faturamento com "Planejamentos Previdenciários" cresceu <strong>35% no trimestre</strong>, tornando-se sua 2ª maior fonte de receita. <strong>Sugestão:</strong> Criar pacotes de serviços consultivos para potencializar essa área.</p>
                             <p><strong>• Eficiência:</strong> O tempo médio para conclusão de tarefas do tipo "Elaborar Petição" aumentou 15%. <strong>Sugestão:</strong> Revisar os modelos de documentos para agilizar o preenchimento.</p>
                        </CardContent>
                    </Card>
                     <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        <Card>
                             <CardHeader><CardTitle>Visão Financeira (Últimos 5 meses)</CardTitle></CardHeader>
                             <CardContent className="h-72">
                                <ResponsiveContainer width="100%" height="100%">
                                     <BarChart data={financialOverviewData}>
                                        <XAxis dataKey="month" fontSize={12} tickLine={false} axisLine={false} tick={{ fill: 'currentColor' }} />
                                        <YAxis fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${(value as number / 1000)}k`} tick={{ fill: 'currentColor' }} />
                                        <Tooltip formatter={(value) => formatCurrency(value as number)} />
                                        <Legend wrapperStyle={{fontSize: "12px"}}/>
                                        <Bar dataKey="Receitas" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="Despesas" fill="#d1d2fe" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                             </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Distribuição de Processos</CardTitle></CardHeader>
                            <CardContent className="h-72">
                                 <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie data={caseStatusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                                            {caseStatusData.map((entry, index) => (<Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />))}
                                        </Pie>
                                        <Tooltip formatter={(value) => `${value} processos`} />
                                        <Legend wrapperStyle={{fontSize: "12px"}}/>
                                    </PieChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                     </div>
                </div>
            );
            case 'Financeiro': return (
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="lg:col-span-2">
                        <CardHeader><CardTitle>Receitas vs. Despesas Detalhado</CardTitle></CardHeader>
                        <CardContent className="h-80">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={financialOverviewData}>
                                    <XAxis dataKey="month" fontSize={12} tick={{ fill: 'currentColor' }} />
                                    <YAxis fontSize={12} tickFormatter={(value) => formatCurrency(value as number)} tick={{ fill: 'currentColor' }} />
                                    <Tooltip formatter={(value) => formatCurrency(value as number)} />
                                    <Legend wrapperStyle={{fontSize: "12px"}}/>
                                    <Area type="monotone" dataKey="Receitas" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                                    <Area type="monotone" dataKey="Despesas" stroke="#a7a9fc" fill="#a7a9fc" fillOpacity={0.3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                 </div>
            );
            case 'Clientes & Casos': return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="lg:col-span-2">
                        <CardHeader><CardTitle>Entrada de Novos Casos</CardTitle></CardHeader>
                        <CardContent className="h-80">
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={newCasesData}>
                                    <XAxis dataKey="month" fontSize={12} tick={{ fill: 'currentColor' }} />
                                    <YAxis fontSize={12} tick={{ fill: 'currentColor' }} />
                                    <Tooltip />
                                    <Legend wrapperStyle={{fontSize: "12px"}}/>
                                    <Line type="monotone" dataKey="value" name="Novos Casos" stroke="#6366f1" strokeWidth={2} activeDot={{ r: 8 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </div>
            );
            case 'Produtividade': return (
                <Card>
                    <CardHeader><CardTitle>Desempenho da Equipe (Tarefas no Mês)</CardTitle></CardHeader>
                    <CardContent className="h-96">
                        <ResponsiveContainer width="100%" height="100%">
                             <BarChart data={taskProductivityData} layout="vertical">
                                <XAxis type="number" hide />
                                <YAxis type="category" dataKey="name" width={100} fontSize={12} tick={{ fill: 'currentColor' }} />
                                <Tooltip />
                                <Legend wrapperStyle={{fontSize: "12px"}}/>
                                <Bar dataKey="Concluídas" stackId="a" fill="#a7a9fc" />
                                <Bar dataKey="Pendentes" stackId="a" fill="#d1d2fe" />
                                <Bar dataKey="Atrasadas" stackId="a" fill="#6366f1" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            );
            default: return null;
        }
    }

    return (
        <ContentWrapper>
            <div className="p-6">
                <div className="space-y-6">
                    <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Indicadores de Desempenho</h2>
                    <div className="border-b border-gray-200 dark:border-gray-700">
                        <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                            {['Visão Geral (IA)', 'Financeiro', 'Clientes & Casos', 'Produtividade'].map((tab) => (
                                <button key={tab} onClick={() => setActiveTab(tab)}
                                    className={cn(
                                        'whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm',
                                        activeTab === tab ? 'border-brand-blue text-brand-blue' : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                                    )}>
                                    {tab}
                                </button>
                            ))}
                        </nav>
                    </div>
                    {renderTabContent()}
                </div>
            </div>
        </ContentWrapper>
    );
};

export default Indicadores;