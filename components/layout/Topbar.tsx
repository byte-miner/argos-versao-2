import React from 'react';
import { Icons } from '../icons/Icons';
import Button from '../ui/Button';

const Topbar: React.FC = () => {
  return (
    <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
      <div className="relative w-full max-w-sm">
        <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Pesquisar contato, processo ou tarefa"
          className="w-full bg-light-gray border border-gray-200 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
        />
      </div>
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-2">
            <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
                <Icons.Plus className="w-5 h-5" />
            </button>
            <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
                {/* Fix: Changed incorrect icon name from `Icons.Bell` to `Icons.Alertas`. */}
                <Icons.Alertas className="w-5 h-5" />
            </button>
            <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
                <Icons.Settings className="w-5 h-5" />
            </button>
        </div>
        <div className="h-8 w-px bg-gray-200"></div>
        <div className="flex items-center space-x-2">
            <span className="text-sm font-medium">fernando kerber</span>
            <Icons.ChevronDown className="w-4 h-4 text-gray-500" />
        </div>
      </div>
    </header>
  );
};

export default Topbar;