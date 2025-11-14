import React, { useState, useMemo, useEffect } from 'react';
import { Notification as NotificationType } from '../types';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Skeleton } from '../components/ui/Skeleton';
import api from '../lib/api';
import { useNavigate } from 'react-router-dom';

const NotificationSkeleton: React.FC = () => (
    <li className="flex items-center justify-between p-4">
        <div className="flex items-center space-x-3">
            <Skeleton className="w-10 h-10 rounded-full" />
            <div>
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-32 mt-2" />
            </div>
        </div>
        <Skeleton className="h-8 w-32" />
    </li>
);

const NotificationIcon = ({ type }: { type: NotificationType['type'] }) => {
    const configMap: Record<NotificationType['type'], { bg: string; icon: React.ReactElement }> = {
        processo: {
            bg: 'bg-blue-500',
            icon: <Icons.Processos className="w-5 h-5 text-white" />
        },
        tarefa: {
            bg: 'bg-yellow-500',
            icon: <Icons.Task className="w-5 h-5 text-white" />
        },
        documento: {
            bg: 'bg-green-500',
            icon: <Icons.FilePlus className="w-5 h-5 text-white" />
        },
        agenda: {
            bg: 'bg-red-500',
            icon: <Icons.Agenda className="w-5 h-5 text-white" />
        },
        contato: {
            bg: 'bg-brand-blue',
            icon: <Icons.Contact className="w-5 h-5 text-white" />
        },
        atendimento: {
            bg: 'bg-indigo-500',
            icon: <Icons.Atendimentos className="w-5 h-5 text-white" />
        },
    };
    const config = configMap[type];
    return <div className={cn("p-3 rounded-full", config.bg)}>{config.icon}</div>;
};

const Notifications: React.FC = () => {
    const [notifications, setNotifications] = useState<NotificationType[]>([]);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        let active = true;
        const fetchNotifications = async () => {
            setLoading(true);
            try {
                const response = await api.get<NotificationType[]>('/notifications');
                if (!active) {
                    return;
                }
                setNotifications(response.data);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch notifications', err);
                setError('Não foi possível carregar as notificações.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchNotifications();
        return () => {
            active = false;
        };
    }, []);

    const sortedNotifications = useMemo(() => {
        return [...notifications].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [notifications]);

    const filteredNotifications = useMemo(() => {
        if (filter === 'unread') {
            return sortedNotifications.filter(n => !n.read);
        }
        return sortedNotifications;
    }, [sortedNotifications, filter]);

    const handleToggleRead = async (id: string, read: boolean) => {
        try {
            await api.patch(`/notifications/${id}`, { read: !read });
            setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: !read } : n)));
        } catch (err) {
            console.error('Failed to update notification', err);
            setError('Não foi possível atualizar a notificação.');
        }
    };

    const handleMarkAllRead = async () => {
        try {
            await api.post('/notifications/mark-all-read');
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
        } catch (err) {
            console.error('Failed to mark notifications as read', err);
            setError('Não foi possível marcar todas as notificações como lidas.');
        }
    };

    const handleOpenNotification = async (notification: NotificationType) => {
        if (!notification.actionUrl) {
            return;
        }

        try {
            if (!notification.read) {
                await api.patch(`/notifications/${notification.id}`, { read: true });
                setNotifications(prev => prev.map(n => (n.id === notification.id ? { ...n, read: true } : n)));
            }
            navigate(notification.actionUrl);
        } catch (err) {
            console.error('Failed to open notification', err);
            setError('Não foi possível abrir a notificação.');
        }
    };

    const renderContent = () => {
        if (loading) {
            return (
                <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                    {Array.from({ length: 4 }).map((_, index) => (
                        <NotificationSkeleton key={index} />
                    ))}
                </ul>
            );
        }

        if (error) {
            return (
                <div className="text-center py-10 text-sm text-red-500">{error}</div>
            );
        }

        if (filteredNotifications.length === 0) {
            return (
                <div className="text-center py-16 text-gray-500 dark:text-gray-400">
                    <Icons.Alertas className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                    <h3 className="text-lg font-medium">Tudo em dia!</h3>
                    <p>Você não tem notificações {filter === 'unread' ? 'não lidas' : 'disponíveis'}.</p>
                </div>
            );
        }

        return (
            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                {filteredNotifications.map(n => (
                    <li
                        key={n.id}
                        className={cn(
                            'flex items-center justify-between p-4',
                            !n.read ? 'bg-blue-50 dark:bg-blue-900/20' : 'bg-white dark:bg-gray-800'
                        )}
                    >
                        <div className="flex items-center">
                            <NotificationIcon type={n.type} />
                            <div className="ml-4">
                                <p className="text-sm text-gray-800 dark:text-gray-200">
                                    {n.message} {n.relatedCase && <span className="font-semibold">{n.relatedCase}</span>}
                                </p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                    {new Date(n.timestamp).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}
                                </p>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            {n.actionUrl && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => handleOpenNotification(n)}
                                    className="flex items-center space-x-2 text-sm text-brand-blue"
                                >
                                    <Icons.ArrowLeft className="w-4 h-4 rotate-180" />
                                    <span>Ver detalhes</span>
                                </Button>
                            )}
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleToggleRead(n.id, n.read)}
                                className="flex items-center space-x-2 text-sm text-gray-600 dark:text-gray-300"
                            >
                                {n.read ? <Icons.EyeOff className="w-4 h-4" /> : <Icons.Eye className="w-4 h-4" />}
                                <span>{n.read ? 'Marcar como não lida' : 'Marcar como lida'}</span>
                            </Button>
                        </div>
                    </li>
                ))}
            </ul>
        );
    };

    return (
        <ContentWrapper>
            <div className="p-4">
                <div className="space-y-4">
                    <h2 className="heading-2">Todas as Notificações</h2>
                    <Card>
                        <CardHeader className="flex-row justify-between items-center">
                            <div className="flex space-x-1 bg-gray-100 dark:bg-gray-700 p-1 rounded-md">
                                {(['all', 'unread'] as const).map(f => (
                                    <button
                                        key={f}
                                        onClick={() => setFilter(f)}
                                        className={cn(
                                            'px-3 py-1 text-sm rounded-md capitalize',
                                            filter === f ? 'bg-white dark:bg-gray-800 shadow' : 'text-gray-600 dark:text-gray-300'
                                        )}
                                    >
                                        {f === 'all' ? 'Todas' : 'Não Lidas'}
                                    </button>
                                ))}
                            </div>
                            <Button variant="secondary" onClick={handleMarkAllRead} disabled={notifications.every(n => n.read)}>
                                Marcar todas como lidas
                            </Button>
                        </CardHeader>
                        <CardContent>{renderContent()}</CardContent>
                    </Card>
                </div>
            </div>
        </ContentWrapper>
    );
};

export default Notifications;
