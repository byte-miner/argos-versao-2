import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icons } from '../icons/Icons';
import { Notification } from '../../types';
import { cn } from '../../lib/utils';
import { useTheme } from '../ThemeProvider';
import api from '../../lib/api';
import { useAuth } from '../../hooks/useAuth';
import { Skeleton } from '../ui/Skeleton';
import NewTaskModal from '../modals/NewTaskModal';
import NewContactModal from '../modals/NewContactModal';
import NewAttendanceModal from '../modals/NewAttendanceModal';

const CommandPalette = ({
    onClose,
    onCreateTask,
    onCreateContact,
    onCreateAttendance,
}: {
    onClose: () => void;
    onCreateTask: () => void;
    onCreateContact: () => void;
    onCreateAttendance: () => void;
}) => {
    const navigate = useNavigate();
    const modalRef = useRef<HTMLDivElement>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const menuItems = [
        { label: 'Adicionar Processo', icon: Icons.Case, action: () => navigate('/app/processos/novo') },
        { label: 'Adicionar Tarefa', icon: Icons.Task, action: () => onCreateTask() },
        { label: 'Adicionar Contato', icon: Icons.Contact, action: () => onCreateContact() },
        { label: 'Adicionar Atendimento', icon: Icons.Atendimentos, action: () => onCreateAttendance() },
        { label: 'Adicionar Evento', icon: Icons.Event, action: () => navigate('/app/agenda') },
    ];

    const filteredItems = menuItems.filter(item => item.label.toLowerCase().includes(searchTerm.toLowerCase()));

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    const handleItemClick = (action: () => void) => {
        action();
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-40 dark:bg-opacity-60 z-50 flex justify-center pt-20 backdrop-blur-sm">
            <div ref={modalRef} className="w-full max-w-xl bg-white dark:bg-gray-800 rounded-lg shadow-2xl overflow-hidden animate-fade-in-down">
                <div className="flex items-center border-b dark:border-gray-700 p-3">
                    <Icons.Search className="w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        autoFocus
                        placeholder="Pesquisar ou iniciar uma ação..."
                        className="w-full bg-transparent border-0 pl-3 text-base text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-0"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="p-2">
                    <p className="px-2 py-1 text-xs font-semibold text-gray-500 dark:text-gray-400">AÇÕES RÁPIDAS</p>
                    <ul>
                        {filteredItems.length > 0 ? (
                            filteredItems.map((item, index) => (
                                <li key={index}>
                                    <button
                                        type="button"
                                        onClick={() => handleItemClick(item.action)}
                                        className="w-full flex items-center px-3 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
                                    >
                                        <item.icon className="w-5 h-5 mr-3 text-gray-500 dark:text-gray-400" />
                                        {item.label}
                                    </button>
                                </li>
                            ))
                        ) : (
                            <li className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">
                                Nenhuma ação encontrada.
                            </li>
                        )}
                    </ul>
                </div>
            </div>
            <style>{`
                @keyframes fade-in-down {
                    0% {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .animate-fade-in-down {
                    animation: fade-in-down 0.2s ease-out;
                }
            `}</style>
        </div>
    );
};

