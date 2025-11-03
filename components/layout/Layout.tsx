import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import LayoutSkeleton from './LayoutSkeleton';

const Layout: React.FC = () => {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
        setLoading(false);
    }, 1500); // Simulate initial app load
    return () => clearTimeout(timer);
  }, []);

  if (loading) {
    return <LayoutSkeleton />;
  }

  return (
    <div className="flex h-screen w-screen text-gray-800 dark:text-gray-200">
      <div className="p-4">
        <Sidebar />
      </div>
      <main className="flex-1 overflow-x-hidden overflow-y-auto p-4 md:p-6">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;