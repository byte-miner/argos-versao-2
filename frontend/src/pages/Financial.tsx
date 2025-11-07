import React, { useState, useMemo, useEffect } from 'react';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { FinancialTransaction } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { cn } from '../lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';

const COLORS = ['#6366f1', '#818cf8', '#a7a9fc', '#c7d2fe', '#e0e7ff'];

type FluxoDeCaixaViewProps = {
    financials: FinancialTransaction[];
};

const FluxoDeCaixaView: React.FC<FluxoDeCaixaViewProps> = ({ financials }) => {
    const financialSummary = useMemo(() => {
        const paid = financials.filter(t => t.status === 'Pago');
        const pending = financials.filter(t => t.status === 'Pendente');

        const currentBalance = paid.reduce((acc, t) => acc + t.value, 0);
        const toReceive = pending.filter(t => t.type === 'Receita').reduce((acc, t) => acc + t.value, 0);
        const toPay = pending.filter(t => t.type === 'Despesa').reduce((acc, t) => acc + t.value, 0);

        return {
            currentBalance,
            toReceive,
            toPay,
            projectedBalance: currentBalance + toReceive + toPay,
        };
    }, [financials]);

    const revenueByCategory = useMemo(() => {
        const revenue = financials.filter(t => t.type === 'Receita' && t.status === 'Pago');
        const categoryMap = new Map<string, number>();
        revenue.forEach(t => {
            categoryMap.set(t.category, (categoryMap.get(t.category) || 0) + t.value);
        });
        return Array.from(categoryMap.entries()).map(([name, value]) => ({ name, value }));
    }, [financials]);

    const topClients = useMemo(() => {
        const clientRevenue = new Map<string, number>();
        financials
            .filter(t => t.type === 'Receita' && t.status === 'Pago')
            .forEach(t => {
                const clientName = t.description.split(' - ')[1] || 'Não identificado';
                clientRevenue.set(clientName, (clientRevenue.get(clientName) || 0) + t.value);
            });
        return Array.from(clientRevenue.entries())
            .map(([name, value]) => ({ name, value }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 5);
    }, [financials]);

    const upcomingTransactions = useMemo(() => {
        return financials
            .filter(t => t.status === 'Pendente' && new Date(t.date) >= new Date())
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [financials]);

    type KpiCard = {
        title: string;
        value: number;
        icon: (props: React.SVGProps<SVGSVGElement>) => React.ReactElement;
        color?: string;
    };

    const kpiCards: KpiCard[] = [
        { title: 'Saldo Atual', value: financialSummary.currentBalance, icon: Icons.Financeiro },
        { title: 'A Receber (Pendente)', value: financialSummary.toReceive, icon: Icons.CheckCircle, color: 'text-green-600' },
        { title: 'A Pagar (Pendente)', value: financialSummary.toPay, icon: Icons.Clock, color: 'text-red-600' },
        { title: 'Saldo Previsto', value: financialSummary.projectedBalance, icon: Icons.Indicadores },
    ];

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {kpiCards.map(kpi => (
                    <Card key={kpi.title}>
                        <CardContent className="p-3 flex items-center">
                            <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg mr-4">
                                <kpi.icon className={cn('w-6 h-6 text-brand-blue', kpi.color)} />
                            </div>
                            <div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">{kpi.title}</p>
                                <p className={cn('text-2xl font-semibold', kpi.value >= 0 ? 'text-gray-800 dark:text-gray-200' : 'text-red-600 dark:text-red-500')}>
                                    {formatCurrency(kpi.value)}
                                </p>
                            </div>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Receitas por Categoria</CardTitle>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={revenueByCategory}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius={80}
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                >
                                    {revenueByCategory.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(value as number)} />
                                <Legend wrapperStyle={{ fontSize: '12px' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Maiores Clientes Pagadores</CardTitle>
                    </CardHeader>
                    <CardContent className="h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={topClients} layout="vertical" margin={{ left: 100 }}>
                                <XAxis type="number" hide />
                                <YAxis type="category" dataKey="name" width={100} tick={{ fontSize: 12, fill: 'currentColor' }} />
                                <Tooltip formatter={(value) => formatCurrency(value as number)} />
                                <Bar dataKey="value" fill="#818cf8" radius={[0, 4, 4, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Próximos Lançamentos (Previsão)</CardTitle>
                </CardHeader>
                <CardContent>
                    {upcomingTransactions.length > 0 ? (
                        <ul className="divide-y dark:divide-gray-700">
                            {upcomingTransactions.map(t => (
                                <li key={t.id} className="py-2 flex justify-between items-center text-sm">
                                    <div>
                                        <span className="font-medium dark:text-gray-200">{formatDate(t.date)}</span> -{' '}
                                        <span className="dark:text-gray-300">{t.description}</span>
                                    </div>
                                    <span className={cn('font-semibold', t.type === 'Receita' ? 'text-green-600' : 'text-red-600')}>
                                        {formatCurrency(t.value)}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-8">
                            Nenhum lançamento futuro pendente.
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};

const FinancialSkeleton = () => (
    <Card>
        <CardContent className="p-3">
            <div className="flex justify-between py-4 border-b dark:border-gray-700">
                <Skeleton className="h-9 w-80" />
                <Skeleton className="h-9 w-48" />
            </div>
            <div className="flex justify-between py-4">
                <Skeleton className="h-9 w-96" />
                <Skeleton className="h-9 w-32" />
            </div>
            <Skeleton className="h-64 w-full" />
        </CardContent>
    </Card>
);

const Financial: React.FC = () => {
    const [activeMainTab, setActiveMainTab] = useState('Lançamentos');
    const [activeSubTab, setActiveSubTab] = useState('Todos');
    const [financials, setFinancials] = useState<FinancialTransaction[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const fetchFinancials = async () => {
            setLoading(true);
            try {
                const response = await api.get<FinancialTransaction[]>('/financial-transactions');
                if (!active) {
                    return;
                }
                setFinancials(response.data);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch financial transactions', err);
                setError('Não foi possível carregar os lançamentos financeiros.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchFinancials();
        return () => {
            active = false;
        };
    }, []);

    const renderLancamentos = () => (
        <Card>
            <CardContent>
                <div className="flex justify-between items-center py-4 border-b dark:border-gray-700">
                    <div className="flex items-center space-x-2">
                        <div className="relative flex-grow w-80">
                            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Encontre um lançamento"
                                className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none"
                            />
                        </div>
                        <Button variant="secondary" className="font-normal border bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200">
                            1 CONTA(S)
                        </Button>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Button variant="secondary" className="font-normal border bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200">
                            HOJE
                        </Button>
                        <Button variant="ghost" className="p-2 border rounded-md dark:border-gray-600">
                            <Icons.ChevronsLeft className="w-5 h-5" />
                        </Button>
                        <Button variant="ghost" className="p-2 border rounded-md dark:border-gray-600">
                            <Icons.ChevronsRight className="w-5 h-5" />
                        </Button>
                        <Button variant="ghost" className="p-2 border rounded-md dark:border-gray-600">
                            <Icons.Printer className="w-5 h-5" />
                        </Button>
                    </div>
                </div>

                <div className="flex items-center justify-between py-4">
                    <div className="flex space-x-1 bg-gray-200 dark:bg-gray-900 p-1 rounded-md">
                        {['Todos', 'A pagar / A receber', 'Pagos e recebidos'].map(tab => (
                            <button
                                key={tab}
                                onClick={() => setActiveSubTab(tab)}
                                className={cn('px-3 py-1 text-sm rounded-md', activeSubTab === tab ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-600 dark:text-gray-300')}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>
                    <Button variant="secondary" className="font-normal border bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200">
                        EXPANDIR TODOS
                    </Button>
                </div>

                {error ? (
                    <div className="py-10 text-center text-sm text-red-500">{error}</div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left">
                            <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-light-gray dark:bg-gray-700">
                                <tr>
                                    <th className="p-2">DATA</th>
                                    <th className="p-2">TIPO</th>
                                    <th className="p-2">RECEBIDO DE/PAGO PARA</th>
                                    <th className="p-2">DESCRIÇÃO</th>
                                    <th className="p-2">CATEGORIA</th>
                                    <th className="p-2">BOLETO</th>
                                    <th className="p-2 text-right">VALOR</th>
                                </tr>
                            </thead>
                            <tbody>
                                {financials.map(item => (
                                    <tr
                                        key={item.id}
                                        className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50"
                                    >
                                        <td className="p-2 dark:text-gray-300">{formatDate(item.date)}</td>
                                        <td className="p-2">{item.type === 'Receita' ? <span className="text-green-500">↑</span> : <span className="text-red-500">↓</span>}</td>
                                        <td className="p-2 dark:text-gray-300">-</td>
                                        <td className="p-2 font-medium text-gray-800 dark:text-gray-200">{item.description}</td>
                                        <td className="p-2">
                                            <span className="text-xs bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300 px-2 py-1 rounded-full">
                                                {item.category}
                                            </span>
                                        </td>
                                        <td className="p-2 text-center dark:text-gray-300">-</td>
                                        <td className={cn('p-2 font-medium text-right', item.value > 0 ? 'text-green-600' : 'text-red-600')}>
                                            {formatCurrency(item.value)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </CardContent>
        </Card>
    );

    const renderContent = () => {
        if (loading) return <FinancialSkeleton />;

        if (error && financials.length === 0) {
            return (
                <Card>
                    <CardContent className="p-3 text-center text-sm text-red-500">{error}</CardContent>
                </Card>
            );
        }

        switch (activeMainTab) {
            case 'Lançamentos':
                return renderLancamentos();
            case 'Faturas':
                return <Card><CardContent><p>Listagem de faturas emitidas para clientes.</p></CardContent></Card>;
            case 'Fluxo de caixa':
                return <FluxoDeCaixaView financials={financials} />;
            case 'Configurações':
                return <Card><CardContent><p>Seção para configurar categorias financeiras.</p></CardContent></Card>;
            default:
                return null;
        }
    };

    return (
        <ContentWrapper>
            <div className="p-4">
                <div className="space-y-4">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Financeiro</h2>
                        <Button variant="primary" className="px-4 py-2">ADICIONAR LANÇAMENTO</Button>
                    </div>

                    <Card className="p-4 bg-blue-50 dark:bg-indigo-900/30 border-blue-200 dark:border-indigo-800">
                        <div className="flex items-center justify-between">
                            <p className="text-sm text-blue-800 dark:text-blue-200">
                                Oba, você já usou o módulo financeiro! Continue assim, desfrute dos benefícios e aproveite os dias gratuitos que ainda restam. Ou, se desejar, contrate um plano para ter acesso definitivo.
                            </p>
                            <Button variant="secondary" className="bg-white dark:bg-gray-800 border-blue-300 dark:border-blue-600 text-blue-800 dark:text-blue-200 font-semibold px-4">
                                CONHECER PLANOS
                            </Button>
                        </div>
                    </Card>

                    <div className="border-b border-gray-200 dark:border-gray-700">
                        <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                            {['Lançamentos', 'Faturas', 'Fluxo de caixa', 'Configurações'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveMainTab(tab)}
                                    className={cn(
                                        'whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm',
                                        activeMainTab === tab
                                            ? 'border-brand-blue text-brand-blue'
                                            : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                                    )}
                                >
                                    {tab}
                                </button>
                            ))}
                        </nav>
                    </div>

                    {renderContent()}
                </div>
            </div>
        </ContentWrapper>
    );
};

export default Financial;
