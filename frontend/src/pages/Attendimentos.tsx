import React, { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Atendimento } from '../types';
import { formatDate, formatCurrency } from '../lib/utils';
import { cn } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';
import NewAttendanceModal from '../components/modals/NewAttendanceModal';

type StatusFilter = 'Todos' | 'Em andamento' | 'Concluído' | 'Cancelado';

const STATUS_BADGE_MAP: Record<Atendimento['status'], string> = {
    'Em andamento': 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200',
    'Concluído': 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200',
    'Cancelado': 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200',
};

const AttendimentosTableRowSkeleton: React.FC = () => (
    <tr className="bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <td className="p-2"><Skeleton className="h-5 w-5 mx-auto rounded-full" /></td>
        <td className="p-2"><Skeleton className="h-4 w-3/4" /></td>
        <td className="p-2"><Skeleton className="h-4 w-2/3" /></td>
        <td className="p-2"><Skeleton className="h-4 w-1/3" /></td>
        <td className="p-2"><Skeleton className="h-4 w-20" /></td>
        <td className="p-2 text-center"><Skeleton className="h-4 w-16 mx-auto" /></td>
        <td className="p-2"><Skeleton className="h-6 w-24 rounded-full" /></td>
        <td className="p-2 text-right"><Skeleton className="h-4 w-16 ml-auto" /></td>
    </tr>
);

