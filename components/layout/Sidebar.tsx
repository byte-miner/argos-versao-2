import React, { useState, useEffect, useRef } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { Icons } from '../icons/Icons';
import { cn } from '../../lib/utils';
import { Notification } from '../../types';
import { useTheme } from '../ThemeProvider';
import { useAuth } from '../../hooks/useAuth';
import api from '../../lib/api';
import NewTaskModal from '../modals/NewTaskModal';
import NewContactModal from '../modals/NewContactModal';

const CommandPalette = ({
    onClose,
    onCreateTask,
    onCreateContact,
}: {
    onClose: () => void;
    onCreateTask: () => void;
    onCreateContact: () => void;
}) => {
    const navigate = useNavigate();
    const modalRef = useRef<HTMLDivElement>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const menuItems = [
        { label: 'Adicionar Processo', icon: Icons.Case, action: () => navigate('/app/processos/novo') },
        { label: 'Adicionar Tarefa', icon: Icons.Task, action: () => onCreateTask() },
        { label: 'Adicionar Contato', icon: Icons.Contact, action: () => onCreateContact() },
        { label: 'Adicionar Atendimento', icon: Icons.Atendimentos, action: () => navigate('/app/atendimentos') },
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
    };
    return <div>{iconMap[type]}</div>;
};

