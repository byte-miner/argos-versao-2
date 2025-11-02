import React from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import FloatingActionButton from '../FloatingActionButton';

const Layout: React.FC = () => {
  return (
    <div className="flex h-screen bg-light-gray">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Topbar />
        <main className="flex-1 overflow-x-hidden overflow-y-auto bg-light-gray p-6">
          <Outlet />
        </main>
        <FloatingActionButton />
      </div>
    </div>
  );
};

export default Layout;
