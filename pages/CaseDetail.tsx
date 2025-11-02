
import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMockData } from '../hooks/useMockData';
import { Icons } from '../components/icons/Icons';
import Button from '../components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { formatCurrency, formatDate } from '../lib/utils';
import { cn } from '../lib/utils';

const CaseDetail: React.FC = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { cases } = useMockData();
    const caseData = cases.find(c => c.id === id);
    const [activeTab, setActiveTab] = useState('Resumo');

    if (!caseData) {
        return <div className="text-center p-8">Processo não encontrado.</div>;
    }

    const historicEvents = [
        { date: '2025-10-14', description: 'Arquivado Definitivamente' },
        { date: '2025-10-14', description: 'Transitado em Julgado em 14/10/2025', link: 'https://docs.aurum.com.br/JFMS' },
        { date: '2025-10-14', description: 'Decorrido prazo de ALCIDES EUGENIO DA SILVA em 13/10/2025 23:59' },
        { date: '2025-09-23', description: 'Publicado Sentença em 23/09/2025', link: 'https://docs.aurum.com.br/JFMS' },
    ];
    
    const renderTabContent = () => {
        switch (activeTab) {
            case 'Resumo':
                return (
                    <div className="space-y-6">
                        <Card>
                            <CardHeader><CardTitle>Dados do Processo</CardTitle></CardHeader>
                            <CardContent className="grid grid-cols-2 gap-4 text-sm">
                                <div><span className="font-semibold text-gray-600">Ação:</span> {caseData.action}</div>
                                <div><span className="font-semibold text-gray-600">Número:</span> {caseData.caseNumber}</div>
                                <div><span className="font-semibold text-gray-600">Juízo:</span> {caseData.court}</div>
                                <div><span className="font-semibold text-gray-600">Valor da causa:</span> {formatCurrency(caseData.value)}</div>
                                <div><span className="font-semibold text-gray-600">Distribuído em:</span> {formatDate(caseData.distributedDate)}</div>
                                <div><span className="font-semibold text-gray-600">Criado em:</span> {formatDate(caseData.createdDate)}</div>
                            </CardContent>
                        </Card>
                        <Card>
                            <CardHeader><CardTitle>Últimos históricos</CardTitle></CardHeader>
                            <CardContent>
                                <ul className="space-y-4">
                                    {historicEvents.map((event, index) => (
                                        <li key={index} className="flex items-start text-sm">
                                            <span className="font-semibold w-24 text-gray-600">{event.date}</span>
                                            <div className="flex-1">
                                                <p>{event.description}</p>
                                                {event.link && <a href={event.link} target="_blank" rel="noopener noreferrer" className="text-brand-blue hover:underline text-xs">{event.link}</a>}
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            </CardContent>
                        </Card>
                    </div>
                );
            case 'Atividades':
                return <Card><CardContent>Linha do tempo de atividades e tarefas relacionadas ao caso.</CardContent></Card>;
            case 'Histórico':
                return <Card><CardContent>Histórico de movimentações processuais.</CardContent></Card>;
            default:
                return null;
        }
    }

    return (
        <div className="space-y-4">
            {/* Header */}
            <div className="flex justify-between items-start">
                <div>
                    <p className="text-sm text-gray-500">Processo {caseData.caseNumber}</p>
                    <h2 className="text-2xl font-light text-gray-800">{caseData.title}</h2>
                    <p className="text-sm text-gray-600">Cliente: <span className="font-semibold">{caseData.client}</span> • Responsável: <span className="font-semibold">{caseData.responsible}</span></p>
                </div>
                <div className="flex items-center space-x-2">
                    <Button variant="ghost" className="p-2"><Icons.ArrowLeft onClick={() => navigate(-1)} className="w-5 h-5"/></Button>
                    <Button variant="ghost" className="p-2"><Icons.Star className="w-5 h-5"/></Button>
                    <Button variant="ghost" className="p-2"><Icons.MoreVertical className="w-5 h-5"/></Button>
                    <Button variant="primary" className="px-4 py-2"><Icons.Plus className="w-4 h-4"/></Button>
                </div>
            </div>

            {/* Main content grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left side (Tabs and Content) */}
                <div className="lg:col-span-2 space-y-4">
                    <div className="border-b border-gray-200">
                        <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                            {['Resumo', 'Atividades', 'Histórico'].map((tab) => (
                                <button key={tab} onClick={() => setActiveTab(tab)}
                                    className={cn(
                                        'whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm',
                                        activeTab === tab ? 'border-brand-blue text-brand-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    )}>
                                    {tab}
                                </button>
                            ))}
                        </nav>
                    </div>
                    {renderTabContent()}
                </div>

                {/* Right side (Info Cards) */}
                <div className="space-y-6">
                    {['Próximas atividades', 'Documentos', 'Atendimentos', 'Honorários', 'Despesas', 'Timesheet'].map((title) => (
                        <Card key={title}>
                             <CardHeader className="py-3 px-4">
                                <CardTitle className="text-base font-medium">{title}</CardTitle>
                                <Icons.Plus className="w-5 h-5 text-gray-400 cursor-pointer"/>
                            </CardHeader>
                            <CardContent className="py-3 px-4 text-sm text-gray-500">
                                {title === 'Honorários' || title === 'Despesas' ? (
                                    <div className="flex justify-between"><span>Total lançado</span><span>{formatCurrency(0)}</span></div>
                                ) : (
                                    `Nenhum ${title.toLowerCase()} encontrado.`
                                )}
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </div>
        </div>
    );
};

export default CaseDetail;
