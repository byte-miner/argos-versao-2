import React, { useEffect, useMemo, useState } from 'react';
import type { AxiosError } from 'axios';
import Button from '../ui/Button';
import { Icons } from '../icons/Icons';
import { Skeleton } from '../ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import api from '../../lib/api';
import { Contact } from '../../types';
import useUsers from '../../hooks/useUsers';

type ContactNote = {
    id: string;
    content: string;
    createdAt: string | null;
    author?: string;
};

interface NewContactModalProps {
    open: boolean;
    onClose: () => void;
    onCreated?: (contact: Contact) => void;
}

const civilStatusOptions = ['Solteiro', 'Casado', 'Divorciado', 'Viúvo', 'União Estável'];

const NewContactModal: React.FC<NewContactModalProps> = ({ open, onClose, onCreated }) => {
    const { user } = useAuth();
    const { users, loading: usersLoading, error: usersError } = useUsers();

    const [form, setForm] = useState({
        name: '',
        cpf: '',
        phone: '',
        email: '',
        address: '',
        civilStatus: '',
        profession: '',
        responsible: '',
    });
    const [responsibleId, setResponsibleId] = useState<number | null>(user?.id ?? null);

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);
    const [contact, setContact] = useState<Contact | null>(null);

    const [noteInput, setNoteInput] = useState('');
    const [notes, setNotes] = useState<ContactNote[]>([]);
    const [loadingNotes, setLoadingNotes] = useState(false);
    const [noteError, setNoteError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) {
            setForm({
                name: '',
                cpf: '',
                phone: '',
                email: '',
                address: '',
                civilStatus: '',
                profession: '',
                responsible: user?.name ?? '',
            });
            setResponsibleId(user?.id ?? null);
            setContact(null);
            setNoteInput('');
            setNotes([]);
            setSaving(false);
            setSaveError(null);
            setNoteError(null);
        } else {
            setForm(prev => ({ ...prev, responsible: user?.name ?? prev.responsible }));
            setResponsibleId(user?.id ?? null);
        }
    }, [open, user?.name, user?.id]);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (responsibleId === null && users.length > 0) {
            setResponsibleId(users[0].id);
            setForm(prev => ({ ...prev, responsible: users[0].name }));
        }
    }, [open, responsibleId, users]);

    const handleInputChange = (field: keyof typeof form) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        setForm(prev => ({ ...prev, [field]: event.target.value }));
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!form.name.trim()) {
            setSaveError('Informe o nome completo do cliente.');
            return;
        }

        if (!responsibleId) {
            setSaveError('Selecione um responsável pelo cliente.');
            return;
        }

        setSaving(true);
        setSaveError(null);
        try {
            const response = await api.post<Contact>('/contacts', {
                name: form.name.trim(),
                type: 'Pessoa Física',
                cpf: form.cpf.trim() || null,
                phone: form.phone.trim() || null,
                email: form.email.trim() || null,
                address: form.address.trim() || null,
                civil_status: form.civilStatus.trim() || null,
                profession: form.profession.trim() || null,
                responsible: form.responsible.trim() || (user?.name ?? null),
                responsible_user_id: responsibleId,
                tags: [],
            });
            setContact(response.data);
            onCreated?.(response.data);
        } catch (error) {
            console.error('Failed to create contact', error);
            const axiosErr = error as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
            const serverMessage = axiosErr.response?.data?.message ?? Object.values(axiosErr.response?.data?.errors ?? {})[0]?.[0];
            setSaveError(serverMessage ?? 'Não foi possível salvar o cliente.');
        } finally {
            setSaving(false);
        }
    };

    const fetchNotes = async (contactId: string) => {
        setLoadingNotes(true);
        setNoteError(null);
        try {
            const response = await api.get<ContactNote[]>(`/contacts/${contactId}/notes`);
            setNotes(response.data);
        } catch (error) {
            console.error('Failed to load contact notes', error);
            setNoteError('Não foi possível carregar as informações.');
        } finally {
            setLoadingNotes(false);
        }
    };

    useEffect(() => {
        if (contact?.id) {
            fetchNotes(contact.id);
        }
    }, [contact?.id]);

    const handleAddNote = async () => {
        if (!contact?.id || !noteInput.trim()) {
            return;
        }

        try {
            const response = await api.post<ContactNote>(`/contacts/${contact.id}/notes`, {
                content: noteInput.trim(),
            });
            setNotes(prev => [response.data, ...prev]);
            setNoteInput('');
            setNoteError(null);
        } catch (error) {
            console.error('Failed to add contact note', error);
            setNoteError('Não foi possível salvar a informação.');
        }
    };

    const handleDeleteNote = async (noteId: string) => {
        if (!contact) {
            return;
        }

        try {
            await api.delete(`/contact-notes/${noteId}`);
            setNotes(prev => prev.filter(note => note.id !== noteId));
        } catch (error) {
            console.error('Failed to delete contact note', error);
            setNoteError('Não foi possível excluir a informação.');
        }
    };

    const notesSorted = useMemo(
        () => notes.slice().sort((a, b) => new Date(b.createdAt ?? '').getTime() - new Date(a.createdAt ?? '').getTime()),
        [notes]
    );

    if (!open) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="mt-16 w-full max-w-3xl rounded-lg bg-white dark:bg-gray-900 shadow-xl">
                <form onSubmit={handleSubmit} className="flex flex-col">
                    <div className="flex items-center justify-between border-b dark:border-gray-800 px-6 py-4">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Cadastrar cliente</h2>
                        <button type="button" onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors">
                            <Icons.X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="space-y-4 px-6 py-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Nome completo <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={form.name}
                                    onChange={handleInputChange('name')}
                                    placeholder="Digite o nome completo"
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">CPF</label>
                                <input
                                    type="text"
                                    value={form.cpf}
                                    onChange={handleInputChange('cpf')}
                                    placeholder="Digite o CPF"
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Telefone</label>
                                <input
                                    type="text"
                                    value={form.phone}
                                    onChange={handleInputChange('phone')}
                                    placeholder="Digite o telefone"
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Email</label>
                                <input
                                    type="email"
                                    value={form.email}
                                    onChange={handleInputChange('email')}
                                    placeholder="Digite o email"
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Estado civil</label>
                                <select
                                    value={form.civilStatus}
                                    onChange={handleInputChange('civilStatus')}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                >
                                    <option value="">Selecione</option>
                                    {civilStatusOptions.map(option => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Profissão</label>
                                <input
                                    type="text"
                                    value={form.profession}
                                    onChange={handleInputChange('profession')}
                                    placeholder="Digite a profissão"
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Endereço</label>
                                <textarea
                                    value={form.address}
                                    onChange={handleInputChange('address')}
                                    placeholder="Digite o endereço completo"
                                    className="w-full min-h-[80px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div className="md:col-span-2">
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Colaborador responsável</label>
                                <select
                                    value={responsibleId !== null ? String(responsibleId) : ''}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        const selected = users.find(u => String(u.id) === value);
                                        setResponsibleId(value ? Number(value) : null);
                                        setForm(prev => ({ ...prev, responsible: selected?.name ?? '' }));
                                    }}
                                    disabled={usersLoading}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                >
                                    <option value="" disabled>
                                        {usersLoading ? 'Carregando responsáveis...' : 'Selecione um responsável'}
                                    </option>
                                    {users.map(option => (
                                        <option key={option.id} value={option.id}>
                                            {option.name} (@{option.mentionAlias})
                                        </option>
                                    ))}
                                </select>
                                {usersError && <p className="mt-1 text-xs text-red-500">{usersError}</p>}
                            </div>
                        </div>

                        {saveError && (
                            <p className="text-sm text-red-500">{saveError}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t dark:border-gray-800 px-6 py-4">
                        <Button type="button" variant="ghost" onClick={onClose} className="px-4">
                            Cancelar
                        </Button>
                        <Button type="submit" variant="primary" className="px-4" disabled={saving || !!contact}>
                            {saving ? 'Salvando...' : contact ? 'Salvo' : 'Salvar cliente'}
                        </Button>
                    </div>
                </form>

                <div className="border-t dark:border-gray-800 px-6 py-4">
                    <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100 mb-4">Informações</h3>
                    {contact ? (
                        <>
                            <div className="flex items-start gap-3">
                                <textarea
                                    value={noteInput}
                                    onChange={(e) => setNoteInput(e.target.value)}
                                    placeholder="Adicionar informação relevante"
                                    className="flex-1 min-h-[80px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                                <Button type="button" variant="primary" className="px-4" onClick={handleAddNote} disabled={!noteInput.trim()}>
                                    Salvar informação
                                </Button>
                            </div>
                            {noteError && (
                                <p className="text-sm text-red-500 mt-2">{noteError}</p>
                            )}

                            <div className="mt-6 space-y-3">
                                {loadingNotes ? (
                                    Array.from({ length: 3 }).map((_, index) => (
                                        <div key={index} className="rounded-md border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                                            <Skeleton className="h-4 w-48" />
                                            <Skeleton className="mt-2 h-3 w-64" />
                                        </div>
                                    ))
                                ) : notesSorted.length > 0 ? (
                                    notesSorted.map(note => (
                                        <div key={note.id} className="rounded-md border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
                                            <div className="flex items-start justify-between">
                                                <div>
                                                    <p className="text-sm text-gray-700 dark:text-gray-200 whitespace-pre-line">{note.content}</p>
                                                    <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                                        {note.author ?? 'Equipe'} • {note.createdAt ? new Date(note.createdAt).toLocaleString('pt-BR') : 'Data desconhecida'}
                                                    </p>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDeleteNote(note.id)}
                                                    className="p-1 text-gray-400 hover:text-red-500"
                                                >
                                                    <Icons.Trash className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma informação cadastrada ainda.</p>
                                )}
                            </div>
                        </>
                    ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Salve o cliente para adicionar e visualizar informações relacionadas.
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export default NewContactModal;
