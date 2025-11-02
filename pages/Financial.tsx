
import React, { useState } from 'react';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { useMockData } from '../hooks/useMockData';
import { FinancialTransaction } from '../types';
import { formatCurrency, formatDate } from '../lib/utils';
import { cn } from '../lib/utils';
import { Card, CardContent } from '../components/ui/Card';

const Financial: React.FC = () => {
    const [activeMainTab, setActiveMainTab] = useState('Lançamentos');
    const [activeSubTab, setActiveSubTab] = useState('Todos');
    const { financials } = useMockData();

    const renderLançamentos = () => (
        <Card>
            <CardContent>
                <div className="flex justify-between items-center py-4 border-b">
                    <div className="flex items-center space-x-2">
                        <div className="relative flex-grow w-80">
                            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input type="text" placeholder="Encontre um lançamento" className="w-full bg-light-gray border border-gray-200 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none" />
                        </div>
                        <Button variant='secondary' className='font-normal border bg-white'>1 CONTA(S)</Button>
                    </div>
                     <div className="flex items-center space-x-2">
                         <Button variant='secondary' className='font-normal border bg-white'>HOJE</Button>
                         <Button variant='ghost' className='p-2 border rounded-md'><Icons.ChevronsLeft className="w-5 h-5"/></Button>
                         <Button variant='ghost' className='p-2 border rounded-md'><Icons.ChevronsRight className="w-5 h-5"/></Button>
                         <Button variant='ghost' className='p-2 border rounded-md'><Icons.Printer className="w-5 h-5"/></Button>
                     </div>
                </div>

                <div className="flex items-center justify-between py-4">
                    <div className="flex space-x-1 bg-gray-200 p-1 rounded-md">
                        {['Todos', 'A pagar / A receber', 'Pagos e recebidos'].map(tab => (
                            <button key={tab} onClick={() => setActiveSubTab(tab)}
                                className={cn('px-3 py-1 text-sm rounded-md', activeSubTab === tab ? 'bg-white shadow' : 'text-gray-600')}>
                                {tab}
                            </button>
                        ))}
                    </div>
                    <Button variant='secondary' className='font-normal border bg-white'>EXPANDIR TODOS</Button>
                </div>
                
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 uppercase bg-light-gray">
                            <tr>
                                <th scope="col" className="p-2">DATA</th>
                                <th scope="col" className="p-2">TIPO</th>
                                <th scope="col" className="p-2">RECEBIDO DE/PAGO PARA</th>
                                <th scope="col" className="p-2">DESCRIÇÃO</th>
                                <th scope="col" className="p-2">CATEGORIA</th>
                                <th scope="col" className="p-2">BOLETO</th>
                                <th scope="col" className="p-2 text-right">VALOR</th>
                            </tr>
                        </thead>
                        <tbody>
                            {financials.map((item: FinancialTransaction) => (
                                <tr key={item.id} className="bg-white border-b hover:bg-gray-50">
                                    <td className="p-2">{formatDate(item.date)}</td>
                                    <td className="p-2">{item.type === 'Receita' ? <span className='text-green-500'>↑</span> : <span className='text-red-500'>↓</span>}</td>
                                    <td className="p-2">-</td>
                                    <td className="p-2 font-medium text-gray-800">{item.description}</td>
                                    <td className="p-2">
                                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full">{item.category}</span>
                                    </td>
                                    <td className="p-2 text-center">-</td>
                                    <td className={cn('p-2 font-medium text-right', item.value > 0 ? 'text-green-600' : 'text-red-600')}>
                                        {formatCurrency(item.value)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    );

    const renderContent = () => {
        switch (activeMainTab) {
            case 'Lançamentos':
                return renderLançamentos();
            case 'Faturas':
                return <Card><CardContent><p>Listagem de faturas emitidas para clientes.</p></CardContent></Card>;
            case 'Fluxo de caixa':
                 return <Card><CardContent><p>Visão agregada das finanças.</p></CardContent></Card>;
            case 'Configurações':
                 return <Card><CardContent><p>Seção para configurar categorias financeiras.</p></CardContent></Card>;
            default:
                return null;
        }
    };
    

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-light text-gray-800">Financeiro</h2>
                <Button variant="primary" className="px-4 py-2">ADICIONAR LANÇAMENTO</Button>
            </div>

            <Card className="p-4 bg-blue-50 border-blue-200">
                <div className="flex items-center justify-between">
                    <p className="text-sm text-blue-800">Oba, você já usou o módulo financeiro! Continue assim, desfrute dos benefícios e aproveite os dias gratuitos que ainda restam. Ou, se desejar, contrate um plano para ter acesso definitivo.</p>
                    <Button variant="secondary" className="bg-white border-blue-300 text-blue-800 font-semibold px-4">CONHECER PLANOS</Button>
                </div>
            </Card>

             <div className="border-b border-gray-200">
                <nav className="-mb-px flex space-x-6" aria-label="Tabs">
                    {['Lançamentos', 'Faturas', 'Fluxo de caixa', 'Configurações'].map((tab) => (
                        <button key={tab} onClick={() => setActiveMainTab(tab)}
                            className={cn(
                                'whitespace-nowrap py-3 px-1 border-b-2 font-medium text-sm',
                                activeMainTab === tab ? 'border-brand-blue text-brand-blue' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                            )}>
                            {tab}
                        </button>
                    ))}
                </nav>
            </div>

            {renderContent()}

        </div>
    );
};

export default Financial;
