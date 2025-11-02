import React from 'react';
import { Icons } from '../icons/Icons';

const Topbar: React.FC = () => {
  return (
    <header className="bg-white border-b border-gray-200 h-16 flex items-center px-6 justify-between">
      <div className="flex items-center">
        {/* Can be used for breadcrumbs or page title */}
      </div>
      <div className="flex items-center space-x-4">
        <div className="relative">
          <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Pesquisar..."
            className="w-64 bg-light-gray border border-gray-200 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none"
          />
        </div>
        <button className="p-2 rounded-full hover:bg-gray-100">
          <Icons.Bell className="w-5 h-5 text-gray-600" />
        </button>
        <button className="p-2 rounded-full hover:bg-gray-100">
          <Icons.Settings className="w-5 h-5 text-gray-600" />
        </button>
        <div className="flex items-center space-x-2 cursor-pointer">
          <div className="w-8 h-8 rounded-full bg-gray-300 flex items-center justify-center">
            <Icons.User className="w-5 h-5 text-gray-600" />
          </div>
          <span className="text-sm font-medium text-gray-700">Fernando K.</span>
          <Icons.ChevronDown className="w-4 h-4 text-gray-500" />
        </div>
      </div>
    </header>
  );
};

export default Topbar;
