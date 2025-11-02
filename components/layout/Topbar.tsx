
import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icons } from '../icons/Icons';

const CommandPalette = ({ onClose }: { onClose: () => void }) => {
    const navigate = useNavigate();
    const modalRef = useRef<HTMLDivElement>(null);
    const [searchTerm, setSearchTerm] = useState('');

    const menuItems = [
        { label: 'Adicionar Processo', icon: Icons.Case, action: () => navigate('/app/processos/novo') },
        { label: 'Adicionar Tarefa', icon: Icons.Task, action: () => navigate('/app/agenda') },
        { label: 'Adicionar Evento', icon: Icons.Event, action: () => navigate('/app/agenda') },
        { label: 'Adicionar Contato', icon: Icons.Contact, action: () => navigate('/app/contatos') },
        { label: 'Adicionar Atendimento', icon: Icons.Atendimentos, action: () => navigate('/app/atendimentos') },
    ];
    
    const filteredItems = menuItems.filter(item => 
        item.label.toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Close on Escape key
    useEffect(() => {
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                onClose();
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [onClose]);
    
    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (modalRef.current && !modalRef.current.contains(event.target as Node)) {
                onClose();
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [onClose]);
    
    const handleItemClick = (action: () => void) => {
        action();
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-40 z-50 flex justify-center pt-20 backdrop-blur-sm">
            <div ref={modalRef} className="w-full max-w-xl bg-white rounded-lg shadow-2xl overflow-hidden animate-fade-in-down">
                <div className="flex items-center border-b p-3">
                    <Icons.Search className="w-5 h-5 text-gray-400" />
                    <input
                        type="text"
                        autoFocus
                        placeholder="Pesquisar ou iniciar uma ação..."
                        className="w-full bg-transparent border-0 pl-3 text-base text-gray-800 focus:outline-none focus:ring-0"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <div className="p-2">
                    <p className="px-2 py-1 text-xs font-semibold text-gray-500">AÇÕES RÁPIDAS</p>
                    <ul>
                        {filteredItems.length > 0 ? filteredItems.map((item, index) => (
                            <li key={index}>
                                <button
                                    onClick={() => handleItemClick(item.action)}
                                    className="w-full flex items-center px-3 py-2.5 text-sm text-gray-700 hover:bg-gray-100 rounded-md"
                                >
                                    <item.icon className="w-5 h-5 mr-3 text-gray-500" />
                                    {item.label}
                                </button>
                            </li>
                        )) : (
                            <li className="text-center text-sm text-gray-500 py-4">Nenhuma ação encontrada.</li>
                        )}
                    </ul>
                </div>
            </div>
             <style>{`
                @keyframes fade-in-down {
                    0% {
                        opacity: 0;
                        transform: translateY(-10px);
                    }
                    100% {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
                .animate-fade-in-down {
                    animation: fade-in-down 0.2s ease-out;
                }
            `}</style>
        </div>
    );
};


const Topbar: React.FC = () => {
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
        if ((event.metaKey || event.ctrlKey) && event.key === 'k') {
            event.preventDefault();
            setIsCommandPaletteOpen(prev => !prev);
        }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-6 shrink-0">
         <button
            onClick={() => setIsCommandPaletteOpen(true)}
            className="relative w-full max-w-sm text-left px-3 py-2 bg-light-gray border border-gray-200 rounded-md flex items-center justify-between transition-colors hover:border-brand-blue/50"
        >
            <div className="flex items-center">
                <Icons.Search className="w-4 h-4 text-gray-400" />
                <span className="ml-2 text-sm text-gray-500">Pesquisar ou iniciar uma ação...</span>
            </div>
            <kbd className="ml-4 font-sans text-xs font-semibold text-gray-400 border bg-white border-gray-300 rounded px-1.5 py-0.5 hidden sm:inline-block">
                Ctrl K
            </kbd>
        </button>
        <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
                <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
                    <Icons.Plus className="w-5 h-5" />
                </button>
                <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
                    <Icons.Alertas className="w-5 h-5" />
                </button>
                <button className="p-2 rounded-full hover:bg-gray-100 text-gray-500">
                    <Icons.Settings className="w-5 h-5" />
                </button>
            </div>
            <div className="h-8 w-px bg-gray-200"></div>
            <div className="flex items-center space-x-2 cursor-pointer">
                <span className="text-sm font-medium">fernando kerber</span>
                <Icons.ChevronDown className="w-4 h-4 text-gray-500" />
            </div>
        </div>
      </header>
      {isCommandPaletteOpen && <CommandPalette onClose={() => setIsCommandPaletteOpen(false)} />}
    </>
  );
};

export default Topbar;
