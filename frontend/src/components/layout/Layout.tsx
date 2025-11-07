
import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Icons } from '../icons/Icons';

const Layout: React.FC = () => {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full flex-col gap-4 p-4 text-gray-800 transition-colors dark:text-gray-200 lg:flex-row lg:pr-0">
      <Sidebar className="hidden lg:flex" />

      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-50 flex">
          <button
            type="button"
            aria-label="Fechar menu lateral"
            className="absolute inset-0 bg-black/40"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <div className="relative ml-auto h-full w-72 max-w-[80vw] bg-white shadow-xl dark:bg-gray-900">
            <Sidebar
              isMobile
              className="h-full"
              onNavigate={() => setMobileSidebarOpen(false)}
              onClose={() => setMobileSidebarOpen(false)}
            />
          </div>
        </div>
      )}

      <main className="flex-1 overflow-y-auto overflow-x-hidden">
        <div className="mb-4 flex items-center justify-between lg:hidden">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen(true)}
            className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 shadow-sm dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200"
          >
            <Icons.Menu className="h-5 w-5" />
            Menu
          </button>
        </div>
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
