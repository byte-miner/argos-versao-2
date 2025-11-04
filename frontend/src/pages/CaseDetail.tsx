import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Case } from '../types';
import { Icons } from '../components/icons/Icons';
import Button from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, formatDate } from '../lib/utils';
import { cn } from '../lib/utils';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';

const CaseDetailSkeleton: React.FC = () => (
    <div className="space-y-4">
        <div className="flex justify-between items-start">
            <div>
                <Skeleton className="h-4 w-48 mb-2" />
                <Skeleton className="h-8 w-80 mb-2" />
                <Skeleton className="h-4 w-96" />
            </div>
            <div className="flex items-center space-x-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                    <Skeleton key={idx} className="h-9 w-9" />
                ))}
            </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-4">
                <div className="flex space-x-6 border-b">
                    <Skeleton className="h-10 w-24" />
                    <Skeleton className="h-10 w-24" />
                </div>
                <Card>
                    <CardContent className="p-4">
                        <Skeleton className="h-48 w-full" />
                    </CardContent>
                </Card>
            </div>
            <div className="space-y-6">
                {Array.from({ length: 6 }).map((_, i) => (
                    <Card key={i}>
                        <CardContent className="p-4">
                            <Skeleton className="h-16 w-full" />
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    </div>
);

const historicEvents = [
    { date: '2025-10-14', description: 'Arquivado Definitivamente' },
    { date: '2025-10-14', description: 'Transitado em Julgado em 14/10/2025', link: 'https://docs.aurum.com.br/JFMS' },
    { date: '2025-10-14', description: 'Decorrido prazo de ALCIDES EUGENIO DA SILVA em 13/10/2025 23:59' },
    { date: '2025-09-23', description: 'Publicado Sentença em 23/09/2025', link: 'https://docs.aurum.com.br/JFMS' },
];

const CaseDetail: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [caseData, setCaseData] = useState<Case | null>(null);
    const [activeTab, setActiveTab] = useState('Resumo');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!id) {
            setError('Processo não encontrado.');
            setLoading(false);
            return;
        }

        let active = true;
        const fetchCase = async () => {
            setLoading(true);
            try {
                const response = await api.get<Case>(`/cases/${id}`);
                if (!active) {
                    return;
                }
                setCaseData(response.data);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch case detail', err);
                setError('Não foi possível carregar os dados do processo.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchCase();
        return () => {
            active = false;
        };
    }, [id]);

    if (loading) {
        return <CaseDetailSkeleton />;
    }

    if (error || !caseData) {
        return (
            <ContentWrapper>
                <div className="p-6 text-center">
                    <p className="text-sm text-red-500">{error ?? 'Processo não encontrado.'}</p>
                    <Button variant="primary" className="mt-4" onClick={() => navigate('/app/processos')}>
                        Voltar para processos
                    </Button>
                </div>
            </ContentWrapper>
        );
    }

    const renderTabContent = () => {
        switch (activeTab) {
            case 'Resumo':
                return (
                    <div className="space-y-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Dados do Processo</CardTitle>
                            </CardHeader>
                            <CardContent className="grid grid-cols-2 gap-4 text-sm">
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Ação:</span> {caseData.action}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Número:</span> {caseData.caseNumber}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Juízo:</span> {caseData.court}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Valor da causa:</span> {formatCurrency(caseData.value)}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Distribuído em:</span> {formatDate(caseData.distributedDate)}</div>
                                <div className="dark:text-gray-300"><span className="font-semibold text-gray-600 dark:text-gray-400">Criado em:</span> {formatDate(caseData.createdDate)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader>
                                <CardTitle>Últimos históricos</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <ul className="space-y-4">
                                    {historicEvents.map((event, index) => (
                                        <li key={index} className="flex items-start text-sm">
                                            <span className="font-semibold w-24 text-gray-600 dark:text-gray-400">{event.date}</span>
                                            <div className="flex-1 dark:text-gray-300">
                                                {event.description}
                                                {event.link && (
                                                    <a href={event.link} target="_blank" rel="noreferrer" className="text-brand-blue hover:underline ml-2">
                                                        Ver documento
                                                    </a>
                                                )}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    </div>
                );
            case 'Atividades':
                return (
                    <Card>
                        <CardContent>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma atividade registrada para este processo.</p>
                        </CardContent>
                    </Card>
                );
            case 'Histórico':
                return (
                    <Card>
                        <CardContent>
                            <p className="text-sm text-gray-500 dark:text-gray-400">Histórico em breve.</p>
                        </CardContent>
                    </Card>
                );
            default:
                return null;
        }
    };

    return (
        <ContentWrapper>
            <div className="p-6 space-y-6">
                <div className="flex justify-between items-start">
                    <div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{caseData.caseNumber}</p>
                        <h1 className="text-3xl font-semibold text-gray-800 dark:text-gray-100">{caseData.title}</h1>
                        <p className="text-sm text-gray-600 dark:text-gray-300">Cliente: <span className="font-medium">{caseData.client}</span></p>
                    </div>
                    <div className="flex items-center space-x-2">
                        <Button variant="ghost" className="p-2"><Icons.FilePlus className="w-5 h-5" /></Button>
                        <Button variant="ghost" className="p-2"><Icons.Printer className="w-5 h-5" /></Button>
                        <Button variant="ghost" className="p-2"><Icons.Cloud className="w-5 h-5" /></Button>
                        <Button variant="primary" className="px-4 py-2">NOVA TAREFA</Button>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-4">
                        <div className="border-b border-gray-200 dark:border-gray-700">
                            <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                                {['Resumo', 'Atividades', 'Histórico'].map(tab => (
                                    <button
                                        key={tab}
                                        onClick={() => setActiveTab(tab)}
                                        className={cn(
                                            'whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm',
                                            activeTab === tab
                                                ? 'border-brand-blue text-brand-blue'
                                                : 'border-transparent text-gray-500 hover:text-gray-700 dark:hover:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                                        )}
                                    >
                                        {tab}
                                    </button>
                                ))}
                            </nav>
                        </div>
                        {renderTabContent()}
                    </div>

                    <div className="space-y-6">
                        {['Próximas atividades', 'Documentos', 'Atendimentos', 'Honorários', 'Despesas', 'Timesheet'].map(title => (
                            <Card key={title}>
                                <CardHeader className="py-3 px-4 flex items-center justify-between">
                                    <CardTitle className="text-base font-medium">{title}</CardTitle>
                                    <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer transition-transform hover:scale-110 hover:text-brand-blue" />
                                </CardHeader>
                                <CardContent className="py-3 px-4 text-sm text-gray-500 dark:text-gray-400">
                                    {title === 'Honorários' || title === 'Despesas' ? (
                                        <div className="flex justify-between">
                                            <span>Total lançado</span>
                                            <span>{formatCurrency(0)}</span>
                                        </div>
                                    ) : (
                                        `Nenhum ${title.toLowerCase()} encontrado.`
                                    )}
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </div>
        </ContentWrapper>
    );
};

export default CaseDetail;