const NotificationIcon = ({ type }: { type: Notification['type'] }) => {
    const configMap: Record<Notification['type'], { bg: string; icon: React.ReactElement }> = {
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
    return <div className={cn("p-2 rounded-full", config.bg)}>{config.icon}</div>;
};

const NotificationsPanel = ({
    notifications,
    loading,
    error,
    onClose,
    onMarkAllRead,
    onViewAll,
    onNotificationClick,
}: {
    notifications: Notification[];
    loading: boolean;
    error: string | null;
    onClose: () => void;
    onMarkAllRead: () => void;
    onViewAll: () => void;
    onNotificationClick: (notification: Notification) => void;
}) => {
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);

    return (
        <div ref={panelRef} className="absolute top-14 right-0 w-80 md:w-96 bg-white dark:bg-gray-800 rounded-lg shadow-2xl border dark:border-gray-700 z-50 animate-fade-in-down">
            <div className="p-3 border-b dark:border-gray-700 flex justify-between items-center">
                <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">Notificações</h3>
                <button onClick={onMarkAllRead} className="text-xs text-brand-blue hover:underline">
                    Marcar todas como lidas
                </button>
            </div>
            <ul className="divide-y dark:divide-gray-700 max-h-96 overflow-y-auto">
                {loading ? (
                    Array.from({ length: 4 }).map((_, index) => (
                        <li key={index} className="p-3">
                            <div className="flex items-center space-x-3">
                                <Skeleton className="w-10 h-10 rounded-full" />
                                <div className="space-y-2 flex-1">
                                    <Skeleton className="h-4 w-48" />
                                    <Skeleton className="h-3 w-32" />
                                </div>
                            </div>
                        </li>
                    ))
                ) : error ? (
                    <li className="text-center text-sm text-red-500 p-4">{error}</li>
                ) : notifications.length > 0 ? (
                    notifications.map(n => (
                        <li key={n.id} className="w-full">
                            <button
                                onClick={() => onNotificationClick(n)}
                                className="w-full flex items-start p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700"
                            >
                                {!n.read && <div className="w-2 h-2 bg-brand-blue rounded-full mt-2.5 mr-3 flex-shrink-0"></div>}
                                <div className={cn('flex-shrink-0', n.read && 'ml-5')}>
                                    <NotificationIcon type={n.type} />
                                </div>
                                <div className="ml-3 flex-1">
                                    <p className="text-sm text-gray-700 dark:text-gray-300">
                                        {n.message} {n.relatedCase && <span className="font-semibold">{n.relatedCase}</span>}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                                        {new Date(n.timestamp).toLocaleString('pt-BR', {
                                            day: 'numeric',
                                            month: 'short',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </p>
                                    {n.actionUrl && (
                                        <span className="mt-1 inline-flex items-center text-xs font-medium text-brand-blue">
                                            Clique para ver detalhes
                                        </span>
                                    )}
                                </div>
                            </button>
                        </li>
                    ))
                ) : (
                    <li className="text-center text-sm text-gray-500 dark:text-gray-400 p-8">
                        <Icons.Alertas className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-2" />
                        Nenhuma notificação nova.
                    </li>
                )}
            </ul>
            <div className="p-2 border-t dark:border-gray-700 text-center">
                <button onClick={onViewAll} className="text-sm font-medium text-brand-blue hover:underline w-full p-1">
                    Ver todas as notificações
                </button>
            </div>
        </div>
    );
};

const UserMenu = ({ onClose }: { onClose: () => void }) => {
    const { setTheme } = useTheme();
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);

    return (
        <div ref={menuRef} className="absolute top-14 right-0 w-56 bg-white dark:bg-gray-800 rounded-md shadow-2xl border dark:border-gray-700 z-50 animate-fade-in-down p-2">
            <div className="px-2 py-1">
                <p className="text-sm font-semibold">Tema</p>
                <div className="mt-2 flex items-center justify-around bg-gray-100 dark:bg-gray-700 rounded-md p-1">
                    <button onClick={() => setTheme('light')} className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"><Icons.Sun className="w-5 h-5" /></button>
                    <button onClick={() => setTheme('dark')} className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"><Icons.Moon className="w-5 h-5" /></button>
                    <button onClick={() => setTheme('system')} className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600"><Icons.Laptop className="w-5 h-5" /></button>
                </div>
            </div>
        </div>
    );
};

const Topbar: React.FC = () => {
    const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
    const [isNewContactModalOpen, setIsNewContactModalOpen] = useState(false);
    const [isNewAttendanceModalOpen, setIsNewAttendanceModalOpen] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [loadingNotifications, setLoadingNotifications] = useState(true);
    const [notificationsError, setNotificationsError] = useState<string | null>(null);
    const notificationsContainerRef = useRef<HTMLDivElement>(null);
    const userMenuContainerRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user } = useAuth();

    const loadNotifications = useCallback(async (silent = false) => {
        if (!silent) {
            setLoadingNotifications(true);
        }

        try {
            const response = await api.get<Notification[]>('/notifications');
            setNotifications(response.data);
            setNotificationsError(null);
        } catch (err) {
            console.error('Failed to fetch notifications', err);
            setNotificationsError('Não foi possível carregar as notificações.');
        } finally {
            if (!silent) {
                setLoadingNotifications(false);
            }
        }
    }, []);

    useEffect(() => {
        loadNotifications();
    }, [loadNotifications]);

    useEffect(() => {
        const interval = setInterval(() => {
            loadNotifications(true);
        }, 10000);

        return () => clearInterval(interval);
    }, [loadNotifications]);

    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
                event.preventDefault();
                setIsCommandPaletteOpen(prev => !prev);
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (notificationsContainerRef.current && !notificationsContainerRef.current.contains(event.target as Node)) {
                setIsNotificationsOpen(false);
            }
            if (userMenuContainerRef.current && !userMenuContainerRef.current.contains(event.target as Node)) {
                setIsUserMenuOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const openNewTaskModal = () => {
        setIsNewTaskModalOpen(true);
        setIsCommandPaletteOpen(false);
    };

    const openNewContactModal = () => {
        setIsNewContactModalOpen(true);
        setIsCommandPaletteOpen(false);
    };

    const openNewAttendanceModal = () => {
        setIsNewAttendanceModalOpen(true);
        setIsCommandPaletteOpen(false);
    };

    const handleMarkAllRead = async () => {
        try {
            await api.post('/notifications/mark-all-read');
            setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            setNotificationsError(null);
        } catch (err) {
            console.error('Failed to mark notifications as read', err);
            setNotificationsError('Não foi possível marcar as notificações como lidas.');
        }
    };

    const handleMarkOneRead = async (id: string) => {
        const target = notifications.find(n => n.id === id);
        if (!target || target.read) {
            setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
            return;
        }

        try {
            await api.patch(`/notifications/${id}`, { read: true });
            setNotifications(prev => prev.map(n => (n.id === id ? { ...n, read: true } : n)));
            setNotificationsError(null);
        } catch (err) {
            console.error('Failed to update notification', err);
            setNotificationsError('Não foi possível atualizar a notificação.');
        }
    };

    const handleNotificationClick = async (notification: Notification) => {
        await handleMarkOneRead(notification.id);
        if (notification.actionUrl) {
            setIsNotificationsOpen(false);
            navigate(notification.actionUrl);
        }
    };

    const handleViewAll = () => {
        navigate('/app/notificacoes');
        setIsNotificationsOpen(false);
    };

    const unreadCount = notifications.filter(n => !n.read).length;
    const sortedNotifications = notifications.slice().sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    return (
        <>
            <header className="h-16 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between px-6 shrink-0">
                <button
                    onClick={() => setIsCommandPaletteOpen(true)}
                    className="relative w-full max-w-sm text-left px-3 py-2 bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md flex items-center justify-between transition-colors hover:border-brand-blue/50"
                >
                    <div className="flex items-center">
                        <Icons.Search className="w-4 h-4 text-gray-400" />
                        <span className="ml-2 text-sm text-gray-500 dark:text-gray-400">Pesquisar ou iniciar uma ação...</span>
                    </div>
                    <kbd className="ml-4 font-sans text-xs font-semibold text-gray-400 border bg-white dark:bg-gray-600 dark:border-gray-500 border-gray-300 rounded px-1.5 py-0.5 hidden sm:inline-block">
                        Ctrl K
                    </kbd>
                </button>
                <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                        <button
                            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400"
                            onClick={openNewTaskModal}
                        >
                            <Icons.Plus className="w-5 h-5" />
                        </button>
                        <div ref={notificationsContainerRef} className="relative">
                            <button
                                onClick={() => setIsNotificationsOpen(prev => !prev)}
                                className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400"
                            >
                                <Icons.Alertas className="w-5 h-5" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-1 right-1 block h-2.5 w-2.5 rounded-full bg-brand-red ring-2 ring-white" />
                                )}
                            </button>
                            {isNotificationsOpen && (
                                <NotificationsPanel
                                    notifications={sortedNotifications}
                                    loading={loadingNotifications}
                                    error={notificationsError}
                                    onClose={() => setIsNotificationsOpen(false)}
                                    onMarkAllRead={handleMarkAllRead}
                                    onViewAll={handleViewAll}
                                    onNotificationClick={handleNotificationClick}
                                />
                            )}
                        </div>
                        <button className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400">
                            <Icons.Settings className="w-5 h-5" />
                        </button>
                    </div>
                    <div className="h-8 w-px bg-gray-200 dark:bg-gray-700"></div>
                    <div ref={userMenuContainerRef} className="relative">
                        <button onClick={() => setIsUserMenuOpen(prev => !prev)} className="flex items-center space-x-2 cursor-pointer">
                            <span className="text-sm font-medium">{user?.name ?? 'Usuário'}</span>
                            <Icons.ChevronDown className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                        </button>
                        {isUserMenuOpen && <UserMenu onClose={() => setIsUserMenuOpen(false)} />}
                    </div>
                </div>
            </header>
            {isCommandPaletteOpen && (
                    <CommandPalette
                        onClose={() => setIsCommandPaletteOpen(false)}
                        onCreateTask={openNewTaskModal}
                        onCreateContact={openNewContactModal}
                        onCreateAttendance={openNewAttendanceModal}
                    />
            )}
            <NewTaskModal
                open={isNewTaskModalOpen}
                onClose={() => setIsNewTaskModalOpen(false)}
            />
            <NewContactModal
                open={isNewContactModalOpen}
                onClose={() => setIsNewContactModalOpen(false)}
            />
            <NewAttendanceModal
                open={isNewAttendanceModalOpen}
                onClose={() => setIsNewAttendanceModalOpen(false)}
                onCreated={() => {
                    setIsNewAttendanceModalOpen(false);
                    navigate('/app/atendimentos');
                }}
            />
        </>
    );
};

export default Topbar;
