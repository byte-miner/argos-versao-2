import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/Card';
import { Icons } from '../icons/Icons';
import { Skeleton } from '../ui/Skeleton';
import api from '../../lib/api';
import { Contact } from '../../types';

type ContactInsightCardProps = {
    contactId?: string | null;
    initialContact?: Partial<Contact> | null;
    title?: string;
};

const formatValue = (value?: string | null) => value && value.trim().length > 0 ? value : '—';

const ContactInsightCard: React.FC<ContactInsightCardProps> = ({ contactId, initialContact, title = 'Cliente relacionado' }) => {
    const [contact, setContact] = useState<Contact | null>(initialContact as Contact | null);
    const [loading, setLoading] = useState(!contact && Boolean(contactId));
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!contactId || (contact && contact.id === contactId)) {
            return;
        }

        let active = true;
        setLoading(true);
        setError(null);

        api.get<Contact>(`/contacts/${contactId}`)
            .then(response => {
                if (!active) {
                    return;
                }
                setContact(response.data);
            })
            .catch(err => {
                if (!active) {
                    return;
                }
                console.error('Failed to load contact insight', err);
                setError('Não foi possível carregar os dados do cliente.');
            })
            .finally(() => {
                if (active) {
                    setLoading(false);
                }
            });

        return () => {
            active = false;
        };
    }, [contactId, contact]);

    if (!contactId && !contact) {
        return null;
    }

    return (
        <Card>
            <CardHeader className="flex items-center justify-between gap-2 py-3">
                <div>
                    <CardTitle className="text-base font-semibold">{title}</CardTitle>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Informações básicas do cliente vinculado.</p>
                </div>
                {contactId && (
                    <Link
                        to={`/app/contatos/${contactId}`}
                        className="inline-flex items-center rounded-full border border-brand-blue/30 px-3 py-1 text-xs font-semibold text-brand-blue transition hover:border-brand-blue hover:text-brand-blue/80 dark:border-blue-500/40 dark:text-blue-200"
                    >
                        Ver cliente
                    </Link>
                )}
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
                {loading ? (
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-1/2" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-1/3" />
                    </div>
                ) : error ? (
                    <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-amber-700 dark:border-amber-500/40 dark:bg-amber-900/30 dark:text-amber-100">
                        {error}
                    </p>
                ) : (
                    <>
                        <div className="flex items-center gap-3">
                            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-200">
                                <Icons.Contact className="h-5 w-5" />
                            </span>
                            <div className="min-w-0">
                                <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{formatValue(contact?.name)}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{contact?.type ?? 'Contato'}</p>
                            </div>
                        </div>
                        <dl className="space-y-2 text-xs">
                            <div className="flex items-center justify-between">
                                <span className="uppercase tracking-wide text-gray-500">CPF/CNPJ</span>
                                <span className="font-medium text-gray-800 dark:text-gray-100">{formatValue(contact?.cpf)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="uppercase tracking-wide text-gray-500">Telefone</span>
                                <span className="font-medium text-gray-800 dark:text-gray-100">{formatValue(contact?.phone)}</span>
                            </div>
                            <div className="flex items-center justify-between">
                                <span className="uppercase tracking-wide text-gray-500">E-mail</span>
                                <span className="font-medium text-gray-800 dark:text-gray-100">{formatValue(contact?.email)}</span>
                            </div>
                        </dl>
                    </>
                )}
            </CardContent>
        </Card>
    );
};

export default ContactInsightCard;
