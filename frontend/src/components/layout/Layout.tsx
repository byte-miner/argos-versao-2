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
      <header className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-gray-200 bg-white/95 px-4 py-3 text-gray-800 shadow-sm backdrop-blur dark:border-gray-800 dark:bg-gray-900/90 lg:hidden">
        <button
          type="button"
          onClick={openMobileMenu}
          className="inline-flex items-center justify-center rounded-full border border-gray-200 bg-white p-2 text-gray-700 shadow-sm transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-blue-400 dark:hover:text-blue-200"
          aria-label="Abrir menu lateral"
        >
          <Icons.Menu className="h-5 w-5" />
        </button>

        <span className="text-lg font-semibold tracking-tight text-gray-800 dark:text-gray-100">
          Argos
        </span>

        <button
          type="button"
          onClick={goToNotifications}
          className="inline-flex items-center justify-center rounded-full border border-gray-200 bg-white p-2 text-gray-700 shadow-sm transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:border-blue-400 dark:hover:text-blue-200"
          aria-label="Abrir notificações"
        >
          <Icons.Alertas className="h-5 w-5" />
        </button>
      </header>

      <div className="flex min-h-screen w-full flex-col gap-4 px-4 pt-16 text-gray-800 transition-colors dark:text-gray-200 lg:flex-row lg:gap-4 lg:px-4 lg:pt-4 lg:pr-0">
        <Sidebar className="hidden lg:flex" />

        {mobileSidebarOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <button
              type="button"
              aria-label="Fechar menu lateral"
              className="absolute inset-0 bg-black/40"
              onClick={closeMobileMenu}
            />
            <div className="relative ml-auto h-full w-72 max-w-[80vw] bg-white shadow-xl dark:bg-gray-900">
              <Sidebar
                isMobile
                className="h-full"
                onNavigate={closeMobileMenu}
                onClose={closeMobileMenu}
              />
            </div>
          </div>
        )}

        <main className="flex-1 overflow-y-auto overflow-x-hidden pb-4">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
