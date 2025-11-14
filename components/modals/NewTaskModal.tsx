import React, { useEffect, useMemo, useState } from 'react';
import Button from '../ui/Button';
import { Icons } from '../icons/Icons';
import { Skeleton } from '../ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import useUsers from '../../hooks/useUsers';
import api from '../../lib/api';
import { Case } from '../../types';
import { cn } from '../../lib/utils';

type LinkableType = 'case' | 'contact' | 'atendimento';

type LinkableOption = {
    id: string;
    type: LinkableType;
    label: string;
    description?: string;
};

type Priority = 'Baixa' | 'Média' | 'Alta';
type Status = 'Pendente' | 'Concluída' | 'Atrasada';

interface NewTaskModalProps {
    open: boolean;
    onClose: () => void;
    onCreated?: () => void;
}

const PRIORITY_OPTIONS: Priority[] = ['Baixa', 'Média', 'Alta'];
const STATUS_OPTIONS: Status[] = ['Pendente', 'Atrasada', 'Concluída'];

const NewTaskModal: React.FC<NewTaskModalProps> = ({ open, onClose, onCreated }) => {
    const { user } = useAuth();

    const [title, setTitle] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [priority, setPriority] = useState<Priority>('Baixa');
    const [status, setStatus] = useState<Status>('Pendente');
    const { users, loading: usersLoading, error: usersError } = useUsers();

    const [assigneeId, setAssigneeId] = useState<number | null>(user?.id ?? null);
    const [notes, setNotes] = useState('');

    const [linkQuery, setLinkQuery] = useState('');
    const [linkOptions, setLinkOptions] = useState<LinkableOption[]>([]);
    const [linkLoading, setLinkLoading] = useState(false);
    const [linkError, setLinkError] = useState<string | null>(null);
    const [selectedLink, setSelectedLink] = useState<LinkableOption | null>(null);

    const [saving, setSaving] = useState(false);
    const [saveError, setSaveError] = useState<string | null>(null);

    useEffect(() => {
        if (!open) {
            return;
        }

        setAssigneeId(user?.id ?? null);
        setLinkLoading(true);
        setLinkError(null);
        setSelectedLink(null);

        const fetchOptions = async () => {
            try {
                const [casesResponse, contactsResponse, atendimentosResponse] = await Promise.all([
                    api.get<Case[]>('/cases'),
                    api.get<Array<{ id: string; name: string; email: string | null; type: string }>>('/contacts'),
                    api.get<Array<{ id: string; title: string; client: string }>>('/attendimentos'),
                ]);

                const cases: LinkableOption[] = casesResponse.data.map(item => ({
                    id: item.id,
                    type: 'case',
                    label: item.title,
                    description: item.client,
                }));

                const contacts: LinkableOption[] = contactsResponse.data.map(item => ({
                    id: item.id,
                    type: 'contact',
                    label: item.name,
                    description: item.email ?? item.type,
                }));

                const attendimentos: LinkableOption[] = atendimentosResponse.data.map(item => ({
                    id: item.id,
                    type: 'atendimento',
                    label: item.title,
                    description: item.client,
                }));

                setLinkOptions([...cases, ...contacts, ...attendimentos]);
            } catch (error) {
                console.error('Failed to load linkable entities', error);
                setLinkError('Não foi possível carregar processos, contatos e atendimentos.');
            } finally {
                setLinkLoading(false);
            }
        };

        fetchOptions();
    }, [open, user?.name]);

    useEffect(() => {
        if (!open) {
            setTitle('');
            setDueDate('');
            setPriority('Baixa');
            setStatus('Pendente');
            setAssigneeId(user?.id ?? null);
            setNotes('');
            setLinkQuery('');
            setSelectedLink(null);
            setSaveError(null);
        }
    }, [open, user?.name]);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (!usersLoading && users.length > 0 && assigneeId === null) {
            setAssigneeId(users[0].id);
        }
    }, [assigneeId, open, users, usersLoading]);

    const filteredOptions = useMemo(() => {
        if (!linkQuery) return linkOptions;
        const query = linkQuery.toLowerCase();
        return linkOptions.filter(option =>
            option.label.toLowerCase().includes(query) || option.description?.toLowerCase().includes(query)
        );
    }, [linkOptions, linkQuery]);

    const handleSelectOption = (option: LinkableOption) => {
        setSelectedLink(option);
        setLinkQuery(option.label);
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!title.trim()) {
            setSaveError('Informe a descrição da tarefa.');
            return;
        }

        if (!assigneeId) {
            setSaveError('Selecione um responsável pela tarefa.');
            return;
        }

        setSaveError(null);
        setSaving(true);

        try {
            const payload: Record<string, unknown> = {
                title: title.trim(),
                status,
                assignee_id: assigneeId,
            };

            if (dueDate) {
                payload.due_date = dueDate;
            }

            if (selectedLink?.type === 'case') {
                payload.case_id = selectedLink.id;
                payload.related_case = selectedLink.label;
            } else if (selectedLink) {
                payload.related_case = `${selectedLink.type === 'contact' ? 'Contato' : 'Atendimento'}: ${selectedLink.label}`;
            } else if (notes) {
                payload.related_case = notes.trim();
            }

            await api.post('/tasks', payload);
            setSaving(false);
            onClose();
            onCreated?.();
        } catch (error) {
            console.error('Failed to create task', error);
            setSaving(false);
            setSaveError('Não foi possível salvar a tarefa.');
        }
    };

    if (!open) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="mt-16 w-full max-w-2xl rounded-lg bg-white dark:bg-gray-900 shadow-xl">
                <form onSubmit={handleSubmit} className="flex flex-col">
                    <div className="flex items-center justify-between border-b dark:border-gray-800 px-6 py-4">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Adicionar tarefa</h2>
                        <button type="button" onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors">
                            <Icons.X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="space-y-6 px-6 py-6">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Descrição da tarefa <span className="text-red-500">*</span>
                            </label>
                            <textarea
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Digite a descrição da tarefa"
                                className="w-full min-h-[96px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                            />
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Data</label>
                                <input
                                    type="date"
                                    value={dueDate}
                                    onChange={(e) => setDueDate(e.target.value)}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Status</label>
                                <select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value as Status)}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                >
                                    {STATUS_OPTIONS.map(option => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                    Responsável <span className="text-red-500">*</span>
                                </label>
                                <select
                                    value={assigneeId !== null ? String(assigneeId) : ''}
                                    onChange={(event) => {
                                        const value = event.target.value;
                                        setAssigneeId(value ? Number(value) : null);
                                    }}
                                    disabled={usersLoading}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                >
                                    <option value="" disabled>
                                        {usersLoading ? 'Carregando responsáveis...' : 'Selecione um responsável'}
                                    </option>
                                    {users.map(option => (
                                        <option key={option.id} value={option.id}>
                                            {option.name}
                                        </option>
                                    ))}
                                </select>
                                {usersError && (
                                    <p className="mt-1 text-xs text-red-500">{usersError}</p>
                                )}
                            </div>
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Prioridade</label>
                                <select
                                    value={priority}
                                    onChange={(e) => setPriority(e.target.value as Priority)}
                                    className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                >
                                    {PRIORITY_OPTIONS.map(option => (
                                        <option key={option} value={option}>{option}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">
                                Processo, caso ou atendimento
                            </label>
                            <div className="relative">
                                <Icons.Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    value={linkQuery}
                                    onChange={(e) => {
                                        setLinkQuery(e.target.value);
                                        setSelectedLink(null);
                                    }}
                                    placeholder="Encontre um processo, caso, atendimento ou contato"
                                    className="w-full rounded-md border border-gray-300 bg-white pl-9 pr-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                            </div>
                            <div className="mt-2 max-h-40 overflow-y-auto rounded-md border border-gray-200 dark:border-gray-700">
                                {linkLoading ? (
                                    <div className="space-y-2 p-3">
                                        {Array.from({ length: 3 }).map((_, index) => (
                                            <div key={index} className="flex items-center space-x-3">
                                                <Skeleton className="h-6 w-6 rounded-full" />
                                                <div className="flex-1 space-y-1">
                                                    <Skeleton className="h-4 w-40" />
                                                    <Skeleton className="h-3 w-24" />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : linkError ? (
                                    <div className="p-3 text-sm text-red-500">{linkError}</div>
                                ) : filteredOptions.length > 0 ? (
                                    <ul>
                                        {filteredOptions.map(option => (
                                            <li key={`${option.type}-${option.id}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleSelectOption(option)}
                                                    className={cn(
                                                        'w-full px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700',
                                                        selectedLink?.id === option.id && selectedLink.type === option.type
                                                            ? 'bg-gray-100 dark:bg-gray-700'
                                                            : ''
                                                    )}
                                                >
                                                    <div className="font-medium text-gray-700 dark:text-gray-200">{option.label}</div>
                                                    <div className="text-xs text-gray-500 dark:text-gray-400 capitalize">{option.type}</div>
                                                    {option.description && (
                                                        <div className="text-xs text-gray-400 dark:text-gray-500">{option.description}</div>
                                                    )}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <div className="p-3 text-sm text-gray-500 dark:text-gray-400">
                                        Nenhum resultado para "{linkQuery}".
                                    </div>
                                )}
                            </div>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Observações</label>
                            <textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Registre observações adicionais (opcional)"
                                className="w-full min-h-[72px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                            />
                        </div>

                        {saveError && <p className="text-sm text-red-500">{saveError}</p>}
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t dark:border-gray-800 px-6 py-4">
                        <Button type="button" variant="ghost" onClick={onClose} className="px-4">
                            Cancelar
                        </Button>
                        <Button type="submit" variant="primary" className="px-4" disabled={saving}>
                            {saving ? 'Salvando...' : 'Salvar'}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default NewTaskModal;
