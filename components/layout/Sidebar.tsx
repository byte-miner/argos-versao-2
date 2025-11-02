import React from 'react';
import { NavLink } from 'react-router-dom';
import { Icons } from '../icons/Icons';
import { cn } from '../../lib/utils';

interface NavItemProps {
  to: string;
  icon: React.ElementType;
  label: string;
}

const NavItem: React.FC<NavItemProps> = ({ to, icon: Icon, label }) => {
  return (
    <NavLink
      to={to}
      className={({ isActive }) =>
        cn(
          'flex items-center px-4 py-2.5 text-sm font-medium rounded-md transition-colors',
          isActive
            ? 'bg-blue-100 text-brand-blue'
            : 'text-gray-600 hover:bg-gray-100'
        )
      }
    >
      <Icon className="w-5 h-5 mr-3" />
      <span>{label}</span>
    </NavLink>
  );
};

const Sidebar: React.FC = () => {
  const navItems = [
    { to: '/app', icon: Icons.Home, label: 'Área de trabalho' },
    { to: '/app/agenda', icon: Icons.Calendar, label: 'Agenda' },
    { to: '/app/contatos', icon: Icons.Contact, label: 'Contatos' },
    { to: '/app/atendimentos', icon: Icons.Atendimentos, label: 'Atendimentos' },
    { to: '/app/processos', icon: Icons.Case, label: 'Processos e casos' },
    { to: '/app/publicacoes', icon: Icons.Paperclip, label: 'Publicações' },
    { to: '/app/financeiro', icon: Icons.DollarSign, label: 'Financeiro' },
    { to: '/app/documentos', icon: Icons.Folder, label: 'Documentos' },
    { to: '/app/indicadores', icon: Icons.BarChart, label: 'Indicadores' },
    { to: '/app/suporte', icon: Icons.HelpCircle, label: 'Suporte' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div className="h-16 flex items-center px-4 border-b border-gray-200">
        <h1 className="text-xl font-bold text-brand-blue">JurídicoSaaS</h1>
      </div>
      <nav className="flex-1 p-4 space-y-2">
        {navItems.map((item) => (
          <NavItem key={item.to} {...item} />
        ))}
      </nav>
      <div className="p-4 border-t border-gray-200">
         <NavItem to="/login" icon={Icons.Logout} label="Sair" />
      </div>
    </aside>
  );
};

export default Sidebar;
