import React from 'react';
import { NavLink } from 'react-router-dom';
import { Icons } from '../icons/Icons';
import { cn } from '../../lib/utils';

const navItems = [
  { path: '/app', label: 'Área de trabalho', icon: Icons.Dashboard },
  { path: '/app/agenda', label: 'Agenda', icon: Icons.Agenda },
  { path: '/app/contatos', label: 'Contatos', icon: Icons.Contatos },
  { path: '/app/atendimentos', label: 'Atendimentos', icon: Icons.Atendimentos },
  { path: '/app/processos', label: 'Processos e casos', icon: Icons.Processos },
  { path: '/app/publicacoes', label: 'Publicações', icon: Icons.Publicacoes },
  { path: '/app/financeiro', label: 'Financeiro', icon: Icons.Financeiro },
  { path: '/app/documentos', label: 'Documentos', icon: Icons.Documentos },
  { path: '/app/indicadores', label: 'Insights e indicadores', icon: Icons.Indicadores, new: true },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggle: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isCollapsed, onToggle }) => {
  return (
    <aside className={cn(
      "bg-white dark:bg-gray-800 flex flex-col transition-all duration-300",
      isCollapsed ? "w-20" : "w-60"
    )}>
      <div className="h-16 flex items-center justify-center border-b border-r border-gray-200 dark:border-gray-700 shrink-0">
        <h1 className="text-2xl font-bold text-brand-blue tracking-wider">
          {isCollapsed ? 'A' : 'argos'}
        </h1>
      </div>
      <nav className="flex-1 py-4 border-r border-gray-200 dark:border-gray-700 flex flex-col">
        <ul className="flex-grow">
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === '/app'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center px-4 py-2.5 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700',
                    isCollapsed && 'justify-center',
                    isActive ? 'text-brand-blue bg-blue-50 dark:bg-gray-700/[0.5] border-r-4 border-brand-blue -mr-px' : ''
                  )
                }
                title={isCollapsed ? item.label : undefined}
              >
                <item.icon className={cn("w-5 h-5", !isCollapsed && "mr-3")} />
                {!isCollapsed && (
                  <>
                    <span className="flex-1">{item.label}</span>
                    {'info' in item && item.info && <Icons.Info className="w-3.5 h-3.5 text-gray-400" />}
                    {'new' in item && item.new && <span className="text-xs font-bold text-purple-600 bg-purple-100 px-1.5 py-0.5 rounded-full ml-2">IA</span>}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className={cn("mt-4", isCollapsed ? "px-2" : "px-4")}>
          <button
            onClick={onToggle}
            className="w-full flex items-center p-2 text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md"
            aria-label={isCollapsed ? "Expandir menu" : "Recolher menu"}
          >
            {isCollapsed ? (
              <Icons.ChevronsRight className="w-5 h-5 mx-auto" />
            ) : (
              <>
                <Icons.ChevronsLeft className="w-5 h-5" />
                <span className="text-xs ml-3">Esconder menu</span>
              </>
            )}
          </button>
        </div>
      </nav>
      <div className="border-r border-gray-200 dark:border-gray-700">
        <div className="p-4 border-t border-gray-200 dark:border-gray-700">
          <NavLink
              to="/app/suporte"
              className={({ isActive }) =>
                  cn(
                  'flex items-center px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-md',
                  isCollapsed && 'justify-center',
                  isActive ? 'text-brand-blue bg-blue-50 dark:bg-gray-700/[0.5]' : ''
                  )
              }
              title={isCollapsed ? "Suporte" : undefined}
          >
            <Icons.Suporte className={cn("w-5 h-5", !isCollapsed && "mr-3")} />
            {!isCollapsed && <span>Suporte</span>}
          </NavLink>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;