const NotificationsPanel = ({
    notifications,
    onClose,
    onMarkAllRead,
    onMarkOneRead,
    onViewAll,
}: {
    notifications: Notification[];
    onClose: () => void;
    onMarkAllRead: () => void;
    onMarkOneRead: (id: string) => void;
    onViewAll: () => void;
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

    const handleNotificationClick = (id: string) => {
        onMarkOneRead(id);
    };

    return (
        <div ref={panelRef} className="absolute top-0 left-full ml-2 w-80 md:w-96 bg-white dark:bg-gray-800 rounded-lg shadow-2xl border dark:border-gray-700 z-50 animate-fade-in-down">
            <div className="p-3 border-b dark:border-gray-700 flex justify-between items-center">
                <h3 className="text-base font-semibold text-gray-800 dark:text-gray-200">Notificações</h3>
                <button onClick={onMarkAllRead} className="text-xs text-brand-blue hover:underline">Marcar todas como lidas</button>
            </div>
            <ul className="divide-y dark:divide-gray-700 max-h-96 overflow-y-auto">
                {notifications.length > 0 ? notifications.map(n => (
                    <li key={n.id}>
                        <button onClick={() => handleNotificationClick(n.id)} className="w-full flex items-start p-3 text-left hover:bg-gray-50 dark:hover:bg-gray-700">
                            {!n.read && <div className="w-2 h-2 bg-brand-blue rounded-full mt-2.5 mr-3 flex-shrink-0"></div>}
                            <div className={cn('flex-shrink-0', n.read && 'ml-5')}><NotificationIcon type={n.type} /></div>
                            <div className="ml-3 flex-1">
                                <p className="text-sm text-gray-700 dark:text-gray-300">{n.message} <span className="font-semibold">{n.relatedCase}</span></p>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{new Date(n.timestamp).toLocaleString('pt-BR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</p>
                            </div>
                        </button>
                    </li>
                )) : (
                    <li className="text-center text-sm text-gray-500 dark:text-gray-400 p-8">
                        <Icons.Alertas className="w-8 h-8 mx-auto text-gray-300 dark:text-gray-600 mb-2"/>
                        Nenhuma notificação nova.
                    </li>
                )}
            </ul>
            <div className="p-2 border-t dark:border-gray-700 text-center">
                <button onClick={onViewAll} className="text-sm font-medium text-brand-blue hover:underline w-full p-1">Ver todas as notificações</button>
            </div>
        </div>
    );
};

const UserMenu = ({ onClose }: { onClose: () => void }) => {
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
    const notificationsContainerRef = useRef<HTMLDivElement>(null);
    const userMenuContainerRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();
    const { user } = useAuth();

    useEffect(() => {
        const fetchNotifications = async () => {
            try {
                const response = await api.get('/notifications');
                setNotifications(response.data);
            } catch (error) {
                console.error('Failed to fetch notifications', error);
            }
        };
        fetchNotifications();
    }, []);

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

    const handleMarkAllRead = () => {
        setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    };

    const handleMarkOneRead = (id: string) => {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
    };

    const handleViewAll = () => {
        navigate('/app/notificacoes');
        setIsNotificationsOpen(false);
    };

    const getInitials = (name: string) => {
        return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
    };

    const unreadCount = notifications.filter(n => !n.read).length;
    const sortedNotifications = [...notifications].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    );

    return (
    <>
        <aside className={cn("bg-gradient-to-b from-gray-50 to-white dark:from-gray-800 dark:to-gray-900 flex flex-col rounded-lg border border-gray-200 dark:border-gray-700 h-full shrink-0 transition-all duration-300 ease-in-out relative", isCollapsed ? 'w-16' : 'w-72')}>
        <button 
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="absolute top-5 -right-3 z-10 p-1 bg-white dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-full shadow-md hover:bg-gray-100 dark:hover:bg-gray-600 text-gray-600 dark:text-gray-300"
        >
            {isCollapsed ? <Icons.ChevronsRight className="w-4 h-4" /> : <Icons.ChevronsLeft className="w-4 h-4" />}
        </button>

        <div className="p-4 h-16 flex items-center">
             <button className="flex items-center text-left p-1 -ml-1 rounded-md hover:bg-white dark:hover:bg-gray-700">
                <Icons.Layers className="w-6 h-6 mr-2 text-gray-700 dark:text-gray-300 shrink-0" />
                <div className={cn("flex flex-col overflow-hidden transition-all duration-200", isCollapsed ? "opacity-0 w-0" : "opacity-100 w-auto")}>
                    <span className="font-semibold text-sm text-gray-800 dark:text-gray-200 whitespace-nowrap">Argos</span>
                    <span className="text-xs font-light text-gray-500 dark:text-gray-400 whitespace-nowrap">Gestão. Performance. Excelência.</span>
                </div>
            </button>
        </div>

        <div className={cn("px-2 pb-2 border-b border-gray-200 dark:border-gray-700", isCollapsed && "px-3")}>
             <button
                onClick={() => setIsCommandPaletteOpen(true)}
                className={cn(
                    "w-full text-left px-3 py-2 bg-white dark:bg-gray-700/50 border border-gray-200 dark:border-gray-600 rounded-md flex items-center justify-between transition-colors hover:border-brand-blue/50",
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

        <div className={cn("px-2 pt-2", isCollapsed && "px-3")}>
            <div ref={notificationsContainerRef} className="relative">
                <button
                    type="button"
                    onClick={() => setIsNotificationsOpen(prev => !prev)}
                    className={cn(
                        "group relative flex w-full items-center rounded-md px-3 py-2 text-sm font-medium text-gray-700 transition-all duration-200 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700",
                        isCollapsed && "justify-center"
                    )}
                >
                    <Icons.Alertas className={cn("w-5 h-5 shrink-0 text-gray-500 dark:text-gray-400", !isCollapsed && "mr-3")} />
                    <span className={cn("flex-1 whitespace-nowrap", isCollapsed && "hidden")}>Notificações</span>
                    {unreadCount > 0 && !isCollapsed && (
                        <span className="ml-auto rounded-full bg-brand-red px-2 py-0.5 text-xs font-semibold text-white">
                            {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                    )}
                    {isCollapsed && (
                        <>
                            {unreadCount > 0 && (
                                <span className="absolute top-2 right-2 block h-2.5 w-2.5 rounded-full bg-brand-red ring-2 ring-gray-50 dark:ring-gray-800" />
                            )}
                            <span className="absolute left-full ml-4 whitespace-nowrap rounded-md bg-gray-900 px-2 py-1 text-sm text-white transition-transform origin-left scale-0 group-hover:scale-100">
                                Notificações
                            </span>
                        </>
                    )}
                </button>
                {isNotificationsOpen && (
                    <NotificationsPanel 
                        notifications={sortedNotifications}
                        onClose={() => setIsNotificationsOpen(false)}
                        onMarkAllRead={handleMarkAllRead}
                        onMarkOneRead={handleMarkOneRead}
                        onViewAll={handleViewAll}
                    />
                )}
            </div>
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
                    </div>
                    <Icons.ChevronsUpDown className={cn("w-4 h-4 text-gray-500 dark:text-gray-400 ml-1", isCollapsed && "hidden")} />
                </button>
                 {isUserMenuOpen && <UserMenu onClose={() => setIsUserMenuOpen(false)} />}
            </div>
        </div>
        </aside>
        {isCommandPaletteOpen && (
            <CommandPalette
                onClose={() => setIsCommandPaletteOpen(false)}
                onCreateTask={openNewTaskModal}
                onCreateContact={openNewContactModal}
            />
        )}
        <NewTaskModal open={isNewTaskModalOpen} onClose={() => setIsNewTaskModalOpen(false)} />
        <NewContactModal open={isNewContactModalOpen} onClose={() => setIsNewContactModalOpen(false)} />
    </>
  );
};

export default Sidebar;
