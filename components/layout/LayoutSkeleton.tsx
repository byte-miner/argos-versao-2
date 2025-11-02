import React from 'react';
import { Skeleton } from '../ui/Skeleton';
import { cn } from '../../lib/utils';

const SidebarSkeleton: React.FC<{ isCollapsed: boolean }> = ({ isCollapsed }) => (
    <aside className={cn(
        "bg-white flex flex-col border-r border-gray-200 transition-all duration-300",
        isCollapsed ? "w-20" : "w-60"
    )}>
        <div className="h-16 flex items-center justify-center border-b shrink-0 px-4">
            <Skeleton className={cn("h-6", isCollapsed ? "w-8" : "w-24")} />
        </div>
        <nav className="flex-1 py-4">
            <ul>
                {Array.from({ length: 9 }).map((_, i) => (
                    <li key={i} className="px-4 py-3">
                        <div className={cn("flex items-center", isCollapsed && "justify-center")}>
                            <Skeleton className="w-5 h-5 rounded-md" />
                            {!isCollapsed && <Skeleton className="h-4 w-3/4 ml-3" />}
                        </div>
                    </li>
                ))}
            </ul>
        </nav>
        <div className="p-4 border-t border-gray-200">
             <div className="px-4 py-2">
                <div className={cn("flex items-center", isCollapsed && "justify-center")}>
                    <Skeleton className="w-5 h-5 rounded-md" />
                    {!isCollapsed && <Skeleton className="h-4 w-20 ml-3" />}
                </div>
            </div>
        </div>
    </aside>
);

const TopbarSkeleton = () => (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
        <Skeleton className="h-9 w-full max-w-sm rounded-md" />
        <div className="flex items-center space-x-4">
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
            <Skeleton className="h-8 w-8 rounded-full" />
            <div className="h-8 w-px bg-gray-200"></div>
            <Skeleton className="h-6 w-24 rounded-md" />
        </div>
    </header>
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

const LayoutSkeleton: React.FC<{ isSidebarCollapsed: boolean }> = ({ isSidebarCollapsed }) => {
  return (
    <div className="flex h-screen bg-white text-gray-800 overflow-hidden">
      <SidebarSkeleton isCollapsed={isSidebarCollapsed} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <TopbarSkeleton />
        <ContentSkeleton />
      </div>
    </div>
  );
};

export default LayoutSkeleton;
