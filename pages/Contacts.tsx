
import React, { useState } from 'react';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { useMockData } from '../hooks/useMockData';
import { Contact } from '../types';

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const Contacts: React.FC = () => {
    const { contacts } = useMockData();
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 10;

    const totalPages = Math.ceil(contacts.length / itemsPerPage);
    const paginatedContacts = contacts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

    const handleNextPage = () => {
        if (currentPage < totalPages) {
            setCurrentPage(currentPage + 1);
        }
    };

    const handlePreviousPage = () => {
        if (currentPage > 1) {
            setCurrentPage(currentPage - 1);
        }
    };

    return (
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-4">
                <h2 className="text-2xl font-light text-gray-800">Contatos</h2>
                <div className="flex items-center space-x-2">
                    <Button variant="primary" className="px-4 py-2">ADICIONAR</Button>
                    <Button variant="ghost" className="p-2"><Icons.MoreVertical className="w-5 h-5"/></Button>
                </div>
            </div>

            <div className="border-y py-4 mb-4">
                <div className="flex items-center space-x-1 mb-2">
                    <Button variant="ghost" className="text-xs px-2 py-1">TODOS</Button>
                    {alphabet.map(letter => (
                        <Button key={letter} variant="ghost" className="text-xs p-1">{letter}</Button>
                    ))}
                </div>
                <div className="flex items-center space-x-2">
                    <div className="relative flex-grow">
                        <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                        <input type="text" placeholder="Procure por nome, apelido ou nome fantasia do seu contato" className="w-full bg-light-gray border border-gray-200 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none" />
                    </div>
                     <Button variant="ghost" className="p-2 border rounded-md"><Icons.Filter className="w-5 h-5"/></Button>
                     <Button variant="ghost" className="p-2 border rounded-md"><Icons.ChevronsRight className="w-5 h-5"/></Button>
                </div>
            </div>

             <div className="mb-4 flex items-center space-x-2">
                <span className="text-xs bg-gray-200 px-2 py-1 rounded-full flex items-center">TIPO: CLIENTE <button className="ml-1 text-gray-500">x</button></span>
                <span className="text-xs bg-gray-200 px-2 py-1 rounded-full flex items-center">NOTIFICAÇÕES: TODOS <button className="ml-1 text-gray-500">x</button></span>
                <span className="text-xs bg-gray-200 px-2 py-1 rounded-full flex items-center">TIPO DE NOTIFICAÇÃO: TODAS <button className="ml-1 text-gray-500">x</button></span>
            </div>

            <p className="text-sm text-gray-500 mb-4">Mostrando {paginatedContacts.length} de {contacts.length}+ contato(s)</p>

            <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                    <thead className="text-xs text-gray-500 uppercase bg-light-gray">
                        <tr>
                            <th scope="col" className="p-2 w-10"><input type="checkbox" /></th>
                            <th scope="col" className="p-2 w-10">TIPO</th>
                            <th scope="col" className="p-2">NOME</th>
                            <th scope="col" className="p-2">TELEFONE</th>
                            <th scope="col" className="p-2">EMAIL</th>
                            <th scope="col" className="p-2">ETIQUETAS</th>
                        </tr>
                    </thead>
                    <tbody>
                        {paginatedContacts.map((contact: Contact) => (
                            <tr key={contact.id} className="bg-white border-b hover:bg-gray-50">
                                <td className="p-2"><input type="checkbox" /></td>
                                <td className="p-2 text-center text-gray-500"><Icons.Contact className="w-5 h-5 inline-block"/></td>
                                <td className="p-2 font-medium text-brand-blue cursor-pointer hover:underline">{contact.name}</td>
                                <td className="p-2 text-gray-600">{contact.phone}</td>
                                <td className="p-2 text-gray-600">{contact.email}</td>
                                <td className="p-2">
                                    {contact.tags.map(tag => (
                                        <span key={tag} className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded-full mr-1">{tag}</span>
                                    ))}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            <div className="flex justify-center items-center mt-6">
                <Button variant="secondary" onClick={() => {}} className="text-brand-blue font-semibold">
                    Carregar mais {itemsPerPage} contatos
                </Button>
            </div>
        </div>
    );
};

export default Contacts;
