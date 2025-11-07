
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Icons } from '../icons/Icons';
import { cn } from '../../lib/utils';
import { Notification } from '../../types';
import { useTheme } from '../ThemeProvider';
import { useAuth } from '../../hooks/useAuth';
import api from '../../lib/api';
import NewTaskModal from '../modals/NewTaskModal';
import NewContactModal from '../modals/NewContactModal';
import NewAttendanceModal from '../modals/NewAttendanceModal';
import { formatDateTime, formatRelativeTime } from '../../lib/datetime';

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
    
    const filteredItems = menuItems.filter(item => 
        item.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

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
        <div className="fixed inset-0 z-50 flex justify-center bg-slate-900/40 backdrop-blur-sm">
            <div
                ref={modalRef}
                className="mt-24 w-full max-w-2xl rounded-2xl border border-white/40 bg-white/85 shadow-2xl shadow-gray-200/60 backdrop-blur-md dark:border-gray-700/60 dark:bg-gray-900/85 animate-fade-in-down"
            >
                <div className="flex items-center gap-3 border-b border-white/70 px-4 py-3 dark:border-gray-700/70">
                    <div className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-brand-blue/10 text-brand-blue dark:bg-blue-500/10 dark:text-blue-300">
                        <Icons.Search className="h-5 w-5" />
                    </div>
                    <input
                        type="text"
                        autoFocus
                        placeholder="Pesquisar ou iniciar uma ação..."
                        className="w-full border-0 bg-transparent text-base text-brand-ink placeholder:text-gray-400 focus:outline-none dark:text-gray-100"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                    <kbd className="hidden rounded-md bg-gray-100 px-2 py-1 text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:bg-gray-800 dark:text-gray-400 sm:block">
                        Esc
                    </kbd>
                </div>
                <div className="space-y-2 px-3 py-3">
                    <div className="flex items-center justify-between px-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500">
                            Ações rápidas
                        </p>
                        <span className="text-[11px] text-gray-400 dark:text-gray-500">Digite para filtrar</span>
                    </div>
                    <ul className="space-y-1">
                        {filteredItems.length > 0 ? (
                            filteredItems.map((item, index) => (
                                <li key={index}>
                                    <button
                                        type="button"
                                        onClick={() => handleItemClick(item.action)}
                                        className="group flex w-full items-center gap-3 rounded-xl border border-transparent bg-white/70 px-3 py-2 text-sm text-brand-ink transition-all hover:-translate-y-0.5 hover:border-brand-blue/30 hover:bg-brand-blue/10 dark:bg-gray-900/60 dark:text-gray-100 dark:hover:border-blue-400/30 dark:hover:bg-blue-500/10"
                                    >
                                        <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-blue/10 text-brand-blue dark:bg-blue-500/20 dark:text-blue-200">
                                            <item.icon className="h-4 w-4" />
                                        </span>
                                        <span className="flex-1 text-left font-medium">{item.label}</span>
                                        <Icons.ChevronsRight className="h-4 w-4 text-gray-400 transition-colors group-hover:text-brand-blue dark:group-hover:text-blue-200" />
                                    </button>
                                </li>
                            ))
                        ) : (
                            <li className="rounded-xl border border-dashed border-gray-300 px-3 py-5 text-center text-sm text-gray-500 dark:border-gray-600 dark:text-gray-400">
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
    const iconMap: Record<Notification['type'], React.ReactElement> = {
        processo: <Icons.Processos className="w-5 h-5 text-blue-500" />,
        tarefa: <Icons.Task className="w-5 h-5 text-yellow-500" />,
        documento: <Icons.FilePlus className="w-5 h-5 text-green-500" />,
        agenda: <Icons.Agenda className="w-5 h-5 text-red-500" />,
        contato: <Icons.Contact className="w-5 h-5 text-purple-500" />,
        atendimento: <Icons.Atendimentos className="w-5 h-5 text-indigo-500" />,
    };
    return <div className="p-2 bg-gray-100 dark:bg-gray-700 rounded-full">{iconMap[type]}</div>;
};

const NotificationsPanel = ({
    notifications,
    onClose,
    onMarkAllRead,
    onViewAll,
    onNotificationClick,
}: {
    notifications: Notification[];
    onClose: () => void;
    onMarkAllRead: () => void;
    onViewAll: () => void;
    onNotificationClick: (notification: Notification) => void;
}) => {
    const panelRef = useRef<HTMLDivElement>(null);
    const [view, setView] = React.useState<'all' | 'unread'>('all');
    const unreadCount = React.useMemo(
        () => notifications.filter(notification => !notification.read).length,
        [notifications]
    );
    const visibleNotifications = React.useMemo(
        () => (view === 'all' ? notifications : notifications.filter(notification => !notification.read)),
        [notifications, view]
    );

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
        <div
            ref={panelRef}
            className="absolute top-0 left-full ml-2 w-80 md:w-[26rem] rounded-xl border border-gray-200 bg-white/95 shadow-2xl backdrop-blur-sm dark:border-gray-700 dark:bg-gray-800 z-50 animate-fade-in-down"
        >
            <div className="border-b border-gray-200 px-4 py-3 dark:border-gray-700">
                <div className="flex items-start justify-between gap-2">
                    <div>
                        <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100">Notificações</h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Atualizadas automaticamente a cada 10 segundos.
                        </p>
                    </div>
                    <button
                        onClick={onMarkAllRead}
                        disabled={unreadCount === 0}
                        className={cn(
                            'text-xs font-medium transition-colors',
                            unreadCount === 0
                                ? 'cursor-not-allowed text-gray-400 dark:text-gray-500'
                                : 'text-brand-blue hover:text-brand-blue/80'
                        )}
                    >
                        Marcar todas lidas
                    </button>
                </div>
                <div className="mt-3 flex items-center gap-2">
                    {([
                        { key: 'all' as const, label: 'Todas' },
                        { key: 'unread' as const, label: `Não lidas (${unreadCount})` },
                    ]).map(option => (
                        <button
                            key={option.key}
                            type="button"
                            onClick={() => setView(option.key)}
                            disabled={option.key === 'unread' && unreadCount === 0}
                            className={cn(
                                'rounded-full px-3 py-1 text-xs font-semibold transition-colors',
                                view === option.key
                                    ? 'bg-brand-blue text-white hover:bg-brand-blue/90'
                                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600',
                                option.key === 'unread' && unreadCount === 0 && 'opacity-60'
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </div>

            <div className="max-h-96 space-y-2 overflow-y-auto px-3 py-3">
                {visibleNotifications.length > 0 ? (
                    visibleNotifications.map(notification => {
                        const relativeTime = formatRelativeTime(notification.timestamp);
                        const absoluteTime = formatDateTime(notification.timestamp);

                        return (
                            <button
                                key={notification.id}
                                type="button"
                                onClick={() => onNotificationClick(notification)}
                                className={cn(
                                    'flex w-full items-start gap-3 rounded-lg border px-3 py-3 text-left transition-shadow',
                                    notification.read
                                        ? 'border-gray-200 hover:border-brand-blue/40 hover:shadow-sm dark:border-gray-700 dark:hover:border-blue-400/40'
                                        : 'border-brand-blue/30 bg-blue-50/60 shadow-sm hover:border-brand-blue/60 hover:shadow dark:border-blue-500/40 dark:bg-blue-900/30'
                                )}
                                title={absoluteTime}
                            >
                                <div className="mt-0.5 flex-shrink-0">
                                    <NotificationIcon type={notification.type} />
                                </div>
                                <div className="flex-1 space-y-1">
                                    <p className="text-sm font-medium text-gray-800 dark:text-gray-100">
                                        {notification.message}{' '}
                                        {notification.relatedCase && (
                                            <span className="font-semibold text-brand-blue dark:text-blue-300">
                                                {notification.relatedCase}
                                            </span>
                                        )}
                                    </p>
                                    <p className="text-xs text-gray-500 dark:text-gray-400">{relativeTime}</p>
                                    {notification.actionUrl && (
                                        <span className="inline-flex items-center text-xs font-medium text-brand-blue dark:text-blue-300">
                                            Clique para abrir detalhes
                                            <Icons.ChevronsRight className="ml-1 h-3 w-3" />
                                        </span>
                                    )}
                                </div>
                                {!notification.read && <span className="mt-1 h-2 w-2 rounded-full bg-brand-blue" />}
                            </button>
                        );
                    })
                ) : (
                    <div className="rounded-lg border border-dashed border-gray-300 px-4 py-10 text-center text-sm text-gray-500 dark:border-gray-600 dark:text-gray-400">
                        <Icons.Alertas className="mx-auto mb-2 h-7 w-7 text-gray-300 dark:text-gray-600" />
                        {view === 'unread'
                            ? 'Você está em dia! Nenhuma notificação pendente.'
                            : 'Nenhuma notificação encontrada.'}
                    </div>
                )}
            </div>

            <div className="border-t border-gray-200 px-3 py-2 text-center dark:border-gray-700">
                <button
                    type="button"
                    onClick={onViewAll}
                    className="inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-semibold text-brand-blue transition-colors hover:text-brand-blue/80"
                >
                    Ver todas as notificações
                </button>
            </div>
        </div>
    );
};

const UserMenu = ({
    onClose,
    onOpenSettings,
    onOpenAudit,
    canAccessSettings,
    canAccessAudit,
}: {
    onClose: () => void;
    onOpenSettings: () => void;
    onOpenAudit: () => void;
    canAccessSettings: boolean;
    canAccessAudit: boolean;
}) => {
    const { setTheme } = useTheme();
    const { logout } = useAuth();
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
        <div ref={menuRef} className="absolute bottom-full mb-2 left-0 w-full bg-white dark:bg-gray-800 rounded-md shadow-2xl border dark:border-gray-700 z-50 animate-fade-in-down p-2">
            <div className="px-2 py-1 mb-2 border-b dark:border-gray-700">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">Tema</p>
                <div className="mt-2 flex items-center justify-around bg-gray-100 dark:bg-gray-700 rounded-md p-1">
                    <button onClick={() => setTheme('light')} className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"><Icons.Sun className="w-5 h-5"/></button>
                    <button onClick={() => setTheme('dark')} className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"><Icons.Moon className="w-5 h-5"/></button>
                    <button onClick={() => setTheme('system')} className="p-1 rounded-md hover:bg-gray-200 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"><Icons.Laptop className="w-5 h-5"/></button>
                </div>
            </div>
            {canAccessSettings && (
                <button
                    onClick={() => {
                        onOpenSettings();
                        onClose();
                    }}
                    className="w-full text-left px-2 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                >
                    <Icons.Settings className="w-4 h-4" />
                    Configurações
                </button>
            )}
            {canAccessAudit && (
                <button
                    onClick={() => {
                        onOpenAudit();
                        onClose();
                    }}
                    className="w-full text-left px-2 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                >
                    <Icons.FolderSearch className="w-4 h-4" />
                    Auditoria
                </button>
            )}
            <button onClick={logout} className="w-full text-left px-2 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md">
                Sair
            </button>
        </div>
    );
};

const navGroups = [
  {
    title: 'Home',
    items: [
      { path: '/app', label: 'Área de trabalho', icon: Icons.Dashboard },
      { path: '/app/tarefas', label: 'Minhas tarefas', icon: Icons.Task },
    ]
  },
  {
    title: 'Gestão',
    items: [
      { path: '/app/processos', label: 'Processos e casos', icon: Icons.Processos },
      { path: '/app/indicadores', label: 'Insights e indicadores', icon: Icons.Indicadores, new: true },
      { path: '/app/agenda', label: 'Agenda', icon: Icons.Agenda },
      { path: '/app/contatos', label: 'Contatos', icon: Icons.Contatos },
      { path: '/app/atendimentos', label: 'Atendimentos', icon: Icons.Atendimentos },
      { path: '/app/financeiro', label: 'Financeiro', icon: Icons.Financeiro },
      { path: '/app/documentos', label: 'Documentos', icon: Icons.Documentos },
    ]
  }
];

const Sidebar: React.FC = () => {
    const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
    const [isNewContactModalOpen, setIsNewContactModalOpen] = useState(false);
    const [isNewAttendanceModalOpen, setIsNewAttendanceModalOpen] = useState(false);
    const notificationsContainerRef = useRef<HTMLDivElement>(null);
    const userMenuContainerRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user } = useAuth();

    const fetchNotifications = useCallback(async () => {
        try {
            const response = await api.get('/notifications');
            setNotifications(response.data);
        } catch (error) {
            console.error('Failed to fetch notifications', error);
        }
    }, []);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    useEffect(() => {
        const handleOpenCommandPalette = () => setIsCommandPaletteOpen(true);
        window.addEventListener('open-command-palette', handleOpenCommandPalette);
        return () => window.removeEventListener('open-command-palette', handleOpenCommandPalette);
    }, []);

    useEffect(() => {
        const interval = setInterval(() => {
            fetchNotifications();
        }, 10000);

        return () => clearInterval(interval);
    }, [fetchNotifications]);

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
        } catch (err) {
            console.error('Failed to mark notifications as read', err);
        }
    };

    const handleMarkOneRead = async (id: string) => {
        const target = notifications.find(n => n.id === id);
        if (!target || target.read) {
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
            return;
        }

        try {
            await api.patch(`/notifications/${id}`, { read: true });
            setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
        } catch (err) {
            console.error('Failed to update notification', err);
        }
    };

    const handleOpenNotification = async (notification: Notification) => {
        await handleMarkOneRead(notification.id);
        if (notification.actionUrl) {
            setIsNotificationsOpen(false);
            navigate(notification.actionUrl);
        }
    };

    const handleViewAll = () => {
      navigate('/app/notificacoes');
      setIsNotificationsOpen(false);
    }
    
    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }

    const unreadCount = notifications.filter(n => !n.read).length;


  return (
    <>
        <aside
            className={cn(
                'bg-gradient-to-b from-white via-gray-50 to-gray-100 dark:from-gray-800 dark:via-gray-800 dark:to-gray-900 flex flex-col rounded-lg border border-gray-200 dark:border-gray-700 h-full shrink-0 transition-all duration-300 ease-in-out relative',
                isCollapsed ? 'w-20' : 'w-72'
            )}
        >
        <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute top-5 -right-3 z-10 p-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full shadow-md hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"
        >
            {isCollapsed ? <Icons.ChevronsRight className="w-4 h-4" /> : <Icons.ChevronsLeft className="w-4 h-4" />}
        </button>

        <div className="p-4 h-16 flex items-center justify-between">
             <button className="flex items-center text-left p-1 -ml-1 rounded-md hover:bg-white dark:hover:bg-gray-700">
                <Icons.Layers className="w-6 h-6 mr-2 text-gray-700 dark:text-gray-300 shrink-0" />
                <div className={cn("flex flex-col overflow-hidden transition-all duration-200", isCollapsed ? "opacity-0 w-0" : "opacity-100 w-auto")}>
                    <span className="font-semibold text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap">Argos</span>
                    <span className="text-xs font-light text-gray-500 dark:text-gray-400 whitespace-nowrap">Gestão. Performance. Excelência.</span>
                </div>
            </button>
            <div ref={notificationsContainerRef} className="relative flex items-center space-x-1 mr-2">
                <button
                    onClick={() => setIsNotificationsOpen(prev => !prev)}
                    className="relative rounded-full border border-gray-200 bg-white/90 p-2 text-gray-500 transition-colors hover:border-brand-blue/50 hover:text-brand-blue dark:border-gray-600 dark:bg-gray-800/70 dark:text-gray-400 dark:hover:border-blue-400/50 dark:hover:text-blue-300"
                >
                    <Icons.Alertas className="w-5 h-5" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full bg-brand-red ring-2 ring-white dark:ring-gray-900" />
                    )}
                </button>
                {isNotificationsOpen && (
                    <NotificationsPanel
                        notifications={notifications.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())}
                        onClose={() => setIsNotificationsOpen(false)}
                        onMarkAllRead={handleMarkAllRead}
                        onViewAll={handleViewAll}
                        onNotificationClick={handleOpenNotification}
                    />
                )}
            </div>
        </div>

        <div className={cn("px-2 pb-2 border-b border-gray-200 dark:border-gray-700", isCollapsed && "px-3")}>
             <button
                onClick={() => setIsCommandPaletteOpen(true)}
                className={cn(
                    'w-full text-left px-3 py-2 bg-white/90 dark:bg-gray-700/60 border border-gray-200 dark:border-gray-600 rounded-md flex items-center justify-between transition-all hover:border-brand-blue/50 hover:shadow-sm',
                    isCollapsed && "justify-center"
                )}
            >
                <div className="flex items-center">
                    <Icons.Search className="w-4 h-4 text-gray-400" />
                    <span className={cn("ml-2 text-sm text-gray-500 dark:text-gray-400", isCollapsed && "hidden")}>Pesquisar...</span>
                </div>
                <kbd className={cn("font-sans text-xs font-semibold text-gray-400 border bg-gray-100 dark:bg-gray-600 dark:border-gray-500 border-gray-300 rounded px-1.5 py-0.5", isCollapsed && "hidden")}>
                    Ctrl K
                </kbd>
            </button>
        </div>

        <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
            {navGroups.map((group, groupIndex) => (
                <div key={group.title}>
                    {groupIndex > 0 && <div className={cn("my-2 border-t border-gray-200/60 dark:border-gray-700/60", isCollapsed && "mx-2")} />}
                    
                    {!isCollapsed && (
                        <h3 className="px-3 pt-2 pb-1 text-xs font-semibold tracking-wider text-gray-400 dark:text-gray-500 uppercase">
                            {group.title}
                        </h3>
                    )}

                    <ul>
                        {group.items.map((item) => (
                            <li key={item.path}>
                                <NavLink
                                    to={item.path}
                                    end={item.path === '/app'}
                                    className={({ isActive }) =>
                                        cn(
                                            'group relative flex items-center px-3 py-2 text-sm font-medium rounded-md transition-all duration-200',
                                            isCollapsed && "justify-center",
                                            isActive 
                                                ? 'bg-blue-50 dark:bg-brand-blue/10 text-brand-blue dark:text-blue-300' 
                                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 hover:translate-x-1'
                                        )
                                    }
                                >
                                    {({isActive}) => (
                                        <>
                                            {isActive && !isCollapsed && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 bg-brand-blue rounded-r-full"></span>}
                                            <item.icon className={cn("w-5 h-5 mr-3 shrink-0 transition-colors", isCollapsed && "mr-0", isActive ? "text-brand-blue dark:text-blue-300" : "text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300")} />
                                            <span className={cn("flex-1 whitespace-nowrap", isCollapsed && "hidden")}>{item.label}</span>
                                            {!isCollapsed && 'new' in item && item.new && <span className="text-xs font-bold text-purple-600 bg-purple-100 dark:bg-purple-900/50 dark:text-purple-300 px-1.5 py-0.5 rounded-full ml-2">IA</span>}
                                            {isCollapsed && <span className="absolute left-full ml-4 px-2 py-1 text-sm bg-gray-900 text-white rounded-md scale-0 group-hover:scale-100 transition-transform origin-left whitespace-nowrap">{item.label}</span>}
                                        </>
                                    )}
                                </NavLink>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </nav>

        <div className="p-2 border-t border-gray-200 dark:border-gray-700">
            <div ref={userMenuContainerRef} className="relative">
                <button onClick={() => setIsUserMenuOpen(prev => !prev)} className={cn("w-full text-left flex items-center p-2 rounded-md cursor-pointer hover:bg-white dark:hover:bg-gray-700", isCollapsed && "justify-center")}>
                    <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 shrink-0">
                        {user ? getInitials(user.name) : '...'}
                    </div>
                    <div className={cn("flex-1 overflow-hidden ml-3 transition-opacity", isCollapsed ? "opacity-0 w-0" : "opacity-100")}> 
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">{user?.name || 'Carregando...'}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email || '...'}</p>
                        {user?.tenant?.slug && (
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wide truncate">
                                {user.tenant.slug}
                            </p>
                        )}
                    </div>
                    <Icons.ChevronsUpDown className={cn("w-4 h-4 text-gray-500 dark:text-gray-400 ml-1", isCollapsed && "hidden")} />
                </button>
                {isUserMenuOpen && (
                    <UserMenu
                        onClose={() => setIsUserMenuOpen(false)}
                        canAccessSettings={user?.role === 'administrador'}
                        onOpenSettings={() => navigate('/app/configuracoes')}
                        canAccessAudit={user?.role === 'administrador'}
                        onOpenAudit={() => navigate('/app/auditoria')}
                    />
                )}
            </div>
        </div>
        </aside>
        {isCommandPaletteOpen && (
            <CommandPalette
                onClose={() => setIsCommandPaletteOpen(false)}
                onCreateTask={openNewTaskModal}
                onCreateContact={openNewContactModal}
                onCreateAttendance={openNewAttendanceModal}
            />
        )}
        <NewTaskModal open={isNewTaskModalOpen} onClose={() => setIsNewTaskModalOpen(false)} />
        <NewContactModal open={isNewContactModalOpen} onClose={() => setIsNewContactModalOpen(false)} />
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

export default Sidebar;
