
import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';

const Layout: React.FC = () => {
  return (
    <div className="flex h-screen w-screen p-4 pr-0 text-gray-800 dark:text-gray-200 gap-4">
      <Sidebar />
      <main className="flex-1 overflow-x-hidden overflow-y-auto pr-4">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
