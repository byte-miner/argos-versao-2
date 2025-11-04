import React, { useState, useMemo, useEffect } from 'react';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Atendimento } from '../types';
import { formatDate, formatCurrency } from '../lib/utils';
import { cn } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';

type Status = 'Todos' | 'Em andamento' | 'Concluído' | 'Cancelado';

const getStatusClasses = (status: Atendimento['status']) => {
    switch (status) {
        case 'Em andamento':
            return 'bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200';
        case 'Concluído':
            return 'bg-green-100 text-green-800 dark:bg-green-900/50 dark:text-green-200';
        case 'Cancelado':
            return 'bg-red-100 text-red-800 dark:bg-red-900/50 dark:text-red-200';
        default:
            return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
};

const AttendimentosTableRowSkeleton: React.FC = () => (
    <tr className="bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <td className="p-2"><Skeleton className="h-5 w-5 mx-auto rounded-full" /></td>
        <td className="p-2"><Skeleton className="h-4 w-3/4" /></td>
        <td className="p-2"><Skeleton className="h-4 w-2/3" /></td>
        <td className="p-2"><Skeleton className="h-4 w-1/2" /></td>
        <td className="p-2"><Skeleton className="h-4 w-20" /></td>
        <td className="p-2"><Skeleton className="h-6 w-24 rounded-full" /></td>
        <td className="p-2 text-right"><Skeleton className="h-4 w-16 ml-auto" /></td>
    </tr>
);

const Attendimentos: React.FC = () => {
    const [records, setRecords] = useState<Atendimento[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState<Status>('Todos');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const fetchAttendimentos = async () => {
            setLoading(true);
            try {
                const response = await api.get<Atendimento[]>('/attendimentos');
                if (!active) {
                    return;
                }
                setRecords(response.data);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch attendimentos', err);
                setError('Não foi possível carregar os atendimentos.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchAttendimentos();
        return () => {
            active = false;
        };
    }, []);

    const filteredAttendimentos = useMemo(() => {
        return records
            .filter(atendimento => {
                if (activeFilter === 'Todos') return true;
                return atendimento.status === activeFilter;
            })
            .filter(atendimento =>
                atendimento.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                atendimento.client.toLowerCase().includes(searchTerm.toLowerCase())
            );
    }, [records, searchTerm, activeFilter]);

    const renderContent = () => {
        if (error && !loading) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={7} className="py-10 text-center text-sm text-red-500">
                            {error}
                        </td>
                    </tr>
                </tbody>
            );
        }

        if (loading) {
            return (
                <tbody>
                    {Array.from({ length: 7 }).map((_, i) => (
                        <AttendimentosTableRowSkeleton key={i} />
                    ))}
                </tbody>
            );
        }

        if (filteredAttendimentos.length === 0) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={7}>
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
                {filteredAttendimentos.map((item: Atendimento) => (
                    <tr
                        key={item.id}
                        className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                    >
                        <td className="p-2 text-center text-gray-500 dark:text-gray-400">
                            <Icons.Atendimentos className="w-5 h-5 inline-block" />
                        </td>
                        <td className="p-2 font-medium text-brand-blue hover:underline">{item.title}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{item.client}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300 capitalize">{item.responsible}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{formatDate(item.startDate)}</td>
                        <td className="p-2">
                            <span className={cn('text-xs font-medium px-2.5 py-1 rounded-full', getStatusClasses(item.status))}>
                                {item.status}
                            </span>
                        </td>
                        <td className="p-2 text-gray-800 dark:text-gray-200 font-medium text-right">
                            {formatCurrency(item.value)}
                        </td>
                    </tr>
                ))}
            </tbody>
        );
    };

    return (
        <ContentWrapper>
            <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Atendimentos</h2>
                    <div className="flex items-center space-x-2">
                        <Button variant="primary" className="px-4 py-2">
                            <Icons.Plus className="w-4 h-4 mr-2" />
                            ADICIONAR
                        </Button>
                    </div>
                </div>

                <div className="flex items-center space-x-2 py-4 border-y dark:border-gray-700 mb-4">
                    <div className="relative flex-grow">
                        <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input
                            type="text"
                            placeholder="Pesquisar por título ou cliente"
                            className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <div className="flex space-x-1 bg-gray-200 dark:bg-gray-900 p-1 rounded-md">
                        {(['Todos', 'Em andamento', 'Concluído'] as Status[]).map(status => (
                            <button
                                key={status}
                                onClick={() => setActiveFilter(status)}
                                className={cn(
                                    'px-3 py-1 text-sm rounded-md',
                                    activeFilter === status ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-600 dark:text-gray-300'
                                )}
                            >
                                {status === 'Todos' ? status.toUpperCase() : status}
                            </button>
                        ))}
                    </div>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {loading ? '...' : `${filteredAttendimentos.length} de ${records.length}`} atendimento(s) encontrado(s)
                </p>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-light-gray dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="p-2 w-10"></th>
                                <th scope="col" className="p-2">TÍTULO</th>
                                <th scope="col" className="p-2">CLIENTE</th>
                                <th scope="col" className="p-2">RESPONSÁVEL</th>
                                <th scope="col" className="p-2">INÍCIO</th>
                                <th scope="col" className="p-2">STATUS</th>
                                <th scope="col" className="p-2 text-right">VALOR</th>
                            </tr>
                        </thead>
                        {renderContent()}
                    </table>
                </div>

                {!loading && filteredAttendimentos.length > 0 && (
                    <div className="flex justify-center items-center mt-6">
                        <Button variant="secondary" className="text-brand-blue font-semibold dark:bg-gray-700 dark:text-brand-blue dark:hover:bg-gray-600">
                            Carregar mais 10 atendimentos
                        </Button>
                    </div>
                )}
            </div>
        </ContentWrapper>
    );
};

export default Attendimentos;
