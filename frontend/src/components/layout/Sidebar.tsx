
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-40 backdrop-blur-sm dark:bg-opacity-60 p-4">
            <div
                ref={modalRef}
                className="w-full max-w-xl overflow-hidden rounded-lg bg-white shadow-2xl animate-modal-enter dark:bg-gray-800"
            >
                <div className="flex items-center border-b dark:border-gray-700 p-4">
                    <Icons.Search className="w-5 h-5 text-gray-400 shrink-0" />
                    <input
                        type="text"
                        autoFocus
                        placeholder="Pesquisar ou iniciar uma ação..."
                        className="w-full bg-transparent border-0 pl-3 text-base text-gray-800 dark:text-gray-200 focus:outline-none focus:ring-0"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="p-4 max-h-96 overflow-y-auto">
                    <p className="px-2 py-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">AÇÕES RÁPIDAS</p>
                    {filteredItems.length > 0 ? (
                        <div className="grid grid-cols-2 gap-3">
                            {filteredItems.map((item, index) => (
                                <button
                                    key={index}
                                    type="button"
                                    onClick={() => handleItemClick(item.action)}
                                    className="flex flex-col items-center justify-center p-4 text-center rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 hover:bg-gray-50 dark:hover:bg-gray-700 hover:border-brand-blue/50 dark:hover:border-brand-blue/50 transition-all duration-200 group"
                                >
                                    <div className="mb-2 p-2 rounded-md bg-gray-100 dark:bg-gray-700 group-hover:bg-brand-blue/10 dark:group-hover:bg-brand-blue/20 transition-colors">
                                        <item.icon className="w-6 h-6 text-gray-600 dark:text-gray-300 group-hover:text-brand-blue dark:group-hover:text-brand-blue/80 transition-colors" />
                                    </div>
                                    <span className="text-xs font-medium text-gray-700 dark:text-gray-200 group-hover:text-brand-blue dark:group-hover:text-brand-blue/80 transition-colors">
                                        {item.label}
                                    </span>
                                </button>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center text-sm text-gray-500 dark:text-gray-400 py-8">
                            Nenhuma ação encontrada.
                        </div>
                    )}
                </div>
            </div>
             <style>{`
                @keyframes modal-enter {
                    0% {
                        opacity: 0;
                        transform: scale(0.95) translateY(-10px);
                    }
                    100% {
                        opacity: 1;
                        transform: scale(1) translateY(0);
                    }
                }
                .animate-modal-enter {
                    animation: modal-enter 0.2s ease-out;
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
    isCollapsed,
}: {
    onClose: () => void;
    onOpenSettings: () => void;
    onOpenAudit: () => void;
    onOpenCampaigns: () => void;
    canAccessSettings: boolean;
    canAccessAudit: boolean;
    canAccessCampaigns: boolean;
    isCollapsed: boolean;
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
        <div ref={menuRef} className={cn(
            "absolute bg-white dark:bg-gray-800 rounded-md shadow-2xl border dark:border-gray-700 z-50 animate-fade-in-down p-2",
            isCollapsed 
                ? "w-72 bottom-0 left-full ml-2" 
                : "bottom-full mb-2 w-full left-0"
        )}>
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
    onCollapseChange?: (isCollapsed: boolean) => void;
};

type SidebarIcon = typeof Icons[keyof typeof Icons];
type LinkNavigationItem = { path: string; label: string; icon: SidebarIcon; new?: boolean; iconColor?: string; iconBg?: string };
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
      { path: '/app', label: 'Área de trabalho', icon: Icons.Dashboard, iconBg: 'bg-gray-500' },
      { path: '/app/tarefas', label: 'Minhas tarefas', icon: Icons.ClipboardList, iconBg: 'bg-gray-500' },
    ]
  },
  {
    title: 'Gestão',
    items: [
      { path: '/app/processos', label: 'Processos e casos', icon: Icons.Processos, iconBg: 'bg-blue-500' },
      { path: '/app/indicadores', label: 'Insights e indicadores', icon: Icons.TrendingUp, new: true, iconBg: 'bg-brand-blue' },
      { path: '/app/agenda', label: 'Agenda', icon: Icons.Agenda, iconBg: 'bg-red-500' },
      { path: '/app/contatos', label: 'Contatos', icon: Icons.Contatos, iconBg: 'bg-emerald-500' },
      { path: '/app/atendimentos', label: 'Atendimentos', icon: Icons.Atendimentos, iconBg: 'bg-indigo-500' },
      { path: '/app/financeiro', label: 'Financeiro', icon: Icons.DollarSign, iconBg: 'bg-green-500' },
      { path: '/app/documentos', label: 'Documentos', icon: Icons.Folder, iconBg: 'bg-slate-500' },
    ]
  }
];

const isNotificationItem = (item: NavigationItem): item is NotificationNavigationItem =>
    'type' in item && item.type === 'notifications';
const isLinkItem = (item: NavigationItem): item is LinkNavigationItem => 'path' in item;

const Sidebar: React.FC<SidebarProps> = ({ className, isMobile = false, onNavigate, onClose, onCollapseChange }) => {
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
                'relative flex h-full shrink-0 flex-col rounded-md border border-gray-200/80 bg-gray-50 shadow-sm transition-all duration-300 ease-in-out dark:border-[#1C222D] dark:bg-[#1C222D]',
                isCollapsed ? 'w-16' : 'w-72',
                isMobile && 'w-72 max-w-xs',
                className
            )}
        >
        {!isMobile && (
            <button
                onClick={() => {
                    const newCollapsedState = !isCollapsed;
                    setIsCollapsed(newCollapsedState);
                    onCollapseChange?.(newCollapsedState);
                }}
                className="absolute -right-3 top-4 z-10 rounded-full border border-gray-200 bg-white p-1 shadow-sm transition-colors hover:bg-gray-100 dark:border-gray-600 dark:bg-gray-700 dark:hover:bg-gray-600 dark:text-gray-300 shadow-md"
            >
                {isCollapsed ? <Icons.ChevronsRight className="w-4 h-4" /> : <Icons.ChevronsLeft className="w-4 h-4" />}
            </button>
        )}
        {isMobile && (
            <button
                type="button"
                onClick={onClose}
                className="absolute right-4 top-4 inline-flex items-center justify-center p-2 text-gray-500 hover:text-brand-blue dark:text-gray-300 dark:hover:text-brand-blue/80 transition-colors"
            >
                <Icons.X className="h-5 w-5" />
            </button>
        )}

        <div className={cn(
            "flex h-14 items-center transition-all duration-300",
            isCollapsed ? "justify-center px-0" : "px-3"
        )}>
             <button className={cn(
                "flex items-center rounded-md hover:bg-gray-50 dark:hover:bg-gray-800 transition-all duration-300",
                isCollapsed ? "justify-center px-0 py-0.5" : "-ml-1 text-left px-1 py-0.5"
            )}>
                <div className={cn(
                    "shrink-0 transition-all duration-300 flex items-center justify-center",
                    isCollapsed ? "w-8 h-8" : "w-8 h-8 mr-3"
                )}>
                    <div className="w-8 h-8 bg-black rounded-md flex items-center justify-center">
                        <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                            <path d="M12 2C12 2 8 4 6 7C5 8.5 5 10 6 11.5C8 14 12 16 12 16C12 16 16 14 18 11.5C19 10 19 8.5 18 7C16 4 12 2 12 2Z" fillRule="evenodd"/>
                            <path d="M12 22C12 22 8 20 6 17C5 15.5 5 14 6 12.5C8 10 12 8 12 8C12 8 16 10 18 12.5C19 14 19 15.5 18 17C16 20 12 22 12 22Z" fillRule="evenodd"/>
                            <path d="M2 12C2 12 4 8 7 6C8.5 5 10 5 11.5 6C14 8 16 12 16 12C16 12 14 16 11.5 18C10 19 8.5 19 7 18C4 16 2 12 2 12Z" fillRule="evenodd"/>
                            <path d="M22 12C22 12 20 16 17 18C15.5 19 14 19 12.5 18C10 16 8 12 8 12C8 12 10 8 12.5 6C14 5 15.5 5 17 6C20 8 22 12 22 12Z" fillRule="evenodd"/>
                        </svg>
                    </div>
                </div>
                <div className={cn("flex flex-col overflow-hidden transition-all duration-200", isCollapsed ? "opacity-0 w-0" : "opacity-100 w-auto")}>
                    <span className="whitespace-nowrap text-base font-semibold text-gray-800 dark:text-gray-200">Argos</span>
                </div>
            </button>
        </div>

        <div className={cn("border-b border-gray-200/80 px-2 pb-2 dark:border-gray-700", isCollapsed && "px-3")}> 
             <button
                onClick={() => setIsCommandPaletteOpen(true)}
                className={cn(
                    'flex w-full items-center justify-between rounded-md border border-gray-200 bg-white/90 px-2.5 py-1.5 text-left text-sm transition-all hover:border-brand-blue/40 hover:shadow-sm dark:border-[#1C222D] dark:bg-gray-700/60',
                    isCollapsed && "justify-center"
                )}
            >
                <div className="flex items-center">
                    <Icons.Search className="w-4 h-4 text-gray-400" />
                    <span className={cn("ml-2 text-xs text-gray-500 dark:text-gray-400", isCollapsed && "hidden")}>Pesquisar...</span>
                </div>
                <kbd className={cn("rounded border border-gray-300 bg-gray-100 px-1.5 py-0.5 font-sans text-[10px] font-semibold text-gray-400 dark:border-gray-600 dark:bg-gray-600", isCollapsed && "hidden")}>
                    Ctrl K
                </kbd>
            </button>
        </div>

        <nav className="flex-1 space-y-3 overflow-y-auto px-3 pb-4">
            {groups.map((group, groupIndex) => (
                <div key={group.title}>
                    {groupIndex > 0 && <div className={cn("my-4 border-t border-gray-200/60 dark:border-gray-700/60", isCollapsed && "mx-2")} />}
                    
                    {!isCollapsed && (
                        <div className="px-3 pt-3 pb-2 flex items-center justify-between">
                            <h3 className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                {group.title === 'Home' ? 'MAIN MENU' : group.title.toUpperCase()}
                            </h3>
                            {groupIndex === 0 && (
                                <button
                                    ref={notificationsButtonRef}
                                    type="button"
                                    onClick={toggleNotifications}
                                    aria-label="Abrir notificações"
                                    className={cn(
                                        'relative inline-flex items-center justify-center h-6 w-6 transition-all duration-200',
                                        isNotificationsOpen
                                            ? 'text-brand-blue'
                                            : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300'
                                    )}
                                >
                                    <Icons.Alertas className="h-4 w-4" />
                                    {unreadCount > 0 && (
                                        <span className="absolute -top-1 -right-1 h-3 w-3 rounded-full bg-red-500 border border-white dark:border-gray-900 flex items-center justify-center">
                                            <span className="text-[8px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
                                        </span>
                                    )}
                                </button>
                            )}
                        </div>
                    )}

                    <ul className={cn("space-y-1", !isCollapsed && "pl-4")}>
                        {group.items.map((item) => {
                            if (isNotificationItem(item)) {
                                // Do not render notifications inside the list
                                return null;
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
                                                'group relative flex items-center px-3 py-2 text-sm font-medium transition-all duration-200',
                                                isCollapsed && 'justify-center',
                                                isActive
                                                    ? 'bg-gray-100 text-gray-900 dark:bg-gray-700 dark:text-gray-100'
                                                    : 'text-gray-700 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800'
                                            )
                                        }
                                    >
                                        {({ isActive }) => {
                                            const hasIconBg = navItem.iconBg && group.title === 'Gestão';
                                            const brandBlueGradient = 'bg-gradient-to-br from-indigo-500 to-indigo-600';

                                            return (
                                                <>
                                                    {hasIconBg ? (
                                                        <div className={cn(
                                                            'flex items-center justify-center w-8 h-8 rounded-lg shrink-0 transition-all',
                                                            brandBlueGradient,
                                                            isCollapsed ? 'mr-0' : 'mr-3'
                                                        )}>
                                                            <navItem.icon className="h-4 w-4 text-white" />
                                                        </div>
                                                    ) : (
                                                        <navItem.icon
                                                            className={cn(
                                                                'h-5 w-5 shrink-0 transition-colors',
                                                                isCollapsed ? 'mr-0' : 'mr-3',
                                                                isActive
                                                                    ? 'text-gray-700 dark:text-gray-200'
                                                                    : 'text-gray-500 dark:text-gray-400'
                                                            )}
                                                        />
                                                    )}
                                                    <span className={cn('flex-1 whitespace-nowrap', isCollapsed && 'hidden')}>
                                                        {navItem.label}
                                                    </span>
                                                    {!isCollapsed && navItem.new && (
                                                        <span className="ml-2 rounded bg-gray-200 px-1.5 py-0.5 text-[10px] font-semibold text-gray-700 dark:bg-gray-600 dark:text-gray-300">
                                                            IA
                                                        </span>
                                                    )}
                                                    {isCollapsed && (
                                                        <span className="absolute left-full ml-4 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-sm text-white transition-transform origin-left scale-0 group-hover:scale-100">
                                                            {navItem.label}
                                                        </span>
                                                    )}
                                                </>
                                            );
                                        }}
                                    </NavLink>
                                </li>
                            );
                        })}
                    </ul>
                </div>
            ))}
        </nav>

        <div className="border-t border-gray-200 dark:border-gray-700">
            <div ref={userMenuContainerRef} className={cn(
                "relative transition-all duration-300",
                isCollapsed ? "p-2 flex justify-center" : "p-2"
            )}>
                <button onClick={() => setIsUserMenuOpen(prev => !prev)} className={cn(
                    "flex items-center rounded-md cursor-pointer hover:bg-white dark:hover:bg-gray-700 transition-all duration-300",
                    isCollapsed ? "justify-center p-0" : "w-full text-left p-2"
                )}>
                    <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 shrink-0">
                        {user ? getInitials(user.name) : '...'}
                    </div>
                    <div className={cn("flex-1 overflow-hidden transition-all duration-200", isCollapsed ? "opacity-0 w-0 ml-0" : "opacity-100 ml-3")}> 
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">{user?.name || 'Carregando...'}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{user?.email || '...'}</p>
                        {user?.tenant?.slug && (
                            <p className="text-[10px] text-gray-400 dark:text-gray-500 uppercase tracking-wide truncate">
                                {user.tenant.slug}
                            </p>
                        )}
                    </div>
                    <Icons.ChevronsUpDown className={cn("w-4 h-4 text-gray-500 dark:text-gray-400 transition-all duration-200", isCollapsed ? "hidden ml-0" : "ml-1")} />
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
                    isCollapsed={isCollapsed}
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
