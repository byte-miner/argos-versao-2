
import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icons } from './icons/Icons';
import { cn } from '../lib/utils';
import NewTaskModal from './modals/NewTaskModal';
import NewContactModal from './modals/NewContactModal';

const FloatingActionButton: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const navigate = useNavigate();
  const menuRef = useRef<HTMLDivElement>(null);

  const openTaskModal = () => {
    setIsTaskModalOpen(true);
    setIsOpen(false);
  };

  const openContactModal = () => {
    setIsContactModalOpen(true);
    setIsOpen(false);
  };

  const menuItems = [
    { label: 'Processo', icon: Icons.Case, action: () => navigate('/app/processos/novo') },
    { label: 'Caso', icon: Icons.Case, action: () => navigate('/app/processos/novo') },
    { label: 'Atendimento', icon: Icons.Atendimentos, action: () => navigate('/app/atendimentos') },
    { label: 'Tarefa', icon: Icons.Task, action: openTaskModal },
    { label: 'Evento', icon: Icons.Event, action: () => navigate('/app/agenda') },
    { label: 'Contato', icon: Icons.Contact, action: openContactModal },
  ];

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleItemClick = (action: () => void) => {
    action();
    setIsOpen(false);
  };

  return (
    <>
      <div className="fixed bottom-8 right-8 z-50" ref={menuRef}>
        {isOpen && (
          <div className="mb-4 bg-white rounded-lg shadow-xl border border-gray-200 py-2 w-48 dark:bg-gray-800 dark:border-gray-700">
            <ul>
              {menuItems.map((item, index) => (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => handleItemClick(item.action)}
                    className="w-full flex items-center px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 dark:text-gray-200 dark:hover:bg-gray-700"
                  >
                    <item.icon className="w-4 h-4 mr-3 text-gray-500 dark:text-gray-300" />
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <button
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          className={cn(
            'w-14 h-14 bg-brand-blue text-white rounded-full flex items-center justify-center shadow-lg hover:bg-brand-blue/90 transition-transform duration-300',
            isOpen ? 'rotate-45' : ''
          )}
        >
          <Icons.Plus className="w-7 h-7" />
        </button>
      </div>
      <NewTaskModal open={isTaskModalOpen} onClose={() => setIsTaskModalOpen(false)} />
      <NewContactModal open={isContactModalOpen} onClose={() => setIsContactModalOpen(false)} />
    </>
  );
};

export default FloatingActionButton;
