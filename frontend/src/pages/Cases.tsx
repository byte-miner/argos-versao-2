
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Case } from '../types';
import { formatDate } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import EmptyState from '../components/EmptyState';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';

const CasesTableRowSkeleton = () => (
    <tr className="bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700">
        <td className="px-4 py-4"><Skeleton className="h-4 w-4" /></td>
        <td className="px-4 py-4">
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-4 w-1/2" />
        </td>
        <td className="px-4 py-4"><Skeleton className="h-4 w-2/3" /></td>
        <td className="px-4 py-4">
            <Skeleton className="h-5 w-full mb-2" />
            <Skeleton className="h-4 w-2/3" />
        </td>
        <td className="px-4 py-4"><Skeleton className="h-4 w-20" /></td>
    </tr>
);

const Cases: React.FC = () => {
    const [cases, setCases] = useState<Case[]>([]);
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCases = async () => {
            try {
                const response = await api.get('/cases');
                setCases(response.data);
            } catch (error) {
                console.error("Failed to fetch cases", error);
            } finally {
                setLoading(false);
            }
        };
        fetchCases();
    }, []);

    const renderContent = () => {
        if (loading) {
            return (
                 <tbody>
                    {Array.from({ length: 10 }).map((_, i) => <CasesTableRowSkeleton key={i} />)}
                </tbody>
            );
        }

        if (cases.length === 0) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={5} className="px-4 py-12">
                             <EmptyState
                                icon={<Icons.FolderSearch className="w-16 h-16 text-gray-300 dark:text-gray-600" />}
                                title="Nenhum processo encontrado"
                                description="Que tal adicionar seu primeiro caso para começar a gerenciá-lo?"
                                action={<Button onClick={() => navigate('/app/processos/novo')}>Adicionar novo caso</Button>}
                             />
                        </td>
                    </tr>
                </tbody>
            );
        }

        return (
            <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                {cases.map((c: Case) => (
                    <tr 
                        key={c.id} 
                        className="bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800/50 cursor-pointer transition-colors" 
                        onClick={() => navigate(`/app/processos/${c.id}`)}
                    >
                        <td className="px-5 py-4">
                            <input type="checkbox" className="w-4 h-4 text-brand-blue rounded focus:ring-brand-blue" />
                        </td>
                        <td className="px-4 py-4 font-bold text-gray-700 dark:text-gray-300">{c.client}</td>
                        <td className="px-4 py-4">
                            <span className="text-gray-600 dark:text-gray-300 block">{c.title}</span>
                        </td>
                        <td className="px-4 py-4 text-gray-600 dark:text-gray-300">{c.caseNumber}</td>
                        <td className="px-4 py-4 text-gray-600 dark:text-gray-300">{c.court}</td>
                        <td className="px-4 py-4">
                            <span className="text-gray-500 dark:text-gray-100 block">{c.action}</span>
                        </td>
                        <td className="px-4 py-4 text-gray-600 dark:text-gray-300">{formatDate(c.lastUpdate)}</td>
                    </tr>
                ))}
            </tbody>
        );
    };

    return (
        <ContentWrapper>
            <div className="p-6 lg:p-8">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6">
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100">Processos e casos</h1>
                    <div className="flex flex-wrap items-center gap-3">
                        <Button 
                            variant="primary" 
                            className="px-5 py-2.5 font-bold text-sm bg-brand-blue text-white hover:bg-brand-blue/90" 
                            onClick={() => navigate('/app/processos/novo')}
                        >
                            <Icons.Plus className="w-4 h-4 mr-2" />
                            New
                        </Button>
                    </div>
                </div>

                <div className="flex items-center justify-between mb-6">
                    <p className="text-sm font-medium text-gray-700 dark:text-gray-300">{cases.length} processo(s) e caso(s) encontrado(s)</p>
                    <div className="relative w-full sm:w-auto sm:min-w-[300px]">
                        <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                        <input 
                            type="text" 
                            placeholder="Type something to search..." 
                            className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg pl-10 pr-4 py-2.5 text-sm text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-brand-blue focus:border-transparent" 
                        />
                    </div>
                </div>

                <div className="overflow-x-auto bg-white dark:bg-gray-900">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs rounded-lg font-bold uppercase text-gray-600 dark:text-gray-400 bg-gray-200/50 dark:bg-gray-800 border-gray-200 dark:border-gray-700">
                            <tr>
                                <th scope="col" className="px-5 py-3 w-12">
                                    <input type="checkbox" className="w-4 h-4 text-brand-blue rounded focus:ring-brand-blue" />
                                </th>
                                <th scope="col" className="px-4 py-3 font-semibold text-gray-400 dark:text-gray-300">Customer</th>
                                <th scope="col" className="px-4 py-3 font-semibold text-gray-400 dark:text-gray-300">Number</th>
                                <th scope="col" className="px-4 py-3 font-semibold text-gray-400 dark:text-gray-300">Process</th>
                                <th scope="col" className="px-4 py-3 font-semibold text-gray-400 dark:text-gray-300">Court</th>
                                <th scope="col" className="px-4 py-3 font-semibold text-gray-400 dark:text-gray-300">Action / Jurisdiction</th>
                                <th scope="col" className="px-4 py-3 font-semibold text-gray-400 dark:text-gray-300">Last Move</th>
                            </tr>
                        </thead>
                        {renderContent()}
                    </table>
                </div>
                {!loading && cases.length > 10 && (
                    <div className="flex justify-center items-center mt-8">
                        <Button 
                            variant="secondary" 
                            className="px-6 py-2.5 font-bold text-sm border border-gray-300 dark:border-gray-600 bg-white text-gray-700 hover:bg-gray-50 dark:bg-gray-800 dark:text-gray-200"
                        >
                            CARREGAR MAIS
                        </Button>
                    </div>
                )}
            </div>
        </ContentWrapper>
    );
};

export default Cases;
