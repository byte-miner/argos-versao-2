import React, { useState, useMemo } from 'react';
import { useMockData } from '../hooks/useMockData';
import { Notification as NotificationType } from '../types';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { cn } from '../lib/utils';

// Helper component to avoid modifying other files
const NotificationIcon = ({ type }: { type: NotificationType['type'] }) => {
    const iconMap: Record<NotificationType['type'], React.ReactElement> = {
        processo: <Icons.Processos className="w-5 h-5 text-blue-500" />,
        tarefa: <Icons.Task className="w-5 h-5 text-yellow-500" />,
        documento: <Icons.FilePlus className="w-5 h-5 text-green-500" />,
        agenda: <Icons.Agenda className="w-5 h-5 text-red-500" />,
    };
    return <div className="p-3 bg-gray-100 rounded-full">{iconMap[type]}</div>;
};

const Notifications: React.FC = () => {
    const { notifications: initialNotifications } = useMockData();
    const [notifications, setNotifications] = useState<NotificationType[]>(initialNotifications);
    const [filter, setFilter] = useState<'all' | 'unread'>('all');

    const sortedNotifications = useMemo(() => {
        return [...notifications].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
    }, [notifications]);

    const filteredNotifications = useMemo(() => {
        if (filter === 'unread') {
            return sortedNotifications.filter(n => !n.read);
        }
        return sortedNotifications;
    }, [sortedNotifications, filter]);

    const handleToggleRead = (id: string) => {
        setNotifications(prev =>
            prev.map(n => (n.id === id ? { ...n, read: !n.read } : n))
        );
    };

    const handleMarkAllRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    };
    
    return (
        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
            <div className="space-y-6">
                <h2 className="text-2xl font-light text-gray-800">Todas as Notificações</h2>
                <Card>
                    <CardHeader className="flex-row justify-between items-center">
                        <div className="flex space-x-1 bg-gray-100 p-1 rounded-md">
                            {(['all', 'unread'] as const).map(f => (
                                <button key={f} onClick={() => setFilter(f)}
                                    className={cn('px-3 py-1 text-sm rounded-md capitalize', filter === f ? 'bg-white shadow' : 'text-gray-600')}>
                                    {f === 'all' ? 'Todas' : 'Não Lidas'}
                                </button>
                            ))}
                        </div>
                        <Button variant="secondary" onClick={handleMarkAllRead}>Marcar todas como lidas</Button>
                    </CardHeader>
                    <CardContent>
                        {filteredNotifications.length > 0 ? (
                             <ul className="divide-y divide-gray-200">
                                {filteredNotifications.map(n => (
                                    <li key={n.id} className={cn("flex items-center justify-between p-4", !n.read ? "bg-blue-50" : "bg-white")}>
                                        <div className="flex items-center">
                                            <NotificationIcon type={n.type} />
                                            <div className="ml-4">
                                                <p className="text-sm text-gray-800">{n.message} <span className="font-semibold">{n.relatedCase}</span></p>
                                                <p className="text-xs text-gray-500 mt-1">{new Date(n.timestamp).toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}</p>
                                            </div>
                                        </div>
                                        <Button variant="ghost" size="sm" onClick={() => handleToggleRead(n.id)} className="flex items-center space-x-2 text-sm">
                                            {n.read ? <Icons.EyeOff className="w-4 h-4"/> : <Icons.Eye className="w-4 h-4"/>}
                                            <span>{n.read ? 'Marcar como não lida' : 'Marcar como lida'}</span>
                                        </Button>
                                    </li>
                                ))}
                            </ul>
                        ) : (
                            <div className="text-center py-16 text-gray-500">
                                <Icons.Alertas className="w-12 h-12 mx-auto mb-4 text-gray-300"/>
                                <h3 className="text-lg font-medium">Tudo em dia!</h3>
                                <p>Você não tem notificações não lidas.</p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </div>
    );
};

export default Notifications;