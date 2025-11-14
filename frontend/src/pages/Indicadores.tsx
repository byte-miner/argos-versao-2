import React, { useState, useEffect, useRef } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell, Legend, AreaChart, Area, CartesianGrid } from 'recharts';
import { Card, CardHeader, CardTitle, CardContent } from '../components/ui/Card';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';
import { formatCurrency } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import { useTheme } from '../components/ThemeProvider';

// --- Mock Data for Charts ---
const financialOverviewData = [
    { month: 'Jan', Receitas: 19000, Despesas: 12000 },
    { month: 'Fev', Receitas: 21000, Despesas: 12500 },
    { month: 'Mar', Receitas: 20000, Despesas: 13000 },
    { month: 'Abr', Receitas: 23000, Despesas: 13500 },
    { month: 'Mai', Receitas: 24000, Despesas: 14000 },
    { month: 'Jun', Receitas: 22000, Despesas: 13200 },
  { month: 'Jul', Receitas: 18000, Despesas: 11000 },
  { month: 'Ago', Receitas: 25000, Despesas: 13000 },
  { month: 'Set', Receitas: 22000, Despesas: 14500 },
  { month: 'Out', Receitas: 31000, Despesas: 15000 },
  { month: 'Nov', Receitas: 28000, Despesas: 16000 },
    { month: 'Dez', Receitas: 0, Despesas: 0 },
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

const monthlyProductivityData = [
    { month: 'Jan', monthFull: 'January', 'Completed Tasks': 18500, 'Pending Tasks': 12000 },
    { month: 'Feb', monthFull: 'February', 'Completed Tasks': 21000, 'Pending Tasks': 13500 },
    { month: 'Mar', monthFull: 'March', 'Completed Tasks': 19800, 'Pending Tasks': 14200 },
    { month: 'Apr', monthFull: 'April', 'Completed Tasks': 22500, 'Pending Tasks': 12800 },
    { month: 'May', monthFull: 'May', 'Completed Tasks': 21238, 'Pending Tasks': 14560 },
    { month: 'Jun', monthFull: 'June', 'Completed Tasks': 23800, 'Pending Tasks': 13200 },
    { month: 'Jul', monthFull: 'July', 'Completed Tasks': 22100, 'Pending Tasks': 13800 },
    { month: 'Aug', monthFull: 'August', 'Completed Tasks': 24500, 'Pending Tasks': 12500 },
    { month: 'Sep', monthFull: 'September', 'Completed Tasks': 23200, 'Pending Tasks': 14000 },
    { month: 'Oct', monthFull: 'October', 'Completed Tasks': 25000, 'Pending Tasks': 13000 },
    { month: 'Nov', monthFull: 'November', 'Completed Tasks': 24200, 'Pending Tasks': 13500 },
    { month: 'Dec', monthFull: 'December', 'Completed Tasks': 25800, 'Pending Tasks': 12800 },
];

// Helper function to get day of week for a given month
const getDayOfWeek = (month: string): string => {
    const monthMap: Record<string, number> = {
        'Jan': 0, 'Feb': 1, 'Mar': 2, 'Apr': 3, 'May': 4, 'Jun': 5,
        'Jul': 6, 'Aug': 0, 'Sep': 1, 'Oct': 2, 'Nov': 3, 'Dec': 4
    };
    const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    return days[monthMap[month] || 0];
};

const COLORS = ['#6366f1', '#a7a9fc', '#d1d2fe']; // Brand blue tones

const KPI_CARDS = [
    { title: "Faturamento (Mês)", value: formatCurrency(28000), change: "+12%", changeType: 'increase', icon: Icons.Financeiro },
    { title: "Novos Casos (Mês)", value: "20", change: "-5%", changeType: 'decrease', icon: Icons.Processos },
    { title: "Tarefas Concluídas (Mês)", value: "130", change: "+8%", changeType: 'increase', icon: Icons.Task },
    { title: "Clientes Ativos", value: "89", change: "+2 novos", changeType: 'increase', icon: Icons.Contatos },
] as const;

const IndicadoresSkeleton = () => (
    <div className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
                <Card key={i}><CardContent className="p-3"><Skeleton className="h-20 w-full" /></CardContent></Card>
            ))}
        </div>
        <Card><CardContent className="p-3"><Skeleton className="h-32 w-full" /></CardContent></Card>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card><CardContent className="p-3"><Skeleton className="h-72 w-full" /></CardContent></Card>
            <Card><CardContent className="p-3"><Skeleton className="h-72 w-full" /></CardContent></Card>
        </div>
    </div>
);

