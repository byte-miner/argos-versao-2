import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../ui/Card';
import { Icons } from '../icons/Icons';
import { Skeleton } from '../ui/Skeleton';
import api from '../../lib/api';
import { Contact } from '../../types';

type ContactInsightCardProps = {
    contactId?: string | null;
    initialContact?: Partial<Contact> | null;
};

const formatValue = (value?: string | null) => value && value.trim().length > 0 ? value : '—';

const ContactInsightCard: React.FC<ContactInsightCardProps> = ({ contactId, initialContact }) => {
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

    const contactLinkId = contact?.id ?? contactId ?? null;

    return (
        <Card className="border border-gray-200 bg-[#f9fafc] shadow-sm dark:border-gray-700 dark:bg-gray-900/70">
            <CardContent className="space-y-4 px-4 py-4 text-sm text-gray-600 dark:text-gray-300">
                {loading ? (
                    <div className="space-y-3">
                        <Skeleton className="h-4 w-3/4" />
                        <Skeleton className="h-4 w-2/3" />
                        <Skeleton className="h-4 w-1/2" />
                    </div>
                ) : error ? (
                    <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-amber-700 dark:border-amber-500/40 dark:bg-amber-900/30 dark:text-amber-100">
                        {error}
                    </p>
                ) : (
                    <>
                        <div className="flex items-center gap-3">
                            <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-900/40 dark:text-blue-200">
                                <Icons.Contact className="h-5 w-5" />
                            </span>
                            <div className="min-w-0">
                                {contactLinkId ? (
                                    <Link
                                        to={`/app/contatos/${contactLinkId}`}
                                        className="block font-semibold text-gray-900 transition-colors hover:text-brand-blue dark:text-gray-100"
                                    >
                                        <span className="truncate">{formatValue(contact?.name)}</span>
                                    </Link>
                                ) : (
                                    <p className="font-semibold text-gray-900 dark:text-gray-100 truncate">{formatValue(contact?.name)}</p>
                                )}
                                <p className="text-xs uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                    {contact?.type ?? 'Contato'}
                                </p>
                            </div>
                        </div>
                        <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2 text-xs uppercase tracking-[0.2em] text-gray-500 dark:border-gray-800 dark:bg-gray-900/40 dark:text-gray-400">
                            Telefone
                            <p className="mt-2 text-base font-semibold normal-case tracking-normal text-gray-900 dark:text-gray-100">
                                {formatValue(contact?.phone)}
                            </p>
                        </div>
                    </>
                )}
            </CardContent>
        </Card>
    );
};

export default ContactInsightCard;
