import React, { useEffect, useMemo, useState } from 'react';
import type { AxiosError } from 'axios';
import Button from '../ui/Button';
import { Icons } from '../icons/Icons';
import { Skeleton } from '../ui/Skeleton';
import api from '../../lib/api';
import { Contact } from '../../types';
import { useAuth } from '../../hooks/useAuth';
import useUsers from '../../hooks/useUsers';
import MentionHelper from '../MentionHelper';

type Channel = 'Presencial' | 'Telefone' | 'WhatsApp' | 'E-mail' | 'Videochamada' | 'Outro';
type Status = 'Em andamento' | 'Concluído' | 'Cancelado';

interface NewAttendanceModalProps {
    open: boolean;
    onClose: () => void;
    onCreated?: () => void;
    defaultContactId?: string;
}

const CHANNEL_OPTIONS: Channel[] = ['Presencial', 'Telefone', 'WhatsApp', 'E-mail', 'Videochamada', 'Outro'];
const STATUS_OPTIONS: Status[] = ['Em andamento', 'Concluído', 'Cancelado'];

export const NewAttendanceModal: React.FC<NewAttendanceModalProps> = ({ open, onClose, onCreated, defaultContactId }) => {
    const { user } = useAuth();
    const { users, loading: usersLoading, error: usersError } = useUsers();
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [contactsLoading, setContactsLoading] = useState(false);
    const [contactsError, setContactsError] = useState<string | null>(null);

    const [contactId, setContactId] = useState(defaultContactId ?? '');
    const [title, setTitle] = useState('');
    const [channel, setChannel] = useState<Channel>('Presencial');
    const [status, setStatus] = useState<Status>('Em andamento');
    const [startDate, setStartDate] = useState(() => new Date().toISOString().substring(0, 10));
    const [responsible, setResponsible] = useState(user?.name ?? '');
    const [responsibleId, setResponsibleId] = useState<number | null>(user?.id ?? null);
    const [value, setValue] = useState('');
    const [notes, setNotes] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        setContactsLoading(true);
        setContactsError(null);

        api.get<Contact[]>('/contacts')
            .then(response => {
                setContacts(response.data);
                if (defaultContactId) {
                    setContactId(defaultContactId);
                }
            })
            .catch(err => {
                console.error('Failed to load contacts', err);
                setContactsError('Não foi possível carregar os contatos.');
            })
            .finally(() => setContactsLoading(false));
    }, [open, defaultContactId]);

    useEffect(() => {
        if (!open) {
            setContactId(defaultContactId ?? '');
            setTitle('');
            setChannel('Presencial');
            setStatus('Em andamento');
            setStartDate(new Date().toISOString().substring(0, 10));
            setResponsible(user?.name ?? '');
            setResponsibleId(user?.id ?? null);
            setValue('');
            setNotes('');
            setSaving(false);
            setError(null);
        }
    }, [open, user?.name, user?.id, defaultContactId]);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (responsibleId === null && !usersLoading && users.length > 0) {
            setResponsibleId(users[0].id);
            setResponsible(users[0].name);
        }
    }, [open, responsibleId, users, usersLoading]);

    const sortedContacts = useMemo(() => {
        return [...contacts].sort((a, b) => a.name.localeCompare(b.name));
    }, [contacts]);

    const mentionQuery = useMemo(() => {
        const match = notes.match(/@([\w._-]*)$/);
        if (!match) {
            return null;
        }

        return match[1].toLowerCase();
    }, [notes]);

    const insertMention = (value: string, alias: string) => {
        const regex = /@([\w._-]*)$/;
        if (regex.test(value)) {
            return value.replace(regex, `${alias} `);
        }

        const needsSpace = value !== '' && !value.endsWith(' ');
        return `${needsSpace ? value + ' ' : value}${alias} `;
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!contactId) {
            setError('Selecione um contato para vincular o atendimento.');
            return;
        }
        if (!title.trim()) {
            setError('Informe o assunto ou título do atendimento.');
            return;
        }

        if (!responsibleId) {
            setError('Selecione o responsável pelo atendimento.');
            return;
        }

        setSaving(true);
        setError(null);

        try {
            await api.post('/attendimentos', {
                contact_id: contactId,
                title: title.trim(),
                responsible_user_id: responsibleId,
                responsible: responsible.trim() || (user?.name ?? ''),
                status,
                start_date: startDate,
                channel,
                value: value ? Number(value) : 0,
                notes: notes.trim() || null,
            });
            setSaving(false);
            onCreated?.();
        } catch (err) {
            console.error('Failed to create attendance', err);
            setSaving(false);
            const axiosErr = err as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
            const serverMessage = axiosErr.response?.data?.message ?? Object.values(axiosErr.response?.data?.errors ?? {})[0]?.[0];
            setError(serverMessage ?? 'Não foi possível salvar o atendimento.');
        }
    };

    if (!open) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="mt-16 w-full max-w-3xl rounded-lg bg-white dark:bg-gray-900 shadow-xl">
                <form onSubmit={handleSubmit} className="flex flex-col">
                    <div className="flex items-center justify-between border-b dark:border-gray-800 px-6 py-4">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Novo atendimento</h2>
                        <button type="button" onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200">
                            <Icons.XCircle className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="space-y-6 px-6 py-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Contato <span className="text-red-500">*</span>
                                </label>
                                {contactsLoading ? (
                                    <div className="space-y-2">
                                        <Skeleton className="h-10 w-full" />
                                        <Skeleton className="h-10 w-full" />
                                    </div>
                                ) : contactsError ? (
                                    <p className="text-xs text-red-500">{contactsError}</p>
                                ) : (
                                    <select
                                        value={contactId}
                                        onChange={event => setContactId(event.target.value)}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                    >
                                        <option value="">Selecione um contato…</option>
                                        {sortedContacts.map(contact => (
                                            <option key={contact.id} value={contact.id}>{contact.name}</option>
                                        ))}
                                    </select>
                                )}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                    Data <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={event => setStartDate(event.target.value)}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                                Assunto / descrição <span className="text-red-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={event => setTitle(event.target.value)}
                                placeholder="Ex.: Consulta de acompanhamento processual"
                                className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                            />
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Canal</label>
                                <select
                                    value={channel}
                                    onChange={event => setChannel(event.target.value as Channel)}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                >
                                    {CHANNEL_OPTIONS.map(option => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Status</label>
                                <select
                                    value={status}
                                    onChange={event => setStatus(event.target.value as Status)}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                >
                                    {STATUS_OPTIONS.map(option => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Responsável</label>
                                <select
                                    value={responsibleId !== null ? String(responsibleId) : ''}
                                    onChange={event => {
                                        const value = event.target.value;
                                        const selected = users.find(u => String(u.id) === value);
                                        setResponsibleId(value ? Number(value) : null);
                                        setResponsible(selected?.name ?? '');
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

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Valor (opcional)</label>
                                <input
                                    type="number"
                                    min="0"
                                    step="0.01"
                                    value={value}
                                    onChange={event => setValue(event.target.value)}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Observações</label>
                            <textarea
                                value={notes}
                                onChange={event => setNotes(event.target.value)}
                                placeholder="Registre o que foi tratado, compromissos e próximos passos"
                                className="w-full min-h-[96px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                            />
                            <MentionHelper
                                users={users}
                                query={mentionQuery}
                                onInsert={(alias) => setNotes(prev => insertMention(prev, alias))}
                            />
                        </div>
                        </div>

                        {error && <p className="text-sm text-red-500">{error}</p>}
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t dark:border-gray-800 px-6 py-4">
                        <Button type="button" variant="ghost" onClick={onClose} className="px-4">
                            Cancelar
                        </Button>
                        <Button type="submit" variant="primary" className="px-4" disabled={saving || contactsLoading}>
                            {saving ? 'Salvando...' : 'Salvar atendimento'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default NewAttendanceModal;
