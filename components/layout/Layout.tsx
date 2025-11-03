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
    // Add padding to top, left, bottom, but NOT right. This lets the flex container touch the right edge.
    <div className="flex h-screen w-screen p-4 pr-0 text-gray-800 dark:text-gray-200 gap-4">
      <Sidebar />
      {/* 
        The main content area is scrollable. Add the right padding here. 
        The content will be padded, but the scrollbar of the main element will be at the very edge.
      */}
      <main className="flex-1 overflow-x-hidden overflow-y-auto pr-4">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
