import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Icons } from '../icons/Icons';
import { UiContentProvider } from '../../contexts/UiContentContext';
import UISlot from '../uiSlots/UISlot';
import UIModalSlot from '../uiSlots/UIModalSlot';

const Layout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const openMobileMenu = () => setMobileSidebarOpen(true);
  const closeMobileMenu = () => setMobileSidebarOpen(false);
  const goToNotifications = () => {
    closeMobileMenu();
    navigate('/app/notificacoes');
  };

  const mobileHeaderPadding: React.CSSProperties = {
    paddingTop: 'env(safe-area-inset-top, 0px)',
  };

  return (
    <UiContentProvider>
      <div className="min-h-screen w-full bg-slate-50 text-gray-800 transition-colors dark:bg-gray-950 dark:text-gray-200 lg:p-[2mm]">
        <div className="flex min-h-screen w-full flex-col lg:flex-row">
          <div className="hidden lg:flex lg:flex-col">
            <div className="sticky top-[2mm]">
              <Sidebar className="h-[calc(100vh-4mm)] shadow-lg dark:shadow-none" />
            </div>
          </div>

          {mobileSidebarOpen && (
            <div className="fixed inset-0 z-50 flex lg:hidden">
              <button
                type="button"
                aria-label="Fechar menu lateral"
                className="absolute inset-0 bg-black/40"
                onClick={closeMobileMenu}
              />
              <div className="relative ml-auto flex h-full w-64 max-w-[80vw] flex-col bg-white shadow-xl dark:bg-gray-900">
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

          <div className="flex w-full flex-1 flex-col lg:ml-[2mm]">
            <header
              className={`lg:hidden sticky top-0 z-40 flex min-h-[64px] w-full items-center justify-between border-b border-gray-200 px-4 py-3 text-gray-800 shadow-sm backdrop-blur supports-[backdrop-filter]:backdrop-blur dark:border-gray-800 dark:text-gray-200 ${
                mobileSidebarOpen ? 'bg-transparent shadow-none' : 'bg-white/95 dark:bg-gray-900/95'
              }`}
              style={mobileHeaderPadding}
            >
              <button
                type="button"
                onClick={openMobileMenu}
                className="inline-flex items-center justify-center rounded-full border border-gray-200 bg-white p-2 text-gray-700 shadow-sm transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-blue-400 dark:hover:text-blue-200"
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
                className="relative inline-flex items-center justify-center rounded-full border border-gray-200 bg-white p-2 text-gray-700 shadow-sm transition-colors hover:border-brand-blue hover:text-brand-blue dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:border-blue-400 dark:hover:text-blue-200"
                aria-label="Abrir notificações"
              >
                <Icons.Alertas className="h-5 w-5" />
              </button>
            </header>

            <main className="flex-1 px-3 pb-4 pt-3 sm:px-4 sm:pb-5 sm:pt-4 lg:px-0 lg:pb-[1.5mm] lg:pt-[1.5mm]">
              <div className="mx-auto w-full max-w-7xl space-y-3">
                <UISlot slot="header" />
                <Outlet />
              </div>
            </main>
          </div>
        </div>
      </div>
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
        <div className="pointer-events-auto w-full max-w-4xl">
          <UISlot slot="footer" />
        </div>
      </div>
      <UIModalSlot />
    </UiContentProvider>
  );

};

export default Layout;
