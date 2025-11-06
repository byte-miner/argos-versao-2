import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import api from '../lib/api';
import { Contact, Atendimento } from '../types';
import { formatDate } from '../lib/utils';
import NewAttendanceModal from '../components/modals/NewAttendanceModal';
import NewTaskModal from '../components/modals/NewTaskModal';
import { cn } from '../lib/utils';
import CommentsSection from '../components/comments/CommentsSection';

const STATUS_COLORS: Record<Atendimento['status'], string> = {
    'Em andamento': 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-200',
    'Concluído': 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-200',
    'Cancelado': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-200',
};

const ContactDetail: React.FC = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [contact, setContact] = useState<Contact | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [attendanceModalOpen, setAttendanceModalOpen] = useState(false);
    const [taskModalOpen, setTaskModalOpen] = useState(false);

    const fetchContact = useCallback(async () => {
        if (!id) {
            return;
        }

        setLoading(true);
        try {
            const response = await api.get<Contact>(`/contacts/${id}`);
            setContact(response.data);
            setError(null);
        } catch (err) {
            console.error('Failed to load contact detail', err);
            setError('Não foi possível carregar os dados do contato.');
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        fetchContact();
    }, [fetchContact]);

    const attendimentos = useMemo(() => contact?.attendimentos ?? [], [contact]);
    const tasks = useMemo(() => contact?.tasks ?? [], [contact]);

    const renderSkeleton = () => (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2 space-y-4">
                <Card><CardContent className="space-y-3 p-6"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-4 w-1/3" /><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-full" /></CardContent></Card>
                <Card><CardContent className="space-y-2 p-6"><Skeleton className="h-5 w-1/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-3/4" /></CardContent></Card>
            </div>
            <div className="space-y-4">
                <Card><CardContent className="space-y-2 p-6"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-4 w-2/3" /></CardContent></Card>
                <Card><CardContent className="space-y-2 p-6"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-1/2" /></CardContent></Card>
            </div>
        </div>
    );

    return (
        <ContentWrapper>
            <div className="p-6 space-y-6">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <button
                            type="button"
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center text-sm text-brand-blue hover:text-brand-blue/90"
                        >
                            <Icons.ArrowLeft className="w-4 h-4 mr-2" /> Voltar
                        </button>
                        <h1 className="text-2xl font-light text-gray-800 dark:text-gray-200">Detalhes do contato</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">Visualize dados, atendimentos e tarefas vinculadas a este contato.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => setAttendanceModalOpen(true)} disabled={!contact}>
                            <Icons.Atendimentos className="w-4 h-4 mr-2" /> Novo atendimento
                        </Button>
                        <Button variant="primary" size="sm" onClick={() => setTaskModalOpen(true)} disabled={!contact}>
                            <Icons.Plus className="w-4 h-4 mr-2" /> Nova tarefa
                        </Button>
                    </div>
                </div>

                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                        {error}
                    </div>
                )}

                {loading || !contact ? (
                    renderSkeleton()
                ) : (
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="space-y-6 lg:col-span-2">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Informações principais</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3 text-sm text-gray-600 dark:text-gray-300">
                                    <div>
                                        <p className="text-xl font-semibold text-gray-900 dark:text-gray-100">{contact.name}</p>
                                        <p className="text-xs uppercase tracking-wide text-gray-400 dark:text-gray-500 mt-1">{contact.type}</p>
                                    </div>
                                    <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                                        <p><span className="font-medium">E-mail:</span> {contact.email ?? 'Não informado'}</p>
                                        <p><span className="font-medium">Telefone:</span> {contact.phone ?? 'Não informado'}</p>
                                        <p><span className="font-medium">CPF/CNPJ:</span> {contact.cpf ?? 'Não informado'}</p>
                                        <p><span className="font-medium">Responsável:</span> {contact.responsible ?? 'Não informado'}</p>
                                        <p><span className="font-medium">Profissão:</span> {contact.profession ?? 'Não informado'}</p>
                                        <p><span className="font-medium">Estado civil:</span> {contact.civilStatus ?? 'Não informado'}</p>
                                    </div>
                                    {contact.tags.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {contact.tags.map(tag => (
                                                <span key={tag} className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-1 text-xs font-medium text-purple-700 dark:bg-purple-900/40 dark:text-purple-200">
                                                    {tag}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex items-center justify-between">
                                    <CardTitle>Atendimentos</CardTitle>
                                    <Button variant="ghost" size="sm" onClick={() => setAttendanceModalOpen(true)}>
                                        <Icons.Plus className="w-4 h-4 mr-2" /> Novo
                                    </Button>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {attendimentos.length === 0 ? (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Nenhum atendimento registrado para este contato.</p>
                                    ) : (
                                        <ul className="space-y-3">
                                            {attendimentos.map(item => (
                                                <li key={item.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div>
                                                            <Link to={`/app/atendimentos/${item.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                                {item.title}
                                                            </Link>
                                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                                <span className="inline-flex rounded-full px-2.5 py-1 font-medium bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300">{item.channel}</span>
                                                                <span>{formatDate(item.startDate)}</span>
                                                                <span>{item.responsible}</span>
                                                                <span className={cn('inline-flex rounded-full px-2.5 py-1 font-medium', STATUS_COLORS[item.status])}>{item.status}</span>
                                                            </div>
                                                        </div>
                                                        <Link to={`/app/atendimentos/${item.id}`} className="text-xs font-medium text-brand-blue hover:underline">
                                                            Ver detalhes
                                                        </Link>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader className="flex items-center justify-between">
                                    <CardTitle>Tarefas recentes</CardTitle>
                                    <Button variant="ghost" size="sm" onClick={() => setTaskModalOpen(true)}>
                                        <Icons.Plus className="w-4 h-4 mr-2" /> Nova tarefa
                                    </Button>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    {tasks.length === 0 ? (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma tarefa vinculada diretamente a este contato.</p>
                                    ) : (
                                        <ul className="space-y-3">
                                            {tasks.map(task => (
                                                <li key={task.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div>
                                                            <Link to={`/app/tarefas/${task.id}`} className="text-sm font-semibold text-brand-blue hover:underline">
                                                                {task.title}
                                                            </Link>
                                                            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                                                                <span>{task.assignee}</span>
                                                                {task.dueDate && <span>Vence em {formatDate(task.dueDate)}</span>}
                                                                <span className="inline-flex rounded-full bg-gray-100 px-2.5 py-1 font-medium text-gray-600 dark:bg-gray-800 dark:text-gray-300">{task.status}</span>
                                                            </div>
                                                        </div>
                                                        <Link to={`/app/tarefas/${task.id}`} className="text-xs font-medium text-brand-blue hover:underline">
                                                            Ver detalhes
                                                        </Link>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                        <div className="space-y-6">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Anotações</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {contact.notes && contact.notes.length > 0 ? (
                                        contact.notes.map(note => (
                                            <div key={note.id} className="rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                                                <p className="text-sm text-gray-700 dark:text-gray-200">{note.content}</p>
                                                <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                                                    {note.author && <span className="mr-2">{note.author}</span>}
                                                    {note.createdAt && <span>{new Date(note.createdAt).toLocaleString('pt-BR')}</span>}
                                                </div>
                                            </div>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500 dark:text-gray-400">Nenhuma anotação registrada para este contato.</p>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                )}

                {contact && id && (
                    <Card>
                        <CardHeader>
                            <CardTitle>Comentários e histórico</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <CommentsSection resource="contacts" resourceId={id} />
                        </CardContent>
                    </Card>
                )}

                {contact && (
                    <>
                        <NewAttendanceModal
                            open={attendanceModalOpen}
                            onClose={() => setAttendanceModalOpen(false)}
                            onCreated={() => {
                                setAttendanceModalOpen(false);
                                fetchContact();
                            }}
                            defaultContactId={contact.id}
                        />
                        <NewTaskModal
                            open={taskModalOpen}
                            onClose={() => setTaskModalOpen(false)}
                            onCreated={() => {
                                setTaskModalOpen(false);
                                fetchContact();
                            }}
                            defaultLink={{
                                id: contact.id,
                                type: 'contact',
                                label: contact.name,
                                description: contact.email ?? contact.phone ?? undefined,
                            }}
                            fixedContactId={contact.id}
                        />
                    </>
                )}
            </div>
        </ContentWrapper>
    );
};

export default ContactDetail;
