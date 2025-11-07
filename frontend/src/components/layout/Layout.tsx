
import React from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Icons } from '../icons/Icons';
import { useAuth } from '../../hooks/useAuth';

const derivePageTitle = (pathname: string) => {
  const segments = pathname.split('/').filter(Boolean);
  if (segments.length <= 1) {
    return 'Painel';
  }

  const dictionary: Record<string, string> = {
    processos: 'Processos e Casos',
    atendimentos: 'Atendimentos',
    contatos: 'Contatos',
    tarefas: 'Tarefas',
    agenda: 'Agenda',
    financeiro: 'Financeiro',
    documentos: 'Documentos',
    indicadores: 'Indicadores',
    notificacoes: 'Notificações',
  };

  const last = segments[segments.length - 1];
  const mapped = dictionary[last];

  if (mapped) {
    return mapped;
  }

  if (last === 'novo') {
    return 'Novo Registro';
  }

  return last.replace(/-/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
};

const Layout: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const pageTitle = derivePageTitle(location.pathname);

  const initials = user?.name
    ? user.name
        .split(' ')
        .filter(Boolean)
        .map(part => part[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : 'AK';

  const handleOpenCommandPalette = () => {
    window.dispatchEvent(new CustomEvent('open-command-palette'));
  };

  return (
    <div className="flex h-screen w-screen gap-5 p-6 text-brand-ink transition-colors dark:text-gray-100">
      <Sidebar />
      <div className="flex flex-1 flex-col overflow-hidden rounded-3xl border border-white/70 bg-white/80 shadow-2xl shadow-gray-200/50 backdrop-blur dark:border-gray-800/70 dark:bg-gray-900/70 dark:shadow-none">
        <header className="sticky top-0 z-40 border-b border-white/70 bg-white/85 backdrop-blur-md dark:border-gray-800/60 dark:bg-gray-900/80">
          <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4">
            <div className="flex flex-col gap-1">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-gray-400 dark:text-gray-500">
                <span className="hidden rounded-full bg-brand-blue/10 px-2 py-0.5 text-brand-blue sm:inline-flex">Workspace</span>
                Argos
              </span>
              <h1 className="text-xl font-semibold text-brand-ink dark:text-gray-100">{pageTitle}</h1>
            </div>
            <div className="flex flex-1 items-center justify-end gap-3">
              <div className="relative hidden flex-1 items-center sm:flex">
                <Icons.Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                <input
                  type="search"
                  placeholder="Buscar processos, tarefas ou contatos..."
                  onFocus={handleOpenCommandPalette}
                  className="w-full rounded-full border border-gray-200 bg-white/80 pl-9 pr-4 py-2 text-sm text-brand-ink shadow-inner shadow-gray-200/40 outline-none transition-colors focus:border-brand-blue focus:ring-2 focus:ring-brand-blue/20 dark:border-gray-700 dark:bg-gray-900/70 dark:text-gray-100 dark:shadow-none dark:focus:border-blue-400"
                />
              </div>
              <button
                type="button"
                onClick={handleOpenCommandPalette}
                className="inline-flex items-center gap-2 rounded-full border border-brand-blue/30 bg-brand-blue/10 px-4 py-2 text-sm font-medium text-brand-blue transition-colors hover:bg-brand-blue hover:text-white dark:border-blue-400/40 dark:bg-blue-500/10 dark:text-blue-200 dark:hover:bg-blue-500/80 dark:hover:text-white"
              >
                <Icons.Plus className="h-4 w-4" />
                Ação rápida
              </button>
              <button
                type="button"
                onClick={() => navigate('/app/notificacoes')}
                className="rounded-full border border-gray-200 bg-white/70 p-2 text-gray-500 transition-colors hover:border-brand-blue/40 hover:text-brand-blue dark:border-gray-700 dark:bg-gray-900/70 dark:text-gray-400 dark:hover:border-blue-400/40 dark:hover:text-blue-200"
                title="Ver notificações"
              >
                <Icons.Alertas className="h-5 w-5" />
              </button>
              <div className="flex items-center gap-3 rounded-full border border-gray-200 bg-white/70 px-3 py-1.5 text-sm shadow-sm dark:border-gray-700 dark:bg-gray-900/70">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-blue/10 text-sm font-semibold text-brand-blue dark:bg-blue-500/20 dark:text-blue-200">
                  {initials}
                </div>
                <div className="hidden flex-col leading-snug sm:flex">
                  <span className="text-sm font-semibold text-brand-ink dark:text-gray-100">{user?.name ?? 'Usuário'}</span>
                  <span className="text-xs text-gray-500 dark:text-gray-400">{user?.email ?? 'carregando...'}</span>
                </div>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto px-6 py-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
