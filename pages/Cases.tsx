
import React from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { useMockData } from '../hooks/useMockData';
import { Case } from '../types';
import { formatDate } from '../lib/utils';

const Cases: React.FC = () => {
    const { cases } = useMockData();
    const navigate = useNavigate();

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-light text-gray-800">Processos e casos</h2>
                <div className="flex items-center space-x-2">
                    <Button variant="primary" className="px-4 py-2" onClick={() => navigate('/app/processos/novo')}>
                        <Icons.Plus className="w-4 h-4 mr-2" />
                        NOVO
                    </Button>
                </div>
            </div>

            <div className="flex items-center space-x-2 py-4 border-y mb-4">
                <div className="relative flex-grow">
                    <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <input type="text" placeholder="Digite algo para pesquisar" className="w-full bg-light-gray border border-gray-200 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none" />
                </div>
                <Button variant="secondary" className="px-4 py-2 font-normal">ATIVOS</Button>
            </div>

            <p className="text-sm text-gray-500 mb-4">30 de 1073 processos e casos</p>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-light-gray">
                        <tr>
                            <th scope="col" className="p-2 w-10"><input type="checkbox" /></th>
                            <th scope="col" className="p-2 w-10"></th>
                            <th scope="col" className="p-2">PROCESSO</th>
                            <th scope="col" className="p-2">CLIENTE / PASTA</th>
                            <th scope="col" className="p-2">AÇÃO / FORO</th>
                            <th scope="col" className="p-2">ÚLT. MOV.</th>
                        </tr>
                    </thead>
                    <tbody>
                        {cases.slice(0, 30).map((c: Case) => (
                            <tr key={c.id} className="bg-white border-b hover:bg-gray-50 cursor-pointer" onClick={() => navigate(`/app/processos/${c.id}`)}>
                                <td className="p-2"><input type="checkbox" /></td>
                                <td className="p-2 text-center text-gray-500"><Icons.Processos className="w-5 h-5 inline-block"/></td>
                                <td className="p-2 font-medium">
                                    <span className="text-brand-blue hover:underline">{c.title}</span>
                                    <br />
                                    <span className="text-gray-500 text-xs">{c.caseNumber}</span>
                                </td>
                                <td className="p-2 text-gray-600">{c.client}</td>
                                <td className="p-2 text-gray-600">
                                    {c.action}
                                    <br />
                                    <span className="text-gray-500 text-xs">{c.court}</span>
                                </td>
                                <td className="p-2 text-gray-600">{formatDate(c.lastUpdate)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
            <div className="flex justify-center items-center mt-6">
                <Button variant="secondary" className="text-brand-blue font-semibold">
                    CARREGAR MAIS
                </Button>
            </div>
        </div>
    );
};

export default Cases;