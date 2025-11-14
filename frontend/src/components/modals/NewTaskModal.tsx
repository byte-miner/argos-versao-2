import React, { useEffect, useMemo, useState } from 'react';
import Button from '../ui/Button';
import { Icons } from '../icons/Icons';
import { Skeleton } from '../ui/Skeleton';
import { useAuth } from '../../hooks/useAuth';
import useUsers from '../../hooks/useUsers';
import api from '../../lib/api';
import { Case } from '../../types';
import { cn } from '../../lib/utils';
import MentionHelper from '../MentionHelper';

type LinkableType = 'case' | 'contact' | 'atendimento';

type LinkableOption = {
    id: string;
    type: LinkableType;
    label: string;
    description?: string;
};

type Priority = 'Baixa' | 'Média' | 'Alta';
type Status = 'Pendente' | 'Concluída' | 'Atrasada';

type TaskDefaults = {
    title?: string;
    dueDate?: string;
    status?: Status;
    assigneeId?: number | null;
    notes?: string;
    isPublic?: boolean;
};

interface NewTaskModalProps {
    open: boolean;
    onClose: () => void;
    onCreated?: () => void;
    defaultLink?: {
        id: string;
        type: LinkableType;
        label: string;
        description?: string;
    } | null;
    defaults?: TaskDefaults;
    fixedContactId?: string;
    fixedAtendimentoId?: string;
}

const PRIORITY_OPTIONS: Priority[] = ['Baixa', 'Média', 'Alta'];
const STATUS_OPTIONS: Status[] = ['Pendente', 'Atrasada', 'Concluída'];

const getTodayDate = (): string => {
    const now = new Date();
    const offset = now.getTimezoneOffset();
    const local = new Date(now.getTime() - offset * 60000);
    return local.toISOString().slice(0, 10);
};

