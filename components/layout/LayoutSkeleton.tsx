import React from 'react';
import { Skeleton } from '../ui/Skeleton';
import { cn } from '../../lib/utils';

const SidebarSkeleton: React.FC = () => (
    <aside className="bg-light-gray dark:bg-gray-800 flex flex-col w-64 rounded-xl shadow-md h-full shrink-0 overflow-hidden">
        <div className="p-4 h-16 flex items-center justify-between border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center">
                <Skeleton className="w-6 h-6 mr-2 rounded-md" />
                <Skeleton className="h-5 w-32" />
            </div>
            <div className="flex items-center space-x-2">
                <Skeleton className="h-6 w-6 rounded-md" />
                <Skeleton className="h-6 w-6 rounded-md" />
            </div>
        </div>
        <div className="p-2 border-b border-gray-200 dark:border-gray-700">
            <Skeleton className="h-9 w-full rounded-md" />
        </div>
        <nav className="flex-1 p-2 space-y-1">
            <Skeleton className="h-4 w-1/4 mb-2 ml-3" />
            {Array.from({ length: 9 }).map((_, i) => (
                <div key={i} className="px-3 py-2">
                    <div className="flex items-center">
                        <Skeleton className="w-5 h-5 rounded-md" />
                        <Skeleton className="h-4 w-3/4 ml-3" />
                    </div>
                </div>
            ))}
        </nav>
        <div className="p-2 border-t border-gray-200 dark:border-gray-700">
             <div className="p-2">
                <div className="flex items-center">
                    <Skeleton className="w-8 h-8 rounded-full" />
                    <div className="flex-1 ml-3 space-y-1">
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                </div>
            </div>
             <Skeleton className="h-3 w-20 mx-auto mt-2" />
        </div>
    </aside>
);

const ContentSkeleton = () => (
    <main className="flex-1 p-6">
        <div className="flex justify-between items-center mb-6">
            <Skeleton className="h-8 w-48" />
        </div>
        <div className="space-y-6">
            <Skeleton className="h-48 w-full rounded-lg" />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Skeleton className="h-64 w-full rounded-lg" />
                <Skeleton className="h-64 w-full rounded-lg" />
            </div>
        </div>
    </main>
);

const LayoutSkeleton: React.FC = () => {
  return (
    <div className="flex h-screen w-screen text-gray-800 dark:text-gray-200">
      <div className="p-4">
        <SidebarSkeleton />
      </div>
      <ContentSkeleton />
    </div>
  );
};

export default LayoutSkeleton;