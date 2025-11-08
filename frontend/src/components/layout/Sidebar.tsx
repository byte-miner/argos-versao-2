
import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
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
        <div className="fixed inset-0 z-50 flex justify-center bg-black bg-opacity-40 pt-16 backdrop-blur-sm dark:bg-opacity-60 sm:pt-20">
            <div
                ref={modalRef}
                className="w-full max-w-full overflow-hidden rounded-lg bg-white shadow-2xl animate-fade-in-down dark:bg-gray-800 sm:max-w-xl"
            >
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
                        {filteredItems.length > 0 ? filteredItems.map((item, index) => (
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
                        )) : (
                            <li className="text-center text-sm text-gray-500 dark:text-gray-400 py-4">Nenhuma ação encontrada.</li>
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
            className="w-full max-w-[26rem] rounded-xl border border-gray-200 bg-white/95 shadow-2xl backdrop-blur-sm dark:border-gray-700 dark:bg-gray-800 z-50 animate-fade-in-down"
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

const NotificationsOverlay = ({
    anchorRect,
    onClose,
    children,
}: {
    anchorRect: DOMRect | null;
    onClose: () => void;
    children: React.ReactNode;
}) => {
    const position = useMemo(() => {
        const horizontalPadding = 16;
        const verticalPadding = 16;
        const baseWidth = 416;
        const baseHeight = 520;
        const viewportWidth = typeof window !== 'undefined' ? window.innerWidth : baseWidth + horizontalPadding * 2;
        const viewportHeight = typeof window !== 'undefined' ? window.innerHeight : baseHeight + verticalPadding * 2;
        const panelWidth = Math.min(baseWidth, viewportWidth - horizontalPadding * 2);

        if (!anchorRect || viewportWidth < 768) {
            return {
                top: 72,
                left: horizontalPadding,
                width: panelWidth,
            };
        }

        const preferredLeft = anchorRect.right + 12;
        const maxLeft = viewportWidth - panelWidth - horizontalPadding;
        const left = Math.max(horizontalPadding, Math.min(preferredLeft, maxLeft));

        const maxTop = viewportHeight - baseHeight - verticalPadding;
        const preferredTop = anchorRect.top;
        const top = Math.max(verticalPadding, Math.min(preferredTop, maxTop));

        return {
            top,
            left,
            width: panelWidth,
        };
    }, [anchorRect]);

    if (typeof document === 'undefined') {
        return null;
    }

    return createPortal(
        <div className="fixed inset-0 z-[100]" role="dialog" aria-modal="true">
            <div className="absolute inset-0 bg-black/20 backdrop-blur-sm dark:bg-black/40" onClick={onClose} />
            <div
                className="absolute pointer-events-none"
                style={{ top: position.top, left: position.left, width: position.width }}
            >
                <div className="pointer-events-auto">{children}</div>
            </div>
        </div>,
        document.body
    );
};

const UserMenu = ({
    onClose,
    onOpenSettings,
    onOpenAudit,
    onOpenCampaigns,
    canAccessSettings,
    canAccessAudit,
    canAccessCampaigns,
}: {
    onClose: () => void;
    onOpenSettings: () => void;
    onOpenAudit: () => void;
    onOpenCampaigns: () => void;
    canAccessSettings: boolean;
    canAccessAudit: boolean;
    canAccessCampaigns: boolean;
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
            {canAccessCampaigns && (
                <button
                    onClick={() => {
                        onOpenCampaigns();
                        onClose();
                    }}
                    className="w-full text-left px-2 py-1.5 text-sm text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md flex items-center gap-2"
                >
                    <Icons.Sparkles className="w-4 h-4" />
                    Campanhas dinâmicas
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

type SidebarProps = {
    className?: string;
    isMobile?: boolean;
    onNavigate?: () => void;
    onClose?: () => void;
};

type SidebarIcon = typeof Icons[keyof typeof Icons];
type LinkNavigationItem = { path: string; label: string; icon: SidebarIcon; new?: boolean };
type NotificationNavigationItem = { type: 'notifications'; label: string; icon: SidebarIcon };
type NavigationItem = LinkNavigationItem | NotificationNavigationItem;
type NavigationGroup = {
    title: string;
    items: NavigationItem[];
};

const navGroups: NavigationGroup[] = [
  {
    title: 'Home',
    items: [
      { type: 'notifications', label: 'Notificações', icon: Icons.Alertas },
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

const isNotificationItem = (item: NavigationItem): item is NotificationNavigationItem =>
    'type' in item && item.type === 'notifications';
const isLinkItem = (item: NavigationItem): item is LinkNavigationItem => 'path' in item;

const Sidebar: React.FC<SidebarProps> = ({ className, isMobile = false, onNavigate, onClose }) => {
    const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
    const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
    const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
    const [isCollapsed, setIsCollapsed] = useState(false);
    const [notifications, setNotifications] = useState<Notification[]>([]);
    const [notificationsAnchor, setNotificationsAnchor] = useState<DOMRect | null>(null);
    const [isNewTaskModalOpen, setIsNewTaskModalOpen] = useState(false);
    const [isNewContactModalOpen, setIsNewContactModalOpen] = useState(false);
    const [isNewAttendanceModalOpen, setIsNewAttendanceModalOpen] = useState(false);
    const notificationsButtonRef = useRef<HTMLButtonElement>(null);
    const userMenuContainerRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user } = useAuth();

    const groups = useMemo(() => navGroups, []);

    const updateNotificationsAnchor = useCallback(() => {
        if (notificationsButtonRef.current) {
            setNotificationsAnchor(notificationsButtonRef.current.getBoundingClientRect());
        }
    }, []);

    const fetchNotifications = useCallback(async () => {
        try {
            const response = await api.get('/notifications');
            setNotifications(response.data);
        } catch (error) {
            console.error('Failed to fetch notifications', error);
        }
    }, []);

    useEffect(() => {
        if (isMobile) {
            setIsCollapsed(false);
        }
    }, [isMobile]);

    useEffect(() => {
        fetchNotifications();
    }, [fetchNotifications]);

    useEffect(() => {
        const interval = setInterval(() => {
            fetchNotifications();
        }, 10000);

        return () => clearInterval(interval);
    }, [fetchNotifications]);

    useEffect(() => {
        if (!isNotificationsOpen) {
            setNotificationsAnchor(null);
            return;
        }

        updateNotificationsAnchor();
        const handleReposition = () => updateNotificationsAnchor();
        window.addEventListener('resize', handleReposition);
        window.addEventListener('scroll', handleReposition, true);

        return () => {
            window.removeEventListener('resize', handleReposition);
            window.removeEventListener('scroll', handleReposition, true);
        };
    }, [isNotificationsOpen, updateNotificationsAnchor]);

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

    const closeNotifications = () => setIsNotificationsOpen(false);

    const toggleNotifications = () => {
        setIsNotificationsOpen(prev => {
            const willOpen = !prev;
            if (willOpen) {
                updateNotificationsAnchor();
            }
            return willOpen;
        });
    };

    const handleOpenNotification = async (notification: Notification) => {
        await handleMarkOneRead(notification.id);
        if (notification.actionUrl) {
            closeNotifications();
            navigate(notification.actionUrl);
        }
    };

    const handleViewAll = () => {
      navigate('/app/notificacoes');
      closeNotifications();
    }
    
    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    }

    const unreadCount = notifications.filter(n => !n.read).length;
    const sortedNotifications = useMemo(
        () => [...notifications].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()),
        [notifications]
    );


  return (
    <>
        <aside
            className={cn(
                'relative flex h-full shrink-0 flex-col rounded-md border border-gray-200/80 bg-white shadow-sm transition-all duration-300 ease-in-out dark:border-gray-700 dark:bg-gray-900',
                isCollapsed ? 'w-16' : 'w-64',
                isMobile && 'w-64 max-w-xs',
                className
            )}
        >
        {!isMobile && (
            <button
                onClick={() => setIsCollapsed(!isCollapsed)}
                className="absolute -right-3 top-4 z-10 rounded-full border border-gray-200 bg-white p-1 shadow-sm transition-colors hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300"
            >
                {isCollapsed ? <Icons.ChevronsRight className="w-4 h-4" /> : <Icons.ChevronsLeft className="w-4 h-4" />}
            </button>
        )}
        {isMobile && (
            <button
                type="button"
                onClick={onClose}
                className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full bg-white shadow text-gray-500 hover:text-brand-blue dark:bg-gray-800 dark:text-gray-300"
            >
                <Icons.XCircle className="h-5 w-5" />
            </button>
        )}

        <div className="flex h-14 items-center px-3">
             <button className="-ml-1 flex items-center rounded-md px-1 py-0.5 text-left hover:bg-gray-50 dark:hover:bg-gray-800">
                <Icons.Layers className="w-6 h-6 mr-2 text-gray-700 dark:text-gray-300 shrink-0" />
                <div className={cn("flex flex-col overflow-hidden transition-all duration-200", isCollapsed ? "opacity-0 w-0" : "opacity-100 w-auto")}>
                    <span className="whitespace-nowrap text-sm font-semibold text-gray-800 dark:text-gray-200">Argos</span>
                    <span className="whitespace-nowrap text-[11px] text-gray-500 dark:text-gray-400">Gestão. Performance. Excelência.</span>
                </div>
            </button>
        </div>

        <div className={cn("border-b border-gray-200/80 px-2 pb-2 dark:border-gray-700", isCollapsed && "px-3")}> 
             <button
                onClick={() => setIsCommandPaletteOpen(true)}
                className={cn(
                    'flex w-full items-center justify-between rounded-md border border-gray-200 bg-white/90 px-2.5 py-1.5 text-left text-sm transition-all hover:border-brand-blue/40 hover:shadow-sm dark:border-gray-600 dark:bg-gray-700/60',
                    isCollapsed && "justify-center"
                )}
            >
                <div className="flex items-center">
                    <Icons.Search className="w-4 h-4 text-gray-400" />
                    <span className={cn("ml-2 text-xs text-gray-500 dark:text-gray-400", isCollapsed && "hidden")}>Pesquisar...</span>
                </div>
                <kbd className={cn("rounded border border-gray-300 bg-gray-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-gray-400 dark:border-gray-500 dark:bg-gray-600", isCollapsed && "hidden")}>
                    Ctrl K
                </kbd>
            </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-2 pb-2">
            {groups.map((group, groupIndex) => (
                <div key={group.title}>
                    {groupIndex > 0 && <div className={cn("my-2 border-t border-gray-200/60 dark:border-gray-700/60", isCollapsed && "mx-2")} />}
                    
                    {!isCollapsed && (
                        <h3 className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                            {group.title}
                        </h3>
                    )}

                    <ul>
                        {group.items.map((item) => {
                            if (isNotificationItem(item)) {
                                return (
                                    <li key="notifications">
                                        <button
                                            ref={notificationsButtonRef}
                                            type="button"
                                            onClick={toggleNotifications}
                                            className={cn(
                                                'group relative flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm font-medium transition-all duration-200',
                                                isCollapsed ? 'justify-center' : 'justify-end',
                                                isNotificationsOpen
                                                    ? 'bg-blue-50 text-brand-blue dark:bg-brand-blue/10 dark:text-blue-300'
                                                    : 'text-gray-700 hover:bg-gray-100 hover:translate-x-1 dark:text-gray-300 dark:hover:bg-gray-700'
                                            )}
                                        >
                                            <span className={cn('flex-1 whitespace-nowrap text-right', isCollapsed && 'hidden')}>
                                                {item.label}
                                            </span>
                                            <item.icon
                                                className={cn(
                                                    'h-5 w-5 shrink-0 transition-colors',
                                                    !isCollapsed && 'order-2',
                                                    isNotificationsOpen
                                                        ? 'text-brand-blue dark:text-blue-300'
                                                        : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300'
                                                )}
                                            />
                                            {!isCollapsed && unreadCount > 0 && (
                                                <span className="ml-2 rounded-full bg-brand-red px-2 py-0.5 text-xs font-semibold text-white">
                                                    {unreadCount > 99 ? '99+' : unreadCount}
                                                </span>
                                            )}
                                            {isCollapsed && (
                                                <>
                                                    {unreadCount > 0 && (
                                                        <span className="absolute right-1.5 top-1.5 block h-2.5 w-2.5 rounded-full bg-brand-red ring-2 ring-white dark:ring-gray-900" />
                                                    )}
                                                    <span className="absolute left-full ml-4 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-sm text-white transition-transform origin-left scale-0 group-hover:scale-100">
                                                        {item.label}
                                                    </span>
                                                </>
                                            )}
                                        </button>
                                    </li>
                                );
                            }

                            if (!isLinkItem(item)) {
                                return null;
                            }
                            const navItem = item;

                            return (
                                <li key={navItem.path}>
                                    <NavLink
                                        onClick={() => {
                                            if (isMobile && onNavigate) {
                                                onNavigate();
                                            }
                                        }}
                                        to={navItem.path}
                                        end={navItem.path === '/app'}
                                        className={({ isActive }) =>
                                            cn(
                                                'group relative flex items-center rounded-md px-2.5 py-1.5 text-sm font-medium transition-all duration-200',
                                                isCollapsed && 'justify-center',
                                                isActive
                                                    ? 'bg-blue-50 text-brand-blue dark:bg-brand-blue/10 dark:text-blue-300'
                                                    : 'text-gray-700 hover:bg-gray-100 hover:translate-x-1 dark:text-gray-300 dark:hover:bg-gray-700'
                                            )
                                        }
                                    >
                                        {({ isActive }) => (
                                            <>
                                                {isActive && !isCollapsed && (
                                                    <span className="absolute left-0 top-1/2 h-5 w-0.5 -translate-y-1/2 rounded-r-full bg-brand-blue"></span>
                                                )}
                                                <navItem.icon
                                                    className={cn(
                                                        'mr-3 h-5 w-5 shrink-0 transition-colors',
                                                        isCollapsed && 'mr-0',
                                                        isActive
                                                            ? 'text-brand-blue dark:text-blue-300'
                                                            : 'text-gray-500 dark:text-gray-400 group-hover:text-gray-700 dark:group-hover:text-gray-300'
                                                    )}
                                                />
                                                <span className={cn('flex-1 whitespace-nowrap', isCollapsed && 'hidden')}>
                                                    {navItem.label}
                                                </span>
                                                {!isCollapsed && navItem.new && (
                                                    <span className="ml-2 rounded-full bg-purple-100 px-1.5 py-0.5 text-xs font-bold text-purple-600 dark:bg-purple-900/50 dark:text-purple-300">
                                                        IA
                                                    </span>
                                                )}
                                                {isCollapsed && (
                                                    <span className="absolute left-full ml-4 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-sm text-white transition-transform origin-left scale-0 group-hover:scale-100">
                                                        {navItem.label}
                                                    </span>
                                                )}
                                            </>
                                        )}
                                    </NavLink>
                                </li>
                            );
                        })}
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
                    canAccessCampaigns={user?.role === 'administrador'}
                    onOpenCampaigns={() => navigate('/app/configuracoes/campanhas')}
                />
            )}
        </div>
        </div>
        </aside>
        {isNotificationsOpen && (
            <NotificationsOverlay anchorRect={notificationsAnchor} onClose={closeNotifications}>
                <NotificationsPanel
                    notifications={sortedNotifications}
                    onClose={closeNotifications}
                    onMarkAllRead={handleMarkAllRead}
                    onViewAll={handleViewAll}
                    onNotificationClick={handleOpenNotification}
                />
            </NotificationsOverlay>
        )}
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
