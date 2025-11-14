import React, { useState, useMemo, useEffect, useRef } from 'react';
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
                    <Card key={kpi.title} className="h-full">
                        <CardContent className="p-4 lg:p-5 rounded-md h-full flex flex-col min-h-[120px]">
                            <p className="text-sm text-gray-600 dark:text-gray-300 font-medium">{kpi.title}</p>
                            <p className={cn('text-metric font-black leading-tight mt-2 flex-1', kpi.value < 0 && 'text-red-600 dark:text-red-500')}>
                                {kpi.value < 0 ? (
                                    <span className="inline-flex items-center">
                                        <svg
                                            className="w-4 h-4 mr-1"
                                            viewBox="0 0 16 16"
                                            fill="none"
                                            xmlns="http://www.w3.org/2000/svg"
                                        >
                                            <path
                                                d="M2 6 L6 10 L9 7 L14 12"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                            <path
                                                d="M11 12 H14 V9"
                                                stroke="currentColor"
                                                strokeWidth="2"
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                            />
                                        </svg>
                                        {formatCurrency(Math.abs(kpi.value))}
                                    </span>
                                ) : (
                                    formatCurrency(kpi.value)
                                )}
                            </p>
                        </CardContent>
                    </Card>
                ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Card>
                    <CardHeader>
                        <CardTitle>Receitas por Categoria</CardTitle>
                    </CardHeader>
                    <CardContent className="h-64 sm:h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={revenueByCategory}
                                    dataKey="value"
                                    nameKey="name"
                                    cx="50%"
                                    cy="50%"
                                    outerRadius="60%"
                                    labelLine={false}
                                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                                >
                                    {revenueByCategory.map((_, index) => (
                                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                    ))}
                                </Pie>
                                <Tooltip formatter={(value) => formatCurrency(value as number)} />
                                <Legend wrapperStyle={{ fontSize: '10px' }} />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Maiores Clientes Pagadores</CardTitle>
                    </CardHeader>
                    <CardContent className="h-64 sm:h-72">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={topClients} layout="vertical" margin={{ left: 60, right: 10 }}>
                                <defs>
                                    <linearGradient id="gradTopClients" x1="1" y1="0" x2="0" y2="0">
                                        <stop offset="0%" stopColor="#818cf8" stopOpacity="0.95" />
                                        <stop offset="100%" stopColor="#818cf8" stopOpacity="0.6" />
                                    </linearGradient>
                                </defs>
                                <XAxis type="number" hide />
                                <YAxis type="category" dataKey="name" width={60} tick={{ fontSize: 10, fill: 'currentColor' }} />
                                <Tooltip formatter={(value) => formatCurrency(value as number)} />
                                <Bar dataKey="value" fill="url(#gradTopClients)" stroke="#818cf8" strokeWidth={1.5} radius={[0, 4, 4, 0]} />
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
                                        {t.value < 0 ? (
                                            <span className="inline-flex items-center">
                                                <svg
                                                    className="w-4 h-4 mr-1"
                                                    viewBox="0 0 16 16"
                                                    fill="none"
                                                    xmlns="http://www.w3.org/2000/svg"
                                                >
                                                    <path
                                                        d="M2 6 L6 10 L9 7 L14 12"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    />
                                                    <path
                                                        d="M11 12 H14 V9"
                                                        stroke="currentColor"
                                                        strokeWidth="2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                    />
                                                </svg>
                                                {formatCurrency(Math.abs(t.value))}
                                            </span>
                                        ) : (
                                            formatCurrency(t.value)
                                        )}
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
    const [subTabDropdownOpen, setSubTabDropdownOpen] = useState(false);
    const subTabDropdownRef = useRef<HTMLDivElement>(null);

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

    // Close sub-tab dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (subTabDropdownRef.current && !subTabDropdownRef.current.contains(event.target as Node)) {
                setSubTabDropdownOpen(false);
            }
        };

        if (subTabDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [subTabDropdownOpen]);

    const renderLancamentos = () => (
        <Card className='p-4'>
            <CardContent>
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 py-3 sm:py-4 border-b dark:border-gray-700">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:space-x-2 flex-1">
                        <div className="relative flex-grow w-full sm:w-80">
                            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Encontre um lançamento"
                                className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none"
                            />
                        </div>
                        <Button variant="secondary" className="font-normal border bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 whitespace-nowrap text-xs sm:text-sm">
                            1 CONTA(S)
                        </Button>
                    </div>
                    <div className="flex items-center justify-end sm:justify-start gap-2">
                        <Button variant="secondary" className="font-normal border bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 text-xs sm:text-sm px-2 sm:px-3">
                            HOJE
                        </Button>
                        <Button variant="ghost" className="p-1.5 sm:p-2 border rounded-md dark:border-gray-600">
                            <Icons.ChevronsLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                        </Button>
                        <Button variant="ghost" className="p-1.5 sm:p-2 border rounded-md dark:border-gray-600">
                            <Icons.ChevronsRight className="w-4 h-4 sm:w-5 sm:h-5" />
                        </Button>
                        <Button variant="ghost" className="p-1.5 sm:p-2 border rounded-md dark:border-gray-600">
                            <Icons.Printer className="w-4 h-4 sm:w-5 sm:h-5" />
                        </Button>
                    </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 py-3 sm:py-4">
                    {/* Desktop: Button Group */}
                    <div className="hidden md:flex space-x-1 bg-gray-200 dark:bg-gray-800 p-1 rounded-md">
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

                    {/* Mobile: Dropdown */}
                    <div className="relative md:hidden" ref={subTabDropdownRef}>
                        <button
                            type="button"
                            onClick={() => setSubTabDropdownOpen(!subTabDropdownOpen)}
                            className="w-full flex items-center justify-between gap-2 rounded-md bg-gray-200 dark:bg-gray-900 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700"
                        >
                            <span>{activeSubTab}</span>
                            <Icons.ChevronDown className={cn(
                                "w-4 h-4 transition-transform duration-200",
                                subTabDropdownOpen && 'rotate-180'
                            )} />
                        </button>
                        {subTabDropdownOpen && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 overflow-hidden animate-fade-in">
                                {['Todos', 'A pagar / A receber', 'Pagos e recebidos'].map(tab => (
                                    <button
                                        key={tab}
                                        onClick={() => {
                                            setActiveSubTab(tab);
                                            setSubTabDropdownOpen(false);
                                        }}
                                        className={cn(
                                            'w-full text-left px-4 py-3 text-sm font-medium transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0',
                                            activeSubTab === tab
                                                ? 'bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                                        )}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    <Button variant="secondary" className="font-normal border bg-white dark:bg-gray-700 dark:border-gray-600 dark:text-gray-200 text-xs sm:text-sm w-full sm:w-auto">
                        EXPANDIR TODOS
                    </Button>
                </div>

                {error ? (
                    <div className="py-10 text-center text-sm text-red-500">{error}</div>
                ) : (
                    <div className="overflow-x-auto rounded-lg -mx-2 sm:mx-0">
                        <div className="min-w-[600px] sm:min-w-0">
                            <table className="w-full text-sm text-left">
                                <thead className="text-xs text-gray-400 dark:text-gray-400 bg-gray-200/50 dark:bg-gray-700">
                                    <tr>
                                        <th className="p-1.5 sm:p-2 whitespace-nowrap">DATA</th>
                                        <th className="p-1.5 sm:p-2 whitespace-nowrap">TIPO</th>
                                        <th className="p-1.5 sm:p-2 whitespace-nowrap hidden md:table-cell">RECEBIDO DE/PAGO PARA</th>
                                        <th className="p-1.5 sm:p-2 whitespace-nowrap">DESCRIÇÃO</th>
                                        <th className="p-1.5 sm:p-2 whitespace-nowrap">CATEGORIA</th>
                                        <th className="p-1.5 sm:p-2 whitespace-nowrap hidden lg:table-cell">BOLETO</th>
                                        <th className="p-1.5 sm:p-2 text-right whitespace-nowrap">VALOR</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {financials.map((item, index) => (
                                        <tr
                                            key={item.id}
                                            className={cn(
                                                "bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50",
                                                index < financials.length - 1 && "border-b dark:border-gray-700"
                                            )}
                                        >
                                            <td className="p-1.5 sm:p-2 dark:text-gray-300 text-xs sm:text-sm">{formatDate(item.date)}</td>
                                            <td className="p-1.5 sm:p-2 text-center">
                                                {item.type === 'Receita' ? (
                                                    <svg
                                                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-green-600"
                                                        viewBox="0 0 16 16"
                                                        fill="none"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                    >
                                                        <path
                                                            d="M2 10 L6 6 L9 9 L14 4"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        />
                                                        <path
                                                            d="M11 4 H14 V7"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        />
                                                    </svg>
                                                ) : (
                                                    <svg
                                                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-red-600"
                                                        viewBox="0 0 16 16"
                                                        fill="none"
                                                        xmlns="http://www.w3.org/2000/svg"
                                                    >
                                                        <path
                                                            d="M2 6 L6 10 L9 7 L14 12"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        />
                                                        <path
                                                            d="M11 12 H14 V9"
                                                            stroke="currentColor"
                                                            strokeWidth="2"
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        />
                                                    </svg>
                                                )}
                                            </td>
                                            <td className="p-1.5 sm:p-2 dark:text-gray-300 hidden md:table-cell text-xs sm:text-sm"></td>
                                            <td className="p-1.5 sm:p-2 text-gray-800 dark:text-gray-300 text-xs sm:text-sm">{item.description}</td>
                                            <td className="p-1.5 sm:p-2">
                                                <span className="text-[10px] sm:text-xs bg-brand-blue/20 text-brand-blue dark:text-gray-300 dark:bg-brand-blue/80 dark:text-brand-blue/70 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-sm">
                                                    {item.category}
                                                </span>
                                            </td>
                                            <td className="p-1.5 sm:p-2 text-center dark:text-gray-300 hidden lg:table-cell text-xs sm:text-sm"></td>
                                            <td className={cn('p-1.5 sm:p-2 font-medium text-right text-xs sm:text-sm', item.value > 0 ? 'text-green-600' : 'text-red-600')}>
                                                {item.value < 0 ? (
                                                    <span className="inline-flex items-center">
                                                        <svg
                                                            className="w-3.5 h-3.5 sm:w-4 sm:h-4 mr-0.5 sm:mr-1"
                                                            viewBox="0 0 16 16"
                                                            fill="none"
                                                            xmlns="http://www.w3.org/2000/svg"
                                                        >
                                                            <path
                                                                d="M2 6 L6 10 L9 7 L14 12"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                            />
                                                            <path
                                                                d="M11 12 H14 V9"
                                                                stroke="currentColor"
                                                                strokeWidth="2"
                                                                strokeLinecap="round"
                                                                strokeLinejoin="round"
                                                            />
                                                        </svg>
                                                        {formatCurrency(Math.abs(item.value))}
                                                    </span>
                                                ) : (
                                                    formatCurrency(item.value)
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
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
            <div className="p-2 sm:p-4">
                <div className="space-y-3 sm:space-y-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                        <h2 className="heading-2 text-xl sm:text-2xl">Financeiro</h2>
                        <Button variant="primary" className="px-3 sm:px-4 py-2 text-xs sm:text-sm w-full sm:w-auto">
                            <span className="hidden sm:inline">ADICIONAR LANÇAMENTO</span>
                            <span className="sm:hidden">ADICIONAR</span>
                        </Button>
                    </div>

                    <Card className="p-3 sm:p-4 bg-blue-100 dark:bg-indigo-900/30">
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <p className="text-xs sm:text-sm text-blue-800 dark:text-blue-200">
                                Oba, você já usou o módulo financeiro! Continue assim, desfrute dos benefícios e aproveite os dias gratuitos que ainda restam. Ou, se desejar, contrate um plano para ter acesso definitivo.
                            </p>
                            <Button variant="secondary" className="bg-white dark:bg-gray-800 border-blue-300 dark:border-blue-600 text-blue-800 dark:text-blue-200 font-semibold px-3 sm:px-4 text-xs sm:text-sm whitespace-nowrap w-full sm:w-auto">
                                CONHECER PLANOS
                            </Button>
                        </div>
                    </Card>

                    <div className="border-b border-gray-200 dark:border-gray-700 overflow-x-auto scrollbar-hide">
                        <nav className="-mb-px flex space-x-4 sm:space-x-6 min-w-max sm:min-w-0" aria-label="Tabs">
                            {['Lançamentos', 'Faturas', 'Fluxo de caixa', 'Configurações'].map(tab => (
                                <button
                                    key={tab}
                                    onClick={() => setActiveMainTab(tab)}
                                    className={cn(
                                        'whitespace-nowrap py-2 sm:py-3 px-1 border-b-2 font-medium text-xs sm:text-sm',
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
