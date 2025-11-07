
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
    <tr className="bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <td className="p-2"><Skeleton className="h-4 w-4" /></td>
        <td className="p-2 text-center text-gray-500"><Skeleton className="h-5 w-5 mx-auto rounded-full" /></td>
        <td className="p-2 font-medium">
            <Skeleton className="h-4 w-3/4 mb-1" />
            <Skeleton className="h-3 w-1/2" />
        </td>
        <td className="p-2 text-gray-600"><Skeleton className="h-4 w-2/3" /></td>
        <td className="p-2 text-gray-600">
            <Skeleton className="h-4 w-full mb-1" />
            <Skeleton className="h-3 w-2/3" />
        </td>
        <td className="p-2 text-gray-600"><Skeleton className="h-4 w-20" /></td>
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
                        <td colSpan={6}>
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
            <tbody>
                {cases.map((c: Case) => (
                    <tr key={c.id} className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer" onClick={() => navigate(`/app/processos/${c.id}`)}>
                        <td className="p-2"><input type="checkbox" /></td>
                        <td className="p-2 text-center text-gray-500 dark:text-gray-400"><Icons.Processos className="w-5 h-5 inline-block"/></td>
                        <td className="p-2 font-medium">
                            <span className="text-brand-blue hover:underline">{c.title}</span>
                            <br />
                            <span className="text-gray-500 dark:text-gray-400 text-xs">{c.caseNumber}</span>
                        </td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{c.client}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">
                            {c.action}
                            <br />
                            <span className="text-gray-500 dark:text-gray-400 text-xs">{c.court}</span>
                        </td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{formatDate(c.lastUpdate)}</td>
                    </tr>
                ))}
            </tbody>
        );
    };

    return (
        <ContentWrapper>
            <div className="p-4 sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
                    <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Processos e casos</h2>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" className="px-4 py-2" onClick={() => navigate('/app/processos/novo')}>
                            <Icons.Plus className="w-4 h-4 mr-2" />
                            NOVO
                        </Button>
                    </div>
                </div>

                <div className="flex flex-col gap-3 border-y py-4 dark:border-gray-700 mb-4 md:flex-row md:items-center md:justify-between">
                    <div className="relative w-full md:max-w-md">
                        <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input type="text" placeholder="Digite algo para pesquisar" className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none" />
                    </div>
                    <Button variant="secondary" className="px-4 py-2 font-normal md:whitespace-nowrap md:self-stretch">ATIVOS</Button>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{cases.length} processo(s) e caso(s) encontrado(s)</p>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-light-gray dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="p-2 w-10"><input type="checkbox" /></th>
                                <th scope="col" className="p-2 w-10"></th>
                                <th scope="col" className="p-2">PROCESSO</th>
                                <th scope="col" className="p-2">CLIENTE / PASTA</th>
                                <th scope="col" className="p-2">AÇÃO / FORO</th>
                                <th scope="col" className="p-2">ÚLT. MOV.</th>
                            </tr>
                        </thead>
                        {renderContent()}
                    </table>
                </div>
                {!loading && cases.length > 10 && (
                    <div className="flex justify-center items-center mt-6">
                        <Button variant="secondary" className="text-brand-blue font-semibold">
                            CARREGAR MAIS
                        </Button>
                    </div>
                )}
            </div>
        </ContentWrapper>
    );
};

export default Cases;
