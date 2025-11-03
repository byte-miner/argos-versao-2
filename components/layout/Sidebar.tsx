import React from 'react';
import { NavLink } from 'react-router-dom';
import { Icons } from '../icons/Icons';
import { cn } from '../../lib/utils';

const navItems = [
  { path: '/app', label: 'Área de trabalho', icon: Icons.Dashboard },
  { path: '/app/processos', label: 'Processos e casos', icon: Icons.Processos },
  { path: '/app/indicadores', label: 'Insights e indicadores', icon: Icons.Indicadores, new: true },
  { path: '/app/agenda', label: 'Agenda', icon: Icons.Agenda },
  { path: '/app/contatos', label: 'Contatos', icon: Icons.Contatos },
  { path: '/app/atendimentos', label: 'Atendimentos', icon: Icons.Atendimentos },
  { path: '/app/financeiro', label: 'Financeiro', icon: Icons.Financeiro },
  { path: '/app/documentos', label: 'Documentos', icon: Icons.Documentos },
  { path: '/app/suporte', label: 'Suporte', icon: Icons.Suporte },
];

const Sidebar: React.FC = () => {
  return (
    <aside className="bg-gray-50 dark:bg-gray-800 flex flex-col w-64 rounded-lg border border-gray-200 dark:border-gray-700 h-full shrink-0 overflow-hidden">
      <div className="p-4 h-16 flex items-center justify-between">
        <button className="flex items-center text-left p-1 -ml-1 rounded-md hover:bg-white dark:hover:bg-gray-700">
          <Icons.Layers className="w-6 h-6 mr-2 text-gray-700 dark:text-gray-300" />
          <span className="font-semibold text-sm text-gray-800 dark:text-gray-200">Argos</span>
        </button>
        <div className="flex items-center space-x-1">
            <button className="p-1 rounded-md hover:bg-white dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400">
                <Icons.ChevronsUpDown className="w-5 h-5" />
            </button>
             <button className="p-1 rounded-md hover:bg-white dark:hover:bg-gray-700 text-gray-500 dark:text-gray-400">
                <Icons.Alertas className="w-5 h-5" />
            </button>
        </div>
      </div>

      <nav className="flex-1 p-2 space-y-1 overflow-y-auto">
        <h3 className="px-3 pt-2 pb-1 text-sm font-normal text-gray-500 dark:text-gray-400">Home</h3>
        <ul>
          {navItems.map((item) => (
            <li key={item.path}>
              <NavLink
                to={item.path}
                end={item.path === '/app'}
                className={({ isActive }) =>
                  cn(
                    'flex items-center px-3 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-700 rounded-md',
                    isActive ? 'bg-gray-200 dark:bg-gray-700 text-gray-900 dark:text-gray-100' : ''
                  )
                }
              >
                <item.icon className="w-5 h-5 mr-3 text-gray-500 dark:text-gray-400" />
                <span className="flex-1">{item.label}</span>
                {'new' in item && item.new && <span className="text-xs font-bold text-purple-600 bg-purple-100 dark:bg-purple-900/50 dark:text-purple-300 px-1.5 py-0.5 rounded-full ml-2">IA</span>}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="p-2 border-t border-gray-200 dark:border-gray-700">
        <div className="flex items-center p-2 rounded-md cursor-pointer hover:bg-white dark:hover:bg-gray-700">
            <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-600 flex items-center justify-center font-bold text-gray-600 dark:text-gray-300 mr-3 shrink-0">
                FK
            </div>
            <div className="flex-1 overflow-hidden">
                <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 truncate">Account</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate">fernandokerber@gmail.com</p>
            </div>
            <Icons.ChevronsUpDown className="w-4 h-4 text-gray-500 dark:text-gray-400 ml-1" />
        </div>
        <p className="text-center text-xs text-gray-400 dark:text-gray-500 mt-2">Version v0.25.6</p>
      </div>
    </aside>
  );
};

export default Sidebar;
