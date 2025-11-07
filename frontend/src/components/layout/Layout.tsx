import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Icons } from '../icons/Icons';

const Layout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const openMobileMenu = () => setMobileSidebarOpen(true);
  const closeMobileMenu = () => setMobileSidebarOpen(false);
  const goToNotifications = () => {
    closeMobileMenu();
    navigate('/app/notificacoes');
  };

  return (
    <div className="min-h-screen w-full bg-transparent">
      <header
        className={`fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-gray-200 px-4 py-3 text-gray-800 shadow-sm backdrop-blur transition-colors dark:border-gray-800 dark:text-gray-200 lg:hidden ${
          mobileSidebarOpen ? 'bg-transparent shadow-none' : 'bg-white/90 dark:bg-gray-900/90'
        }`}
      >
        <button
          type="button"
          onClick={openMobileMenu}
          className="inline-flex items-center justify-center rounded-full border border-gray-200 bg-white p-2 text-gray-700 shadow-sm transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-blue-400 dark:hover:text-blue-200"
          aria-label="Abrir menu lateral"
        >
          <Icons.Menu className="h-5 w-5" />
        </button>

        {!mobileSidebarOpen && (
          <div className="flex flex-col items-center">
            <div className="flex items-center gap-2">
              <Icons.Layers className="h-5 w-5 text-brand-blue dark:text-blue-300" />
              <span className="text-lg font-semibold tracking-tight">Argos</span>
            </div>
            <span className="text-[11px] font-medium uppercase tracking-widest text-gray-500 dark:text-gray-400">
              Gestão · Performance · Excelência
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={goToNotifications}
          className="relative inline-flex items-center justify-center rounded-full border border-gray-200 bg-white p-2 text-gray-700 shadow-sm transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-blue-400 dark:hover:text-blue-200"
          aria-label="Abrir notificações"
        >
          <Icons.Alertas className="h-5 w-5" />
        </button>
      </header>

      <div className="flex min-h-screen w-full lg:flex-row">
        <Sidebar className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:w-72 lg:shrink-0 lg:flex-col lg:rounded-none lg:border-y-0 lg:border-l-0 lg:border-r lg:bg-white dark:lg:bg-gray-900" />

        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Fechar menu lateral"
              className="absolute inset-0 bg-black/40"
              onClick={closeMobileMenu}
            />
            <div className="relative ml-auto flex h-full w-72 max-w-[80vw] flex-col bg-white shadow-xl dark:bg-gray-900">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3 dark:border-gray-800">
                <div className="flex items-center gap-2">
                  <Icons.Layers className="h-5 w-5 text-brand-blue dark:text-blue-300" />
                  <div className="flex flex-col">
                    <span className="text-sm font-semibold text-gray-800 dark:text-gray-100">Argos</span>
                    <span className="text-[11px] uppercase tracking-widest text-gray-400 dark:text-gray-500">
                      Gestão · Performance · Excelência
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Fechar menu lateral"
                  onClick={closeMobileMenu}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition-colors hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:hover:bg-gray-700"
                >
                  <Icons.XCircle className="h-5 w-5" />
                </button>
              </div>
              <Sidebar
                isMobile
                className="h-full"
                onNavigate={closeMobileMenu}
                onClose={closeMobileMenu}
              />
            </div>
          </div>
        )}

        <div className="flex flex-1 flex-col px-4 pb-4 pt-16 text-gray-800 transition-colors dark:text-gray-200 lg:pl-6 lg:pt-4">
          <main className="flex-1 overflow-y-auto overflow-x-hidden">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  );
};

export default Layout;
