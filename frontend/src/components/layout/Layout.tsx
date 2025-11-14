import React, { useState } from 'react';
import { Outlet, useNavigate } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Icons } from '../icons/Icons';
import { UiContentProvider } from '../../contexts/UiContentContext';
import UISlot from '../uiSlots/UISlot';
import UIModalSlot from '../uiSlots/UIModalSlot';
import { cn } from '../../lib/utils';

const Layout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const navigate = useNavigate();

  const openMobileMenu = () => {
    setIsClosing(false);
    setMobileSidebarOpen(true);
  };
  
  const closeMobileMenu = () => {
    setIsClosing(true);
    setTimeout(() => {
      setMobileSidebarOpen(false);
      setIsClosing(false);
    }, 300); // Match animation duration
  };
  const goToNotifications = () => {
    closeMobileMenu();
    navigate('/app/notificacoes');
  };

  const mobileHeaderPadding: React.CSSProperties = {
    paddingTop: 'env(safe-area-inset-top, 0px)',
  };

  return (
    <UiContentProvider>
      <div className="min-h-screen w-full bg-slate-50 text-gray-800 transition-colors dark:bg-gray-950 dark:text-gray-200">
        <div className="bg-gray-100 dark:bg-[#0B0E18] flex w-full flex-col lg:flex-row min-h-screen transition-colors">
          <div className="hidden lg:block fixed left-0 top-0 h-screen py-3 pl-3 z-30">
            <div className="h-full">
              <Sidebar 
                className="h-full shadow-lg dark:shadow-none" 
                onCollapseChange={setSidebarCollapsed}
              />
            </div>
          </div>
          <div className={cn(
            "hidden lg:block flex-shrink-0 transition-all duration-300 ease-in-out",
            sidebarCollapsed ? "w-16" : "w-72"
          )}></div>

          {(mobileSidebarOpen || isClosing) && (
            <div className={cn(
              "fixed inset-0 z-50 flex lg:hidden",
              mobileSidebarOpen && !isClosing ? "animate-slide-in" : "animate-slide-out"
            )}>
              <button
                type="button"
                aria-label="Fechar menu lateral"
                className={cn(
                  "absolute inset-0 bg-black/40 transition-opacity duration-300",
                  mobileSidebarOpen && !isClosing ? "opacity-100" : "opacity-0"
                )}
                onClick={closeMobileMenu}
              />
              <div className={cn(
                "relative flex h-full w-64 max-w-[80vw] flex-col bg-white shadow-xl dark:bg-gray-900",
                mobileSidebarOpen && !isClosing ? "animate-sidebar-slide-in" : "animate-sidebar-slide-out"
              )}>
                <Sidebar
                  isMobile
                  className="h-full"
                  onNavigate={closeMobileMenu}
                  onClose={closeMobileMenu}
                />
              </div>
              <style>{`
                @keyframes slide-in {
                  from {
                    opacity: 0;
                  }
                  to {
                    opacity: 1;
                  }
                }
                @keyframes slide-out {
                  from {
                    opacity: 1;
                  }
                  to {
                    opacity: 0;
                  }
                }
                @keyframes sidebar-slide-in {
                  from {
                    transform: translateX(-100%);
                  }
                  to {
                    transform: translateX(0);
                  }
                }
                @keyframes sidebar-slide-out {
                  from {
                    transform: translateX(0);
                  }
                  to {
                    transform: translateX(-100%);
                  }
                }
                .animate-slide-in {
                  animation: slide-in 0.3s ease-in-out;
                  animation-fill-mode: forwards;
                }
                .animate-slide-out {
                  animation: slide-out 0.3s ease-in-out;
                  animation-fill-mode: forwards;
                }
                .animate-sidebar-slide-in {
                  animation: sidebar-slide-in 0.3s ease-in-out;
                  animation-fill-mode: forwards;
                }
                .animate-sidebar-slide-out {
                  animation: sidebar-slide-out 0.3s ease-in-out;
                  animation-fill-mode: forwards;
                }
              `}</style>
            </div>
          )}

          <div className={cn(
            "flex w-full flex-1 flex-col transition-all duration-300 ease-in-out",
            sidebarCollapsed ? "lg:ml-0" : "lg:ml-6"
          )}>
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
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-black rounded-md flex items-center justify-center">
                      <svg className="w-6 h-6 text-white" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
                        <path d="M12 2C12 2 8 4 6 7C5 8.5 5 10 6 11.5C8 14 12 16 12 16C12 16 16 14 18 11.5C19 10 19 8.5 18 7C16 4 12 2 12 2Z" fillRule="evenodd"/>
                        <path d="M12 22C12 22 8 20 6 17C5 15.5 5 14 6 12.5C8 10 12 8 12 8C12 8 16 10 18 12.5C19 14 19 15.5 18 17C16 20 12 22 12 22Z" fillRule="evenodd"/>
                        <path d="M2 12C2 12 4 8 7 6C8.5 5 10 5 11.5 6C14 8 16 12 16 12C16 12 14 16 11.5 18C10 19 8.5 19 7 18C4 16 2 12 2 12Z" fillRule="evenodd"/>
                        <path d="M22 12C22 12 20 16 17 18C15.5 19 14 19 12.5 18C10 16 8 12 8 12C8 12 10 8 12.5 6C14 5 15.5 5 17 6C20 8 22 12 22 12Z" fillRule="evenodd"/>
                      </svg>
                    </div>
                    <span className="text-base font-semibold text-gray-800 dark:text-gray-200">Argos</span>
                  </div>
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

            <main className={cn(
              "flex-1 pb-4 pt-3 transition-all duration-300 ease-in-out",
              sidebarCollapsed 
                ? "px-3 sm:px-4 lg:px-6" 
                : "px-3 sm:px-4 lg:px-0"
            )}>
              <div className={cn(
                "w-full space-y-3 transition-all duration-300 ease-in-out",
                sidebarCollapsed 
                  ? "" 
                  : "lg:mx-auto lg:max-w-[1600px]"
              )}>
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
