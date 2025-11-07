import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { AxiosError } from 'axios';
import ContentWrapper from '../components/layout/ContentWrapper';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import api from '../lib/api';
import { Contact } from '../types';
import { useAuth } from '../hooks/useAuth';
import { cn } from '../lib/utils';
import useUsers from '../hooks/useUsers';
import MentionHelper from '../components/MentionHelper';

const FormRow: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
    <div className={cn('flex flex-col gap-4 md:flex-row', className)}>{children}</div>
);

const FormField: React.FC<{ label: string; required?: boolean; children: React.ReactNode; className?: string; hint?: string }> = ({ label, required, children, className, hint }) => (
    <div className={cn('flex w-full flex-col', className)}>
        <label className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-200">
            {label} {required && <span className="text-red-500">*</span>}
        </label>
        {children}
        {hint && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
    </div>
);

const STATUS_OPTIONS = ['Ativo', 'Arquivado', 'Suspenso'] as const;

type StatusOption = (typeof STATUS_OPTIONS)[number];

const NewCaseForm: React.FC = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const { users, loading: usersLoading, error: usersError } = useUsers();

    const [contacts, setContacts] = useState<Contact[]>([]);
    const [contactsLoading, setContactsLoading] = useState(true);
    const [contactsError, setContactsError] = useState<string | null>(null);

    const [contactQuery, setContactQuery] = useState('');
    const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
    const [showNewClientForm, setShowNewClientForm] = useState(false);
    const [newClient, setNewClient] = useState({ name: '', cpf: '', phone: '' });

    const [form, setForm] = useState({
        caseNumber: '',
        title: '',
        court: '',
        action: '',
        status: 'Ativo' as StatusOption,
        responsible: '',
        value: '',
        author: '',
        defendant: '',
        description: '',
        notes: '',
    });
    const [responsibleId, setResponsibleId] = useState<number | null>(user?.id ?? null);

    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        const loadContacts = async () => {
            setContactsLoading(true);
            setContactsError(null);
            try {
                const response = await api.get<Contact[]>('/contacts');
                if (!active) {
                    return;
                }
                setContacts(response.data);
            } catch (error) {
                if (!active) {
                    return;
                }
                console.error('Failed to load contacts', error);
                setContactsError('Não foi possível carregar os clientes existentes.');
            } finally {
                if (active) {
                    setContactsLoading(false);
                }
            }
        };

        loadContacts();
        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        setForm(prev => ({ ...prev, responsible: user?.name ?? prev.responsible }));
        setResponsibleId(user?.id ?? null);
    }, [user?.name, user?.id]);

    useEffect(() => {
        if (!contactQuery.trim()) {
            setSelectedContact(null);
        }
    }, [contactQuery]);

    const filteredContacts = useMemo(() => {
        const query = contactQuery.trim().toLowerCase();
        if (!query) {
            return contacts.slice(0, 5);
        }
        return contacts
            .filter(contact =>
                contact.name.toLowerCase().includes(query) ||
                (contact.cpf ?? '').toLowerCase().includes(query) ||
                contact.phone?.toLowerCase().includes(query)
            )
            .slice(0, 8);
    }, [contacts, contactQuery]);

    const insertMention = useCallback((value: string, alias: string) => {
        const regex = /@([\w._-]*)$/;
        if (regex.test(value)) {
            return value.replace(regex, `${alias} `);
        }

        const needsSpace = value !== '' && !value.endsWith(' ');
        return `${needsSpace ? value + ' ' : value}${alias} `;
    }, []);

    const descriptionMentionQuery = useMemo(() => {
        const match = form.description.match(/@([\w._-]*)$/);
        return match ? match[1].toLowerCase() : null;
    }, [form.description]);

    const notesMentionQuery = useMemo(() => {
        const match = form.notes.match(/@([\w._-]*)$/);
        return match ? match[1].toLowerCase() : null;
    }, [form.notes]);

    const handleSelectContact = (contact: Contact) => {
        setSelectedContact(contact);
        setContactQuery(contact.name);
        setShowNewClientForm(false);
        setNewClient({ name: '', cpf: '', phone: '' });
    };

    const handleToggleNewClient = () => {
        setShowNewClientForm(prev => {
            const next = !prev;
            if (next) {
                setSelectedContact(null);
                setContactQuery('');
            } else {
                setNewClient({ name: '', cpf: '', phone: '' });
            }
            return next;
        });
    };

    const handleNewClientChange = (field: keyof typeof newClient) => (event: React.ChangeEvent<HTMLInputElement>) => {
        setNewClient(prev => ({ ...prev, [field]: event.target.value }));
    };

    const handleFormChange = (field: keyof typeof form) => (
        event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
    ) => {
        const value = event.target.value;
        setForm(prev => ({ ...prev, [field]: value }));
    };

    const validateBeforeSubmit = () => {
        if (!form.caseNumber.trim()) {
            return 'Informe o número do processo.';
        }
        if (!form.title.trim()) {
            return 'Informe o título do processo.';
        }
        if (!form.court.trim()) {
            return 'Informe o juízo/foro responsável.';
        }
        if (!form.action.trim()) {
            return 'Informe a ação ou rito do processo.';
        }
        if (!responsibleId) {
            return 'Selecione um responsável pelo processo.';
        }
        if (!selectedContact && !showNewClientForm) {
            return 'Selecione um cliente existente ou cadastre um novo.';
        }
        if (showNewClientForm && !newClient.name.trim()) {
            return 'Informe o nome completo do novo cliente.';
        }
        return null;
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const validationError = validateBeforeSubmit();
        if (validationError) {
            setSubmitError(validationError);
            return;
        }

        setSubmitError(null);
        setSubmitting(true);

        try {
            const payload: Record<string, unknown> = {
                title: form.title.trim(),
                case_number: form.caseNumber.trim(),
                client: selectedContact?.name ?? newClient.name.trim(),
                contact_id: selectedContact?.id ?? null,
                court: form.court.trim(),
                action: form.action.trim(),
                status: form.status,
                last_update: new Date().toISOString(),
                parties: {
                    author: form.author.trim() || null,
                    defendant: form.defendant.trim() || null,
                },
                value: form.value ? Number(form.value.replace(/\./g, '').replace(',', '.')) : 0,
                created_date: new Date().toISOString().slice(0, 10),
                distributed_date: new Date().toISOString().slice(0, 10),
                responsible_user_id: responsibleId,
                description: form.description.trim() || null,
                internal_notes: form.notes.trim() || null,
            };

            if (showNewClientForm && newClient.name.trim()) {
                payload.new_contact = {
                    name: newClient.name.trim(),
                    cpf: newClient.cpf.trim() || null,
                    phone: newClient.phone.trim() || null,
                };
            }

            const response = await api.post('/cases', payload);
            navigate(`/app/processos/${response.data.id}`);
        } catch (error) {
            console.error('Failed to create case', error);
            const err = error as AxiosError<{ message?: string; errors?: Record<string, string[]> }>;
            if (err.response?.status === 422 && err.response.data?.errors) {
                const messages = Object.values(err.response.data.errors).flat();
                setSubmitError(messages[0] ?? 'Não foi possível salvar o processo.');
            } else if (err.response?.data?.message) {
                setSubmitError(err.response.data.message);
            } else {
                setSubmitError('Não foi possível salvar o processo.');
            }
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <ContentWrapper>
            <form onSubmit={handleSubmit} className="mx-auto max-w-4xl p-4">
                <h2 className="mb-6 text-2xl font-light text-gray-800 dark:text-gray-200">Adicionar processo</h2>

               <div className="space-y-4">
                    <FormRow>
                        <FormField label="Número do processo" required className="flex-1">
                            <div className="relative">
                                <Icons.Case className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                                <input
                                    type="text"
                                    value={form.caseNumber}
                                    onChange={handleFormChange('caseNumber')}
                                    placeholder="Digite o número completo do processo"
                                    className="w-full rounded-md border border-gray-300 pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                                />
                            </div>
                        </FormField>
                    </FormRow>

                    <FormField label="Cliente" required className="flex-1">
                        <div className="relative">
                            <Icons.Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                            <input
                                type="text"
                                value={contactQuery}
                                onChange={(event) => setContactQuery(event.target.value)}
                                placeholder="Digite o nome ou CPF do cliente"
                                className="w-full rounded-md border border-gray-300 pl-10 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                                autoComplete="off"
                            />
                            {contactQuery.trim() && filteredContacts.length > 0 && (
                                <ul className="absolute z-20 mt-1 max-h-48 w-full overflow-y-auto rounded-md border border-gray-200 bg-white shadow-lg dark:border-gray-600 dark:bg-gray-800">
                                    {filteredContacts.map(contact => (
                                        <li key={contact.id}>
                                            <button
                                                type="button"
                                                onClick={() => handleSelectContact(contact)}
                                                className="flex w-full flex-col items-start px-3 py-2 text-left text-sm hover:bg-gray-100 dark:hover:bg-gray-700"
                                            >
                                                <span className="font-medium text-gray-800 dark:text-gray-100">{contact.name}</span>
                                                <span className="text-xs text-gray-500 dark:text-gray-400">
                                                    {(contact.cpf ?? 'CPF não informado')} • {(contact.phone ?? 'Telefone não informado')}
                                                </span>
                                            </button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>
                        <div className="mt-2 flex flex-wrap items-center gap-3">
                            {selectedContact && (
                                <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 dark:bg-blue-900/30 dark:text-blue-200">
                                    {selectedContact.name}
                                    <button
                                        type="button"
                                        onClick={() => setSelectedContact(null)}
                                        className="ml-2 text-blue-500 hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-100"
                                    >
                                        <Icons.XCircle className="h-3 w-3" />
                                    </button>
                                </span>
                            )}
                            <Button
                                type="button"
                                variant="ghost"
                                onClick={handleToggleNewClient}
                                className="px-0 text-sm text-brand-blue hover:text-brand-blue/80"
                            >
                                {showNewClientForm ? 'Cancelar novo cliente' : 'Adicionar cliente'}
                            </Button>
                        </div>
                        {contactsLoading && <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Carregando clientes...</p>}
                        {contactsError && <p className="mt-2 text-xs text-red-500">{contactsError}</p>}
                    </FormField>

                    {showNewClientForm && (
                        <div className="grid gap-4 rounded-lg border border-dashed border-gray-300 bg-gray-50/60 p-4 dark:border-gray-600 dark:bg-gray-800/60 md:grid-cols-3">
                            <FormField label="Nome completo" required>
                                <input
                                    type="text"
                                    value={newClient.name}
                                    onChange={handleNewClientChange('name')}
                                    placeholder="Digite o nome completo"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                                />
                            </FormField>
                            <FormField label="CPF">
                                <input
                                    type="text"
                                    value={newClient.cpf}
                                    onChange={handleNewClientChange('cpf')}
                                    placeholder="Somente números"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                                />
                            </FormField>
                            <FormField label="Telefone">
                                <input
                                    type="text"
                                    value={newClient.phone}
                                    onChange={handleNewClientChange('phone')}
                                    placeholder="(00) 00000-0000"
                                    className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                                />
                            </FormField>
                        </div>
                    )}

                    <FormRow>
                        <FormField label="Título" required className="flex-1">
                            <input
                                type="text"
                                value={form.title}
                                onChange={handleFormChange('title')}
                                placeholder="Digite o título do processo"
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                            />
                        </FormField>
                    </FormRow>

                    <FormRow>
                        <FormField label="Juízo / Foro" required className="flex-1">
                            <input
                                type="text"
                                value={form.court}
                                onChange={handleFormChange('court')}
                                placeholder="Ex.: 1ª Vara Cível de Porto Alegre"
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                            />
                        </FormField>
                        <FormField label="Ação" required className="flex-1">
                            <input
                                type="text"
                                value={form.action}
                                onChange={handleFormChange('action')}
                                placeholder="Ex.: Ação de Cobrança"
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                            />
                        </FormField>
                    </FormRow>

                    <FormRow>
                        <FormField label="Situação" required className="flex-1">
                            <select
                                value={form.status}
                                onChange={handleFormChange('status')}
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                            >
                                {STATUS_OPTIONS.map(option => (
                                    <option key={option} value={option}>
                                        {option}
                                    </option>
                                ))}
                            </select>
                        </FormField>
                        <FormField label="Valor da causa" className="flex-1" hint="Informe somente números.">
                            <input
                                type="text"
                                inputMode="decimal"
                                value={form.value}
                                onChange={handleFormChange('value')}
                                placeholder="Ex.: 15000"
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                            />
                        </FormField>
                    </FormRow>

                    <FormRow>
                        <FormField label="Autor">
                            <input
                                type="text"
                                value={form.author}
                                onChange={handleFormChange('author')}
                                placeholder="Parte autora (opcional)"
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                            />
                        </FormField>
                        <FormField label="Réu">
                            <input
                                type="text"
                                value={form.defendant}
                                onChange={handleFormChange('defendant')}
                                placeholder="Parte ré (opcional)"
                                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                            />
                        </FormField>
                    </FormRow>

                    <FormRow>
                    <FormField label="Descrição" className="flex-1">
                        <textarea
                            rows={4}
                            value={form.description}
                            onChange={handleFormChange('description')}
                            placeholder="Anotações gerais sobre o processo (opcional)"
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                        />
                        <MentionHelper
                            users={users}
                            query={descriptionMentionQuery}
                            onInsert={(alias) => {
                                setForm(prev => ({
                                    ...prev,
                                    description: insertMention(prev.description, alias),
                                }));
                            }}
                        />
                    </FormField>
                </FormRow>

                <FormRow>
                    <FormField label="Observações internas" className="flex-1">
                        <textarea
                            rows={4}
                            value={form.notes}
                            onChange={handleFormChange('notes')}
                            placeholder="Notas privadas para a equipe (opcional)"
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
                        />
                        <MentionHelper
                            users={users}
                            query={notesMentionQuery}
                            onInsert={(alias) => {
                                setForm(prev => ({
                                    ...prev,
                                    notes: insertMention(prev.notes, alias),
                                }));
                            }}
                        />
                    </FormField>
                </FormRow>

                <FormRow>
                    <FormField label="Responsável" required className="flex-1">
                        <select
                            value={responsibleId !== null ? String(responsibleId) : ''}
                            onChange={(event) => {
                                const value = event.target.value;
                                const selected = users.find(u => String(u.id) === value);
                                setResponsibleId(value ? Number(value) : null);
                                if (selected) {
                                    setForm(prev => ({ ...prev, responsible: selected.name }));
                                }
                            }}
                            disabled={usersLoading}
                            className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue dark:border-gray-600 dark:bg-gray-700 dark:text-gray-200"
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
                    </FormField>
                </FormRow>

                    {submitError && <p className="text-sm text-red-500">{submitError}</p>}
                </div>

                <div className="mt-8 flex items-center justify-end border-t pt-4 dark:border-gray-600">
                    <Button variant="ghost" type="button" onClick={() => navigate(-1)} disabled={submitting}>
                        Cancelar
                    </Button>
                    <Button variant="primary" type="submit" className="ml-2 px-6 py-2" disabled={submitting}>
                        {submitting ? 'Salvando...' : 'SALVAR'}
                    </Button>
                </div>
            </form>
        </ContentWrapper>
    );
};

export default NewCaseForm;