const Indicadores: React.FC = () => {
    const [activeTab, setActiveTab] = useState('Visão Geral (IA)');
    const [loading, setLoading] = useState(true);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);
    const { theme } = useTheme();
    const [isDark, setIsDark] = useState(false);

    const tabs = ['Visão Geral (IA)', 'Financeiro', 'Clientes & Casos', 'Produtividade'];

    useEffect(() => {
        const checkDarkMode = () => {
            if (theme === 'dark') {
                setIsDark(true);
            } else if (theme === 'light') {
                setIsDark(false);
            } else {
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

    useEffect(() => {
        const timer = setTimeout(() => setLoading(false), 1000);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };
        if (dropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
            return () => document.removeEventListener('mousedown', handleClickOutside);
        }
    }, [dropdownOpen]);

    const handleTabChange = (tab: string) => {
        setActiveTab(tab);
        setDropdownOpen(false);
    };

    const renderTabContent = () => {
        if (loading) return <IndicadoresSkeleton />;

        switch (activeTab) {
            case 'Visão Geral (IA)': return (
                <div className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        {KPI_CARDS.map(kpi => (
                            <Card key={kpi.title} className="border border-gray-200/80 dark:border-gray-700 rounded-lg bg-gray-100 dark:bg-gray-900 shadow-sm">
                                <CardContent className="p-2">
                                    <div className="flex items-center justify-between mb-3">
                                        <div className="px-2 flex items-center gap-2">
                                            <div className="w-2.5 h-2.5 rounded-full bg-brand-blue flex-shrink-0"></div>
                                            <p className="text-sm font-bold text-gray-700 dark:text-gray-300">{kpi.title}</p>
                                        </div>
                                        <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
                                            <Icons.MoreVertical className="w-4 h-4" />
                                        </button>
                                    </div>
                                    <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-3 border border-gray-200/80 dark:border-gray-700">
                                        <div className="flex items-center gap-4">
                                            <p className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100 leading-tight">{kpi.value}</p>
                                            <span
                                                className={cn(
                                                    'inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap flex-shrink-0',
                                                    kpi.changeType === 'increase'
                                                        ? 'bg-green-100 text-green-600 dark:bg-green-900/30 dark:text-green-400'
                                                        : 'bg-red-100 text-red-600 dark:bg-red-900/30 dark:text-red-400'
                                                )}
                                            >
                                                {kpi.changeType === 'increase' ? (
                                                    <svg
                                                        className="w-3.5 h-3.5"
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
                                                        className="w-3.5 h-3.5"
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
                                                {kpi.change}
                                            </span>
                                    </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                    <div className="flex flex-col lg:flex-row gap-4">
                        <Card className="border-0 flex-[3]">
                            <CardHeader className="p-0 pb-6 border-b-0"><CardTitle className='text-xl font-black'>Visão Financeira</CardTitle></CardHeader>
                            <CardContent className="h-64 lg:h-80 p-0">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={financialOverviewData} barCategoryGap="20%">
                                        <defs>
                                            <linearGradient id="gradReceitas" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#d1d2fe" stopOpacity="0.95" />
                                                <stop offset="100%" stopColor="#d1d2fe" stopOpacity="0.6" />
                                            </linearGradient>
                                            <linearGradient id="gradDespesas" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.95" />
                                                <stop offset="100%" stopColor="#6366f1" stopOpacity="0.6" />
                                            </linearGradient>
                                        </defs>
                                        <XAxis
                                            dataKey="month"
                                            fontSize={12}
                                            tickLine={false}
                                            axisLine={{ stroke: '#9ca3af', strokeWidth: 1 }}
                                            tick={{ fill: 'currentColor' }}
                                        />
                                        <CartesianGrid stroke={isDark ? "#4b5563" : "#d1d5db"} strokeWidth={1} horizontal={true} vertical={false} />
                                        <YAxis
                                            fontSize={12}
                                            tickLine={false}
                                            axisLine={{ stroke: isDark ? '#6b7280' : '#9ca3af', strokeWidth: 1 }}
                                            domain={[0, 50000]}
                                            ticks={[0, 10000, 20000, 30000, 40000, 50000]}
                                            tickFormatter={(value) => `${(value as number / 1000)}k`}
                                            tick={{ fill: isDark ? '#9ca3af' : 'currentColor' }}
                                        />
                                        <Tooltip
                                            content={({ active, payload, label }) => {
                                                if (active && payload && payload.length) {
                                                    const receitas = payload.find(p => p.dataKey === 'Receitas')?.value as number || 0;
                                                    const despesas = payload.find(p => p.dataKey === 'Despesas')?.value as number || 0;

                                                    return (
                                                        <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3">
                                                            <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                                {label}
                                                            </div>
                                                            <div className="space-y-1.5">
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-2.5 h-2.5 rounded-full bg-[#d1d2fe] flex-shrink-0"></div>
                                                                    <span className="text-xs text-gray-500 dark:text-gray-400">Receitas</span>
                                                                    <span className="text-xs font-bold text-gray-700 dark:text-gray-200 ml-auto">
                                                                        {formatCurrency(receitas)}
                                                                    </span>
                                                                </div>
                                                                <div className="flex items-center gap-2">
                                                                    <div className="w-2.5 h-2.5 rounded-full bg-[#6366f1] flex-shrink-0"></div>
                                                                    <span className="text-xs text-gray-500 dark:text-gray-400">Despesas</span>
                                                                    <span className="text-xs font-bold text-gray-700 dark:text-gray-200 ml-auto">
                                                                        {formatCurrency(despesas)}
                                                                    </span>
                                                                </div>
                                                            </div>
                                                        </div>
                                                    );
                                                }
                                                return null;
                                            }}
                                        />
                                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                                        <Bar
                                            dataKey="Despesas"
                                            stackId="a"
                                            fill="url(#gradDespesas)"
                                            stroke="#6366f1"
                                            strokeWidth={1.5}
                                            radius={[0, 0, 0, 0]}
                                            activeBar={false}
                                        />
                                        <Bar
                                            dataKey="Receitas"
                                            stackId="a"
                                            fill="url(#gradReceitas)"
                                            stroke="#d1d2fe"
                                            strokeWidth={1.5}
                                            radius={[8, 8, 0, 0]}
                                            activeBar={false}
                                        />
                                    </BarChart>
                                </ResponsiveContainer>
                             </CardContent>
                        </Card>
                        <Card className="border-0 flex-[2]">
                            <CardHeader className="p-0 pb-6 border-b-0"><CardTitle className='text-xl font-black'>Distribuição de Processos</CardTitle></CardHeader>
                            <CardContent className="h-64 lg:h-80 p-0">
                                 <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <defs>
                                            <linearGradient id="gradPie1" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#6366f1" stopOpacity={1} />
                                                <stop offset="100%" stopColor="#4f46e5" stopOpacity={1} />
                                            </linearGradient>
                                            <linearGradient id="gradPie2" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#a7a9fc" stopOpacity={1} />
                                                <stop offset="100%" stopColor="#818cf8" stopOpacity={1} />
                                            </linearGradient>
                                            <linearGradient id="gradPie3" x1="0" y1="0" x2="0" y2="1">
                                                <stop offset="0%" stopColor="#d1d2fe" stopOpacity={1} />
                                                <stop offset="100%" stopColor="#c7d2fe" stopOpacity={1} />
                                            </linearGradient>
                                        </defs>
                                        <Pie 
                                            data={caseStatusData} 
                                            dataKey="value" 
                                            nameKey="name" 
                                            cx="50%" 
                                            cy="50%" 
                                            outerRadius={80} 
                                            label
                                            stroke={isDark ? "#4b5563" : "transparent"}
                                            strokeWidth={isDark ? 2 : 0}
                                        >
                                            {caseStatusData.map((_, index) => {
                                                const gradientMap = ['url(#gradPie1)', 'url(#gradPie2)', 'url(#gradPie3)'];
                                                return (
                                                    <Cell 
                                                        key={`cell-${index}`} 
                                                        fill={gradientMap[index % gradientMap.length] || COLORS[index % COLORS.length]} 
                                                    />
                                                );
                                            })}
                                        </Pie>
                                        <Tooltip formatter={(value) => `${value} processos`} />
                                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                                    </PieChart>
                                </ResponsiveContainer>
                            </CardContent>
                        </Card>
                     </div>
                    <Card className="border-0">
                        <CardHeader className="border-b-0">
                            <CardTitle className="text-gray-900 dark:text-gray-100 text-xl font-black">
                                Analysis and Insights
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                {/* Point of Attention */}
                                <div className="p-4 bg-blue-50 border border-gray-200/80 dark:border-gray-900 dark:bg-gray-800/50 rounded-lg flex gap-3">
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-bold text-gray-400 dark:text-gray-100 mb-2">Point of Attention</h4>
                                        <p className="text-md text-blue-800 font-md dark:text-gray-300 mb-2">
                                            We have noticed a <span className="text-red-600 font-bold">20%</span> drop in consumer law case intake in the last 60 days.
                                        </p>
                                        <p className="text-md text-blue-800 font-md dark:text-gray-400">
                                            <strong className='text-gray-800 dark:text-gray-100'>Suggestion:</strong> Evaluate targeted marketing campaigns or reactivate old contacts in this area.
                                        </p>
                                    </div>
                                </div>

                                {/* Opportunity */}
                                <div className="p-4 bg-blue-50 border border-gray-200/80 dark:border-gray-900 dark:bg-gray-800/50 rounded-lg flex gap-3">
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-bold text-gray-400 dark:text-gray-100 mb-2">Opportunity</h4>
                                        <p className="text-md text-blue-800 font-md dark:text-gray-300 mb-2">
                                            Revenue from "Retirement Planning" grew <span className="text-green-600 font-bold">35%</span> in the quarter, becoming its 2nd largest source of income.
                                        </p>
                                        <p className="text-md text-blue-800 font-md dark:text-gray-400">
                                            <strong className='text-gray-800 dark:text-gray-100'>Suggestion:</strong> Create consulting service packages to enhance this area.
                                        </p>
                                    </div>
                                </div>

                                {/* Efficiency */}
                                <div className="p-4 bg-blue-50 border border-gray-200/80 dark:border-gray-900 dark:bg-gray-800/50 rounded-lg flex gap-3">
                                    <div className="flex-1 min-w-0">
                                        <h4 className="text-sm font-bold text-gray-400 dark:text-gray-100 mb-2">Efficiency</h4>
                                        <p className="text-md text-blue-800 font-md dark:text-gray-300 mb-2">
                                            The average time to complete tasks of the type "Draft Petition" increased by <span className="text-red-600 font-bold">15%</span>.
                                        </p>
                                        <p className="text-md text-blue-800 font-md dark:text-gray-400">
                                            <strong className='text-gray-800 dark:text-gray-100'>Suggestion:</strong> Review the document templates to speed up the completion process.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            );
            case 'Financeiro': return (
                 <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="lg:col-span-2">
                        <CardHeader><CardTitle>Receitas vs. Despesas Detalhado</CardTitle></CardHeader>
                        <CardContent className="h-96">
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={financialOverviewData}>
                                    <XAxis dataKey="month" fontSize={12} tick={{ fill: 'currentColor' }} />
                                    <YAxis fontSize={12} tickFormatter={(value) => formatCurrency(value as number)} tick={{ fill: 'currentColor' }} />
                                    <Tooltip formatter={(value) => formatCurrency(value as number)} />
                                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                                    <Area type="monotone" dataKey="Receitas" stroke="#6366f1" fill="#6366f1" fillOpacity={0.3} />
                                    <Area type="monotone" dataKey="Despesas" stroke="#a7a9fc" fill="#a7a9fc" fillOpacity={0.3} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                 </div>
            );
            case 'Clientes & Casos': return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="lg:col-span-2">
                        <CardHeader><CardTitle>Entrada de Novos Casos</CardTitle></CardHeader>
                        <CardContent className="h-96">
                             <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={newCasesData}>
                                    <XAxis dataKey="month" fontSize={12} tick={{ fill: 'currentColor' }} />
                                    <YAxis fontSize={12} tick={{ fill: 'currentColor' }} />
                                    <Tooltip />
                                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                                    <Line type="monotone" dataKey="value" name="Novos Casos" stroke="#6366f1" strokeWidth={2} activeDot={{ r: 8 }} />
                                </LineChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </div>
            );
            case 'Produtividade': return (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <Card className="lg:col-span-2">
                        <CardHeader className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                            <div>
                                <CardTitle>Monthly Productivity Overview</CardTitle>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Track task progress and completion rates over time.</p>
                            </div>
                            <div className="relative">
                                <select className="text-sm border border-gray-200 dark:border-gray-700 rounded-md px-3 py-1.5 bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-blue/50">
                                    <option>View: Bar Chart</option>
                                    <option>View: Line Chart</option>
                                    <option>View: Area Chart</option>
                                </select>
                            </div>
                        </CardHeader>
                        <CardContent className="h-80 lg:h-96">
                        <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={monthlyProductivityData}>
                                    <defs>
                                        <linearGradient id="gradPendingTasks" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#6366f1" stopOpacity="0.95" />
                                            <stop offset="100%" stopColor="#6366f1" stopOpacity="0.7" />
                                        </linearGradient>
                                        <linearGradient id="gradCompletedTasks" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="0%" stopColor="#a7a9fc" stopOpacity="0.95" />
                                            <stop offset="100%" stopColor="#a7a9fc" stopOpacity="0.6" />
                                        </linearGradient>
                                    </defs>
                                    <XAxis
                                        dataKey="month"
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        tick={{ fill: 'currentColor' }}
                                    />
                                    <YAxis
                                        fontSize={12}
                                        tickLine={false}
                                        axisLine={false}
                                        domain={[0, 40000]}
                                        tickFormatter={(value) => `${(value / 1000).toFixed(0)}k`}
                                        tick={{ fill: 'currentColor' }}
                                    />
                                    <Tooltip
                                        content={({ active, payload, label }) => {
                                            if (active && payload && payload.length) {
                                                const data = payload[0].payload;
                                                const dayOfWeek = getDayOfWeek(label);
                                                const completedTasks = payload.find(p => p.dataKey === 'Completed Tasks')?.value as number || 0;
                                                const pendingTasks = payload.find(p => p.dataKey === 'Pending Tasks')?.value as number || 0;

                                                return (
                                                    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg p-3">
                                                        <div className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                                                            {dayOfWeek}, 01 {data.monthFull} 2025
                                                        </div>
                                                        <div className="space-y-1.5">
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-2.5 h-2.5 rounded-full bg-[#a7a9fc] flex-shrink-0"></div>
                                                                <span className="text-xs text-gray-500 dark:text-gray-400">Completed Tasks</span>
                                                                <span className="text-xs font-bold text-gray-700 dark:text-gray-200 ml-auto">
                                                                    {completedTasks.toLocaleString('de-DE')}
                                                                </span>
                                                            </div>
                                                            <div className="flex items-center gap-2">
                                                                <div className="w-2.5 h-2.5 rounded-full bg-[#6366f1] flex-shrink-0"></div>
                                                                <span className="text-xs text-gray-500 dark:text-gray-400">Pending Tasks</span>
                                                                <span className="text-xs font-bold text-gray-700 dark:text-gray-200 ml-auto">
                                                                    {pendingTasks.toLocaleString('de-DE')}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            }
                                            return null;
                                        }}
                                    />
                                    <Legend
                                        wrapperStyle={{ fontSize: "12px", paddingTop: "20px" }}
                                        iconType="circle"
                                    />
                                    <Bar
                                        dataKey="Pending Tasks"
                                        stackId="a"
                                        fill="url(#gradPendingTasks)"
                                        stroke="#6366f1"
                                        strokeWidth={1.5}
                                        radius={[0, 0, 0, 0]}
                                    />
                                    <Bar
                                        dataKey="Completed Tasks"
                                        stackId="a"
                                        fill="url(#gradCompletedTasks)"
                                        stroke="#a7a9fc"
                                        strokeWidth={1.5}
                                        radius={[6, 6, 0, 0]}
                                    />
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
                </div>
            );
            default: return null;
        }
    }

    return (
        <ContentWrapper>
            <div className="p-6 lg:p-8">
                <div className="space-y-6">
                    <h2 className="text-2xl lg:text-3xl font-bold text-gray-900 dark:text-gray-100">Indicadores de Desempenho</h2>
                    <div className="w-full">
                        {/* Mobile: Active tab + Dropdown */}
                        <div className="md:hidden relative" ref={dropdownRef}>
                            <div className="flex gap-2">
                                <button
                                    disabled
                                    className="flex-1 text-center px-4 py-3 rounded-md text-sm font-bold bg-brand-blue text-white shadow-sm cursor-default"
                                >
                                    {activeTab}
                                </button>
                                <button
                                    onClick={() => setDropdownOpen(!dropdownOpen)}
                                    className={cn(
                                        'px-3 py-3 rounded-md text-sm font-bold transition-all flex items-center justify-center',
                                        dropdownOpen
                                            ? 'bg-brand-blue text-white shadow-sm'
                                            : 'bg-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 border border-gray-200 dark:border-gray-700'
                                    )}
                                    aria-label="Mostrar mais opções"
                                >
                                    <Icons.ChevronDown className={cn(
                                        'w-4 h-4 transition-transform',
                                        dropdownOpen && 'rotate-180'
                                    )} />
                                </button>
                            </div>
                            {dropdownOpen && (
                                <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 overflow-hidden animate-fade-in">
                                    {tabs.filter(tab => tab !== activeTab).map((tab) => (
                                        <button
                                            key={tab}
                                            onClick={() => handleTabChange(tab)}
                                            className="w-full text-left px-4 py-3 text-sm font-bold text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 active:bg-gray-200 dark:active:bg-gray-600 transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0"
                                        >
                                    {tab}
                                </button>
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Desktop: Full tab navigation */}
                        <nav
                            className="hidden md:flex items-center gap-11 px-4 py-1 rounded-lg border border-gray-200 dark:border-gray-700 bg-[#EEEAF5] dark:bg-gray-900 w-fit"
                            aria-label="Tabs"
                        >
                            {tabs.map((tab) => (
                                activeTab === tab ? (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className="px-4 py-2 rounded-lg border border-[#EEEAF5] dark:border-gray-800 bg-white shadow-md dark:bg-gray-800 text-sm font-bold text-gray-900 dark:text-gray-100 transition-all whitespace-nowrap"
                                    >
                                        {tab}
                                    </button>
                                ) : (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className="text-sm font-bold text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300 transition-colors whitespace-nowrap"
                                    >
                                        {tab}
                                    </button>
                                )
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
