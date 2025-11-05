import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Contact } from '../types';
import EmptyState from '../components/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';

const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const ContactsTableRowSkeleton: React.FC = () => (
    <tr className="bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <td className="p-2"><Skeleton className="h-4 w-4" /></td>
        <td className="p-2"><Skeleton className="h-5 w-5 mx-auto rounded-full" /></td>
        <td className="p-2"><Skeleton className="h-4 w-3/4" /></td>
        <td className="p-2"><Skeleton className="h-4 w-2/3" /></td>
        <td className="p-2"><Skeleton className="h-4 w-1/2" /></td>
        <td className="p-2"><Skeleton className="h-4 w-1/2" /></td>
        <td className="p-2"><Skeleton className="h-4 w-20" /></td>
    </tr>
);

const Contacts: React.FC = () => {
    // To demonstrate empty state, change the next line to:
    // const { contacts: initialContacts } = { contacts: [] };
    const navigate = useNavigate();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const fetchContacts = async () => {
            setLoading(true);
            try {
                const response = await api.get<Contact[]>('/contacts');
                if (!active) {
                    return;
                }
                setContacts(response.data);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch contacts', err);
                setError('Não foi possível carregar os contatos.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchContacts();
        return () => {
            active = false;
        };
    }, []);

    const handleAddContact = () => {
        // In a real app, this would open a form/modal.
        // For this demo, we'll just add a new mock contact to show the list.
        const newContact: Omit<Contact, 'id'> = {
            name: `Novo Contato ${contacts.length + 1}`,
            email: 'email@exemplo.com',
            phone: '(00) 12345-6789',
            type: 'Pessoa Física',
            tags: ['Novo'],
        };

        api.post<Contact>('/contacts', newContact)
            .then(response => {
                setContacts(prev => [response.data, ...prev]);
            })
            .catch(err => {
                console.error('Failed to create contact', err);
                setError('Não foi possível criar o contato.');
            });
    }

    const renderContent = () => {
        if (error && !loading) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={6} className="py-10 text-center text-sm text-red-500">
                            {error}
                        </td>
                    </tr>
                </tbody>
            );
        }

        if (loading) {
            return (
                <tbody>
                    {Array.from({ length: 10 }).map((_, i) => <ContactsTableRowSkeleton key={i} />)}
                </tbody>
            );
        }

        if (contacts.length === 0) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={6}>
                             <EmptyState
                                icon={<Icons.Contatos className="w-16 h-16 text-gray-300 dark:text-gray-600" />}
                                title="Nenhum contato encontrado"
                                description="Comece a construir sua rede de contatos para organizar clientes, partes contrárias e mais."
                                action={<Button onClick={handleAddContact}>Adicionar primeiro contato</Button>}
                            />
                        </td>
                    </tr>
                </tbody>
            );
        }

        return (
             <tbody>
                {contacts.slice(0, 10).map((contact: Contact) => (
                    <tr
                        key={contact.id}
                        className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                        onClick={() => navigate(`/app/contatos/${contact.id}`)}
                    >
                        <td className="p-2"><input type="checkbox" /></td>
                        <td className="p-2 text-center text-gray-500 dark:text-gray-400"><Icons.Contact className="w-5 h-5 inline-block"/></td>
                        <td className="p-2 font-medium text-brand-blue hover:underline">{contact.name}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.phone}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.email}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.cpf}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.responsible}</td>
                        <td className="p-2">
                            {contact.tags.map(tag => (
                                <span key={tag} className="text-xs bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300 px-2 py-1 rounded-full mr-1">{tag}</span>
                            ))}
                        </td>
                    </tr>
                ))}
            </tbody>
        );
    }

    return (
        <ContentWrapper>
            <div className="p-6">
                <div className="flex justify-between items-center mb-4">
                    <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Contatos</h2>
                    <div className="flex items-center space-x-2">
                        <Button variant="primary" className="px-4 py-2" onClick={handleAddContact}>ADICIONAR</Button>
                        <Button variant="ghost" className="p-2"><Icons.MoreVertical className="w-5 h-5"/></Button>
                    </div>
                </div>

                <div className="border-y dark:border-gray-700 py-4 mb-4">
                    <div className="flex items-center space-x-1 mb-2">
                        <Button variant="ghost" className="text-xs px-2 py-1 dark:text-gray-200 hover:dark:bg-gray-700">TODOS</Button>
                        {alphabet.map(letter => (
                            <Button key={letter} variant="ghost" className="text-xs p-1 dark:text-gray-300 hover:dark:bg-gray-700">{letter}</Button>
                        ))}
                    </div>
                    <div className="flex items-center space-x-2">
                        <div className="relative flex-grow">
                            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input type="text" placeholder="Procure por nome, apelido ou nome fantasia do seu contato" className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none dark:text-gray-200" />
                        </div>
                        <Button variant="ghost" className="p-2 border dark:border-gray-600 rounded-md dark:text-gray-300 hover:dark:bg-gray-700"><Icons.Filter className="w-5 h-5"/></Button>
                        <Button variant="ghost" className="p-2 border dark:border-gray-600 rounded-md dark:text-gray-300 hover:dark:bg-gray-700"><Icons.ChevronsRight className="w-5 h-5"/></Button>
                    </div>
                </div>

                <div className="mb-4 flex items-center space-x-2">
                    <span className="text-xs bg-gray-200 dark:bg-gray-600 dark:text-gray-200 px-2 py-1 rounded-full flex items-center">TIPO: CLIENTE <button className="ml-1 text-gray-500 dark:text-gray-300">x</button></span>
                    <span className="text-xs bg-gray-200 dark:bg-gray-600 dark:text-gray-200 px-2 py-1 rounded-full flex items-center">NOTIFICAÇÕES: TODOS <button className="ml-1 text-gray-500 dark:text-gray-300">x</button></span>
                    <span className="text-xs bg-gray-200 dark:bg-gray-600 dark:text-gray-200 px-2 py-1 rounded-full flex items-center">TIPO DE NOTIFICAÇÃO: TODAS <button className="ml-1 text-gray-500 dark:text-gray-300">x</button></span>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Mostrando {loading ? '...' : contacts.slice(0, 10).length} de {contacts.length}+ contato(s)</p>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-light-gray dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="p-2 w-10"><input type="checkbox" /></th>
                                <th scope="col" className="p-2 w-10">TIPO</th>
                                <th scope="col" className="p-2">NOME</th>
                                <th scope="col" className="p-2">TELEFONE</th>
                                <th scope="col" className="p-2">EMAIL</th>
                                <th scope="col" className="p-2">CPF</th>
                                <th scope="col" className="p-2">RESPONSÁVEL</th>
                                <th scope="col" className="p-2">ETIQUETAS</th>
                            </tr>
                        </thead>
                        {renderContent()}
                    </table>
                </div>
                
                {!loading && contacts.length > 0 && (
                    <div className="flex justify-center items-center mt-6">
                        <Button variant="secondary" className="text-brand-blue font-semibold dark:bg-gray-700 dark:text-brand-blue dark:hover:bg-gray-600">
                            Carregar mais 10 contatos
                        </Button>
                    </div>
                )}
            </div>
        </ContentWrapper>
    );
};

export default Contacts;
