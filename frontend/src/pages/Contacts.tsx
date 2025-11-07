import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Contact } from '../types';
import EmptyState from '../components/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';
import NewContactModal from '../components/modals/NewContactModal';
import { cn } from '../lib/utils';

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

const ContactsTableRowSkeleton: React.FC = () => (
    <tr className="bg-white dark:bg-gray-800 border-b dark:border-gray-700">
        <td className="p-2">
            <Skeleton className="h-4 w-4" />
        </td>
        <td className="p-2">
            <Skeleton className="h-5 w-5 mx-auto rounded-full" />
        </td>
        <td className="p-2">
            <Skeleton className="h-4 w-3/4" />
        </td>
        <td className="p-2">
            <Skeleton className="h-4 w-2/3" />
        </td>
        <td className="p-2">
            <Skeleton className="h-4 w-2/3" />
        </td>
        <td className="p-2">
            <Skeleton className="h-4 w-1/2" />
        </td>
        <td className="p-2">
            <Skeleton className="h-4 w-1/2" />
        </td>
        <td className="p-2">
            <Skeleton className="h-4 w-20" />
        </td>
    </tr>
);

const Contacts: React.FC = () => {
    const navigate = useNavigate();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [search, setSearch] = useState('');
    const [activeLetter, setActiveLetter] = useState<string | null>(null);
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [isModalOpen, setIsModalOpen] = useState(false);

    const fetchContacts = useCallback(async () => {
        setLoading(true);
        try {
            const response = await api.get<Contact[]>('/contacts');
            setContacts(response.data);
            setError(null);
        } catch (err) {
            console.error('Failed to fetch contacts', err);
            setError('Não foi possível carregar os contatos.');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchContacts();
    }, [fetchContacts]);

    const filteredContacts = useMemo(() => {
        const term = search.trim().toLowerCase();
        return contacts.filter(contact => {
            const matchesSearch =
                term === '' ||
                [contact.name, contact.email, contact.phone, contact.responsible]
                    .filter(Boolean)
                    .some(field => field!.toLowerCase().includes(term));

            const matchesLetter =
                !activeLetter ||
                (contact.name ?? '').toUpperCase().startsWith(activeLetter.toUpperCase());

            return matchesSearch && matchesLetter;
        });
    }, [contacts, search, activeLetter]);

    const toggleSelection = (id?: string) => {
        if (!id) {
            return;
        }
        setSelectedIds(prev =>
            prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
        );
    };

    const handleSelectAll = () => {
        if (filteredContacts.length === 0) {
            return;
        }
        const ids = filteredContacts.map(contact => contact.id).filter(Boolean) as string[];
        const isAllSelected = ids.every(id => selectedIds.includes(id));
        setSelectedIds(isAllSelected ? [] : ids);
    };

    const handleDeleteSelected = async () => {
        if (selectedIds.length === 0) {
            return;
        }

        const confirmed = window.confirm(
            selectedIds.length === 1
                ? 'Deseja excluir este contato?'
                : `Deseja excluir os ${selectedIds.length} contatos selecionados?`
        );

        if (!confirmed) {
            return;
        }

        try {
            await Promise.all(selectedIds.map(id => api.delete(`/contacts/${id}`)));
            setSelectedIds([]);
            fetchContacts();
        } catch (err) {
            console.error('Failed to delete contacts', err);
            setError('Não foi possível excluir os contatos selecionados.');
        }
    };

    const handleEditSelected = () => {
        if (selectedIds.length !== 1) {
            return;
        }
        navigate(`/app/contatos/${selectedIds[0]}`);
    };

    const handleContactCreated = (contact: Contact) => {
        setIsModalOpen(false);
        setSelectedIds([]);
        fetchContacts();
        navigate(`/app/contatos/${contact.id}`);
    };

    const renderContent = () => {
        if (error && !loading) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={8} className="py-10 text-center text-sm text-red-500">
                            {error}
                        </td>
                    </tr>
                </tbody>
            );
        }

        if (loading) {
            return (
                <tbody>
                    {Array.from({ length: 10 }).map((_, index) => (
                        <ContactsTableRowSkeleton key={index} />
                    ))}
                </tbody>
            );
        }

        if (filteredContacts.length === 0) {
            return (
                <tbody>
                    <tr>
                        <td colSpan={8}>
                            <EmptyState
                                icon={<Icons.Contatos className="w-16 h-16 text-gray-300 dark:text-gray-600" />}
                                title="Nenhum contato encontrado"
                                description="Comece a construir sua rede de contatos para organizar clientes, partes contrárias e mais."
                                action={
                                    <Button onClick={() => setIsModalOpen(true)}>
                                        Adicionar primeiro contato
                                    </Button>
                                }
                            />
                        </td>
                    </tr>
                </tbody>
            );
        }

        return (
            <tbody>
                {filteredContacts.map(contact => (
                    <tr
                        key={contact.id}
                        className="bg-white dark:bg-gray-800 border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
                        onClick={() => navigate(`/app/contatos/${contact.id}`)}
                    >
                        <td className="p-2" onClick={event => event.stopPropagation()}>
                            <input
                                type="checkbox"
                                checked={selectedIds.includes(contact.id ?? '')}
                                onChange={() => toggleSelection(contact.id)}
                            />
                        </td>
                        <td className="p-2 text-center text-gray-500 dark:text-gray-400">
                            <Icons.Contact className="w-5 h-5 inline-block" />
                        </td>
                        <td className="p-2 font-medium text-brand-blue hover:underline">{contact.name}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.phone ?? '—'}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.email ?? '—'}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.cpf ?? '—'}</td>
                        <td className="p-2 text-gray-600 dark:text-gray-300">{contact.responsible ?? '—'}</td>
                        <td className="p-2">
                            {(contact.tags ?? []).map(tag => (
                                <span
                                    key={tag}
                                    className="text-xs bg-purple-100 text-purple-700 dark:bg-purple-900 dark:text-purple-300 px-2 py-1 rounded-full mr-1"
                                >
                                    {tag}
                                </span>
                            ))}
                        </td>
                    </tr>
                ))}
            </tbody>
        );
    };

    const allSelected =
        filteredContacts.length > 0 &&
        filteredContacts.every(contact => selectedIds.includes(contact.id ?? ''));

    return (
        <ContentWrapper>
            <div className="space-y-4 p-4 sm:p-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Contatos</h2>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="primary" className="px-4 py-2" onClick={() => setIsModalOpen(true)}>
                            ADICIONAR
                        </Button>
                        <Button
                            variant="secondary"
                            className="px-3 py-2"
                            onClick={handleEditSelected}
                            disabled={selectedIds.length !== 1}
                        >
                            Editar selecionado
                        </Button>
                        <Button
                            variant="destructive"
                            className="px-3 py-2"
                            onClick={handleDeleteSelected}
                            disabled={selectedIds.length === 0}
                        >
                            Excluir selecionados
                        </Button>
                        <Button variant="ghost" className="p-2">
                            <Icons.MoreVertical className="w-5 h-5" />
                        </Button>
                    </div>
                </div>

                <div className="space-y-4 border-y py-4 dark:border-gray-700">
                    <div className="flex flex-wrap items-center justify-center gap-1 sm:justify-start">
                        <Button
                            variant="ghost"
                            className={cn(
                                'text-xs px-2 py-1',
                                !activeLetter
                                    ? 'bg-brand-blue text-white dark:bg-brand-blue'
                                    : 'dark:text-gray-200 hover:dark:bg-gray-700'
                            )}
                            onClick={() => setActiveLetter(null)}
                        >
                            TODOS
                        </Button>
                        {alphabet.map(letter => (
                            <Button
                                key={letter}
                                variant="ghost"
                                className={cn(
                                    'text-xs px-2 py-1',
                                    activeLetter === letter
                                        ? 'bg-brand-blue text-white dark:bg-brand-blue'
                                        : 'dark:text-gray-300 hover:dark:bg-gray-700'
                                )}
                                onClick={() => setActiveLetter(letter)}
                            >
                                {letter}
                            </Button>
                        ))}
                    </div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="relative w-full sm:max-w-md">
                            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Procure por nome, e-mail ou telefone"
                                value={search}
                                onChange={event => setSearch(event.target.value)}
                                className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none dark:text-gray-200"
                            />
                        </div>
                        <Button variant="ghost" className="p-2 rounded-md border dark:border-gray-600 dark:text-gray-300 hover:dark:bg-gray-700">
                            <Icons.Filter className="w-5 h-5" />
                        </Button>
                    </div>
                </div>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                    {loading
                        ? 'Carregando contatos...'
                        : `Mostrando ${filteredContacts.length} de ${contacts.length} contato(s)`}
                </p>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="text-xs text-gray-500 dark:text-gray-400 uppercase bg-light-gray dark:bg-gray-700">
                            <tr>
                                <th scope="col" className="p-2 w-10">
                                    <input
                                        type="checkbox"
                                        checked={allSelected}
                                        onChange={handleSelectAll}
                                        aria-checked={allSelected}
                                    />
                                </th>
                                <th scope="col" className="p-2 w-10">
                                    TIPO
                                </th>
                                <th scope="col" className="p-2">
                                    NOME
                                </th>
                                <th scope="col" className="p-2">
                                    TELEFONE
                                </th>
                                <th scope="col" className="p-2">
                                    EMAIL
                                </th>
                                <th scope="col" className="p-2">
                                    CPF
                                </th>
                                <th scope="col" className="p-2">
                                    RESPONSÁVEL
                                </th>
                                <th scope="col" className="p-2">
                                    ETIQUETAS
                                </th>
                            </tr>
                        </thead>
                        {renderContent()}
                    </table>
                </div>
            </div>

            <NewContactModal
                open={isModalOpen}
                onClose={() => setIsModalOpen(false)}
                onCreated={handleContactCreated}
            />
        </ContentWrapper>
    );
};

export default Contacts;