export const NewTaskModal: React.FC<NewTaskModalProps> = ({
    open,
    onClose,
    onCreated,
    defaultLink,
    defaults,
    fixedContactId,
    fixedAtendimentoId,
}) => {
    const { user } = useAuth();
    const { users, loading: usersLoading, error: usersError } = useUsers();

    const [title, setTitle] = useState('');
    const [dueDate, setDueDate] = useState(getTodayDate());
    const [priority, setPriority] = useState<Priority>('Baixa');
    const [status, setStatus] = useState<Status>('Pendente');
    const [assigneeId, setAssigneeId] = useState<number | null>(user?.id ?? null);
    const [notes, setNotes] = useState('');
    const [isPublic, setIsPublic] = useState(false);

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

        const defaultAssigneeId = defaults?.assigneeId ?? user?.id ?? null;
        setAssigneeId(defaultAssigneeId);
        setTitle(defaults?.title ?? '');
        setDueDate(defaults?.dueDate ?? getTodayDate());
        setPriority('Baixa');
        setStatus(defaults?.status ?? 'Pendente');
        setNotes('');
        setIsPublic(defaults?.isPublic ?? false);
        setSaveError(null);

        if (defaultLink) {
            setSelectedLink(defaultLink);
            setLinkQuery(defaultLink.label);
        } else {
            setSelectedLink(null);
            setLinkQuery('');
        }

        setLinkLoading(true);
        setLinkError(null);

        const fetchOptions = async () => {
            try {
                const [casesResponse, contactsResponse, atendimentosResponse] = await Promise.all([
                    api.get<Case[]>('/cases'),
                    api.get<Array<{ id: string; name: string; email: string | null; type: string }>>('/contacts'),
                    api.get<Array<{ id: string; title: string; client: string }>>('/attendimentos'),
                ]);

                let options: LinkableOption[] = casesResponse.data.map(item => ({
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

                options = [...options, ...contacts, ...attendimentos];

                if (defaultLink && !options.some(option => option.id === defaultLink.id && option.type === defaultLink.type)) {
                    options = [defaultLink, ...options];
                }

                setLinkOptions(options);
            } catch (error) {
                console.error('Failed to load linkable entities', error);
                setLinkError('Não foi possível carregar processos, contatos e atendimentos.');
            } finally {
                setLinkLoading(false);
            }
        };

        fetchOptions();
    }, [open, user?.name, defaultLink, defaults]);

    useEffect(() => {
        if (!open) {
            // reset form when modal closes
            setTitle('');
            setDueDate(getTodayDate());
            setPriority('Baixa');
            setStatus('Pendente');
            setAssigneeId(user?.id ?? null);
            setNotes('');
            setIsPublic(false);
            setLinkQuery('');
            setSelectedLink(null);
            setSaveError(null);
        }
    }, [open, user?.name]);

    useEffect(() => {
        if (!open) {
            return;
        }

        if (assigneeId === null && !usersLoading && users.length > 0) {
            setAssigneeId(users[0].id);
        }
    }, [assigneeId, open, users, usersLoading]);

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
            const trimmedNotes = notes.trim();
            const payload: Record<string, unknown> = {
                title: title.trim(),
                status,
                case_id: null,
                contact_id: null,
                atendimento_id: null,
                assignee_id: assigneeId,
                is_public: isPublic,
            };

            if (dueDate) {
                payload.due_date = dueDate;
            }

            if (selectedLink?.type === 'case') {
                payload.case_id = selectedLink.id;
                payload.related_case = selectedLink.label;
            } else if (selectedLink?.type === 'contact') {
                payload.contact_id = selectedLink.id;
                payload.related_case = selectedLink.label;
            } else if (selectedLink?.type === 'atendimento') {
                payload.atendimento_id = selectedLink.id;
                payload.related_case = selectedLink.label;
            } else if (selectedLink) {
                payload.related_case = selectedLink.label;
            } else if (notes) {
                payload.related_case = notes.trim();
            }

            if (fixedContactId) {
                payload.contact_id = payload.contact_id ?? fixedContactId;
            }

            if (fixedAtendimentoId) {
                payload.atendimento_id = payload.atendimento_id ?? fixedAtendimentoId;
            }

            if (!payload.related_case || typeof payload.related_case !== 'string' || payload.related_case.trim() === '') {
                payload.related_case = trimmedNotes || 'Sem vínculo';
            }

            if (trimmedNotes) {
                payload.notes = trimmedNotes;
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
            <div className="mt-12 w-full max-w-full rounded-none bg-white shadow-xl dark:bg-gray-900 sm:mt-16 sm:max-w-2xl sm:rounded-lg">
                <form onSubmit={handleSubmit} className="flex flex-col">
                    <div className="flex items-center justify-between border-b px-4 py-4 dark:border-gray-800 sm:px-6">
                        <h2 className="text-lg font-semibold text-gray-800 dark:text-gray-100">Adicionar tarefa</h2>
                        <button type="button" onClick={onClose} className="p-1 text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors">
                            <Icons.X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="space-y-8 px-4 py-6 sm:px-6 max-h-[75vh] overflow-y-auto">
                        <section className="space-y-4">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                                Detalhes da tarefa
                            </p>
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
                                            <option key={option} value={option}>
                                                {option}
                                            </option>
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
                                    {usersError && <p className="mt-1 text-xs text-red-500">{usersError}</p>}
                                </div>
                                <div>
                                    <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Prioridade</label>
                                    <select
                                        value={priority}
                                        onChange={(e) => setPriority(e.target.value as Priority)}
                                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                    >
                                        {PRIORITY_OPTIONS.map(option => (
                                            <option key={option} value={option}>
                                                {option}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </section>

                        <section className="space-y-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                                Vínculos (opcional)
                            </p>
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
                                {selectedLink && (
                                    <div className="mt-2 flex items-center justify-between rounded border border-brand-blue/30 bg-brand-blue/5 px-3 py-2 text-xs text-brand-blue dark:border-brand-blue/40 dark:bg-brand-blue/10">
                                        <div className="flex items-center gap-2">
                                            <span className="inline-flex items-center rounded-full bg-brand-blue/10 px-2 py-0.5 font-medium capitalize">
                                                {selectedLink.type}
                                            </span>
                                            <span className="font-medium">{selectedLink.label}</span>
                                            {selectedLink.description && (
                                                <span className="text-gray-400 dark:text-gray-300">• {selectedLink.description}</span>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSelectedLink(null);
                                                setLinkQuery('');
                                            }}
                                            className="text-xs font-medium text-brand-blue hover:underline"
                                        >
                                            remover
                                        </button>
                                    </div>
                                )}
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
                                                            'w-full px-3 py-2 text-left text-sm transition-colors hover:bg-gray-100 dark:hover:bg-gray-700',
                                                            selectedLink?.id === option.id && selectedLink.type === option.type
                                                                ? 'bg-gray-100 dark:bg-gray-700'
                                                                : ''
                                                        )}
                                                    >
                                                        <div className="font-medium text-gray-700 dark:text-gray-200">{option.label}</div>
                                                        <div className="text-xs capitalize text-gray-500 dark:text-gray-400">{option.type}</div>
                                                        {option.description && (
                                                            <div className="text-xs text-gray-400 dark:text-gray-500">
                                                                {option.description}
                                                            </div>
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
                        </section>

                        <section className="space-y-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                                Informações adicionais
                            </p>
                            <div>
                                <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">Informações</label>
                                <textarea
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    placeholder="Registre informações adicionais (opcional)"
                                    className="w-full min-h-[72px] resize-y rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 focus:border-brand-blue focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
                                />
                                <MentionHelper
                                    users={users}
                                    query={mentionQuery}
                                    onInsert={(alias) => setNotes(prev => insertMention(prev, alias))}
                                />
                            </div>
                        </section>

                        <section className="space-y-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                                Visibilidade
                            </p>
                            <div className="flex items-start gap-3 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/60">
                                <input
                                    id="task-public-toggle"
                                    type="checkbox"
                                    checked={isPublic}
                                    onChange={(event) => setIsPublic(event.target.checked)}
                                    className="mt-1 h-4 w-4 rounded border-gray-300 text-brand-blue focus:ring-brand-blue dark:border-gray-600"
                                />
                                <label htmlFor="task-public-toggle" className="text-sm text-gray-600 dark:text-gray-300">
                                    Tornar esta tarefa pública para todos os colaboradores.
                                    <span className="block text-xs text-gray-500 dark:text-gray-400">
                                        Tarefas públicas ficam visíveis para toda a equipe.
                                    </span>
                                </label>
                            </div>
                        </section>

                        {saveError && <p className="text-sm text-red-500">{saveError}</p>}
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t px-4 py-4 dark:border-gray-800 sm:px-6">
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