const Attendimentos: React.FC = () => {
    const navigate = useNavigate();
    const [records, setRecords] = useState<Atendimento[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('Todos');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [dropdownOpen, setDropdownOpen] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const fetchAttendimentos = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get<Atendimento[]>('/attendimentos');
            setRecords(response.data);
            setError(null);
        } catch (err) {
            console.error('Failed to fetch attendimentos', err);
            setError('Não foi possível carregar os atendimentos.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAttendimentos();
    }, [fetchAttendimentos]);

    // Close dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setDropdownOpen(false);
            }
        };

        if (dropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [dropdownOpen]);

    const filteredAttendimentos = useMemo(() => {
        return records
            .filter(atendimento => {
                if (statusFilter === 'Todos') {
                    return true;
                }
                return atendimento.status === statusFilter;
            })
            .filter(atendimento => {
                const term = searchTerm.toLowerCase();
                return (
                    atendimento.title.toLowerCase().includes(term) ||
                    atendimento.client.toLowerCase().includes(term) ||
                    atendimento.contact?.name.toLowerCase().includes(term)
                );
            });
    }, [records, searchTerm, statusFilter]);

    const renderContent = () => {
        if (error && !loading) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={8} className="py-10 text-center text-sm text-red-500">{error}</td>
                    </tr>
                </tbody>
            );
        }

        if (loading) {
            return (
                <tbody>
                    {Array.from({ length: 7 }).map((_, index) => (
                        <AttendimentosTableRowSkeleton key={index} />
                    ))}
                </tbody>
            );
        }

        if (filteredAttendimentos.length === 0) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={8}>
                            <div className="text-center py-10 text-gray-500 dark:text-gray-400">
                                <p>Nenhum atendimento encontrado para os filtros aplicados.</p>
                            </div>
                        </td>
                    </tr>
                </tbody>
            );
        }

        return (
            <tbody>
                {filteredAttendimentos.map((item, index) => {
                    const totalTasks = item.tasks?.length ?? 0;
                    const pendingTasks = item.tasks?.filter(task => task.status !== 'Concluída').length ?? 0;

                    return (
                        <tr
                            key={item.id}
                            className={cn(
                                "bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer",
                                index < filteredAttendimentos.length - 1 && "border-b dark:border-gray-700"
                            )}
                            onClick={() => navigate(`/app/atendimentos/${item.id}`)}
                        >
                            <td className="p-2 text-center text-gray-500 dark:text-gray-400">
                                <Icons.Atendimentos className="w-5 h-5 inline-block" />
                            </td>
                            <td className="p-2 font-semibold text-gray-700 dark:text-gray-200 hover:underline">{item.title}</td>
                            <td className="p-2 text-gray-500 dark:text-gray-200">{item.contact?.name ?? item.client}</td>
                            <td className="p-2 text-gray-500 dark:text-gray-200">{item.responsible}</td>
                            <td className="p-2 text-gray-500 dark:text-gray-200">
                                <span className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">
                                    {item.channel}
                                </span>
                            </td>
                            <td className="p-2 text-gray-500 dark:text-gray-300">{formatDate(item.startDate)}</td>
                            <td className="p-2 text-center">
                                {totalTasks > 0 ? (
                                    <span className="inline-flex flex-col text-xs text-brand-blue">
                                        <span className="font-semibold">{pendingTasks} pendentes</span>
                                        <span className="text-gray-500 dark:text-gray-400">{totalTasks} totais</span>
                                    </span>
                                ) : (
                                    <span className="text-xs text-gray-400"></span>
                                )}
                            </td>
                            <td className="p-2">
                                <span className={cn('text-xs font-medium px-2.5 py-1 rounded-sm', STATUS_BADGE_MAP[item.status])}>
                                    {item.status}
                                </span>
                            </td>
                            <td className="p-2 text-gray-800 dark:text-gray-200 font-medium text-right">
                                {formatCurrency(item.value)}
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        );
    };

    return (
        <ContentWrapper>
            <div className="space-y-4 p-4 sm:p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h2 className="heading-2">Atendimentos</h2>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Centralize os registros de contato com clientes e gere tarefas a partir dos atendimentos.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" size="lg" onClick={() => setIsModalOpen(true)}>
                            <Icons.Plus className="w-4 h-4 mr-2" /> Novo atendimento
                        </Button>
                    </div>
                </div>

                <div className="flex flex-col gap-3 border-y py-4 dark:border-gray-700 sm:flex-col md:flex-row md:items-center">
                    <div className="relative min-w-[220px] flex-1">
                        <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            value={searchTerm}
                            onChange={event => setSearchTerm(event.target.value)}
                            placeholder="Pesquisar por título, cliente ou contato"
                            className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none dark:text-gray-200"
                        />
                    </div>
                    {/* Desktop: Button Group */}
                    <div className="hidden md:flex flex-wrap gap-1 rounded-md bg-gray-200 p-1 dark:bg-gray-800">
                        {(['Todos', 'Em andamento', 'Concluído', 'Cancelado'] as StatusFilter[]).map(status => (
                            <button
                                key={status}
                                onClick={() => setStatusFilter(status)}
                                className={cn(
                                    'px-3 py-1 text-sm rounded-md transition-colors',
                                    statusFilter === status
                                        ? 'bg-white dark:bg-gray-700 shadow dark:text-gray-200'
                                        : 'text-gray-600 dark:text-gray-300 hover:bg-white/70 dark:hover:bg-gray-700/60'
                                )}
                            >
                                {status === 'Todos' ? status.toUpperCase() : status}
                            </button>
                        ))}
                    </div>

                    {/* Mobile: Dropdown */}
                    <div className="relative md:hidden" ref={dropdownRef}>
                        <button
                            type="button"
                            onClick={() => setDropdownOpen(!dropdownOpen)}
                            className="w-full flex items-center justify-between gap-2 rounded-md bg-gray-200 dark:bg-gray-900 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700"
                        >
                            <span>{statusFilter === 'Todos' ? statusFilter.toUpperCase() : statusFilter}</span>
                            <Icons.ChevronDown className={cn(
                                "w-4 h-4 transition-transform duration-200",
                                dropdownOpen && 'rotate-180'
                            )} />
                        </button>
                        {dropdownOpen && (
                            <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 overflow-hidden animate-fade-in">
                                {(['Todos', 'Em andamento', 'Concluído', 'Cancelado'] as StatusFilter[]).map(status => (
                                    <button
                                        key={status}
                                        onClick={() => {
                                            setStatusFilter(status);
                                            setDropdownOpen(false);
                                        }}
                                        className={cn(
                                            'w-full text-left px-4 py-3 text-sm font-medium transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0',
                                            statusFilter === status
                                                ? 'bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                                        )}
                                    >
                                        {status === 'Todos' ? status.toUpperCase() : status}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        {loading ? 'Carregando atendimentos…' : `${filteredAttendimentos.length} de ${records.length} atendimento(s) exibidos`}
                    </p>
                    <Button variant="ghost" size="sm" onClick={fetchAttendimentos} disabled={loading}>
                        <Icons.Refresh className="w-4 h-4 mr-2" /> Atualizar
                    </Button>
                </div>

                <div className="overflow-x-auto rounded-lg">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-400 dark:text-gray-400 bg-gray-200/50 dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="p-2 w-10"></th>
                                <th scope="col" className="p-2">Título</th>
                                <th scope="col" className="p-2">Contato</th>
                                <th scope="col" className="p-2">Responsável</th>
                                <th scope="col" className="p-2">Canal</th>
                                <th scope="col" className="p-2">Início</th>
                                <th scope="col" className="p-2 text-center">Tarefas</th>
                                <th scope="col" className="p-2">Status</th>
                                <th scope="col" className="p-2 text-right">Valor</th>
                            </tr>
                        </thead>
                        {renderContent()}
                    </table>
                </div>

                <NewAttendanceModal
                    open={isModalOpen}
                    onClose={() => setIsModalOpen(false)}
                    onCreated={() => {
                        setIsModalOpen(false);
                        fetchAttendimentos();
                    }}
                />
            </div>
        </ContentWrapper>
    );
};

export default Attendimentos;
