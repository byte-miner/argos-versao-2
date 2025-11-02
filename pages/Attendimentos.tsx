import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { useMockData } from '../hooks/useMockData';
import { Atendimento } from '../types';
import { formatDate, formatCurrency } from '../lib/utils';
import { cn } from '../lib/utils';

type Status = 'Todos' | 'Em andamento' | 'Concluído' | 'Cancelado';

const getStatusClasses = (status: Atendimento['status']) => {
    switch (status) {
        case 'Em andamento': return 'bg-blue-100 text-blue-800';
        case 'Concluído': return 'bg-green-100 text-green-800';
        case 'Cancelado': return 'bg-red-100 text-red-800';
        default: return 'bg-gray-100 text-gray-800';
    }
};

const Attendimentos: React.FC = () => {
    const { attendimentos } = useMockData();
    const navigate = useNavigate();
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState<Status>('Todos');

    const filteredAttendimentos = useMemo(() => {
        return attendimentos
            .filter(atendimento => {
                if (activeFilter === 'Todos') return true;
                return atendimento.status === activeFilter;
            })
            .filter(atendimento => 
                atendimento.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                atendimento.client.toLowerCase().includes(searchTerm.toLowerCase())
            );
    }, [attendimentos, searchTerm, activeFilter]);


    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-light text-gray-800">Atendimentos</h2>
                <div className="flex items-center space-x-2">
                    <Button variant="primary" className="px-4 py-2">
                        <Icons.Plus className="w-4 h-4 mr-2" />
                        ADICIONAR
                    </Button>
                </div>
            </div>

            <div className="flex items-center space-x-2 py-4 border-y mb-4">
                <div className="relative flex-grow">
                    <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input 
                        type="text" 
                        placeholder="Pesquisar por título ou cliente" 
                        className="w-full bg-light-gray border border-gray-200 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                 <div className="flex space-x-1 bg-gray-200 p-1 rounded-md">
                    {(['Todos', 'Em andamento', 'Concluído'] as Status[]).map(status => (
                        <button 
                            key={status} 
                            onClick={() => setActiveFilter(status)}
                            className={cn('px-3 py-1 text-sm rounded-md', activeFilter === status ? 'bg-white shadow' : 'text-gray-600')}>
                            {status === 'Todos' ? status.toUpperCase() : status}
                        </button>
                    ))}
                </div>
            </div>

            <p className="text-sm text-gray-500 mb-4">{filteredAttendimentos.length} de {attendimentos.length} atendimento(s) encontrado(s)</p>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-light-gray">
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
                    <tbody>
                        {filteredAttendimentos.map((item: Atendimento) => (
                            <tr key={item.id} className="bg-white border-b hover:bg-gray-50 cursor-pointer">
                                <td className="p-2 text-center text-gray-500"><Icons.Atendimentos className="w-5 h-5 inline-block"/></td>
                                <td className="p-2 font-medium text-brand-blue hover:underline">{item.title}</td>
                                <td className="p-2 text-gray-600">{item.client}</td>
                                <td className="p-2 text-gray-600 capitalize">{item.responsible}</td>
                                <td className="p-2 text-gray-600">{formatDate(item.startDate)}</td>
                                <td className="p-2">
                                    <span className={cn('text-xs font-medium px-2.5 py-1 rounded-full', getStatusClasses(item.status))}>
                                        {item.status}
                                    </span>
                                </td>
                                <td className="p-2 text-gray-800 font-medium text-right">{formatCurrency(item.value)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            
            {filteredAttendimentos.length === 0 && (
                 <div className="text-center py-10 text-gray-500">
                    <p>Nenhum atendimento encontrado para os filtros aplicados.</p>
                </div>
            )}

            <div className="flex justify-center items-center mt-6">
                <Button variant="secondary" className="text-brand-blue font-semibold">
                    CARREGAR MAIS
                </Button>
            </div>
        </div>
    );
};

export default Attendimentos;