import React from 'react';
import { useLocation, Link } from 'react-router-dom';
import { Icons } from '../icons/Icons';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const Breadcrumb: React.FC = () => {
    const location = useLocation();
    const pathnames = location.pathname.split('/').filter(x => x && x !== 'app');

    const breadcrumbNameMap: { [key: string]: string } = {
        'processos': 'Processos e Casos',
        'novo': 'Novo',
        'contatos': 'Contatos',
        'agenda': 'Agenda',
        'financeiro': 'Financeiro',
        'atendimentos': 'Atendimentos',
        'documentos': 'Documentos',
        'indicadores': 'Indicadores',
        'notificacoes': 'Notificações',
        'suporte': 'Suporte',
    };
    
    if (pathnames.length === 0) {
        return null; // Don't show breadcrumb on dashboard
    }

    return (
        <nav className="mb-4 text-sm" aria-label="Breadcrumb">
            <ol className="inline-flex list-none items-center gap-2 rounded-full bg-white/70 px-4 py-2 text-xs font-medium text-gray-500 shadow-sm backdrop-blur dark:bg-gray-900/70 dark:text-gray-400">
                {pathnames.map((value, index) => {
                    const to = `/app/${pathnames.slice(0, index + 1).join('/')}`;
                    const isLast = index === pathnames.length - 1;
                    
                    const displayValue = breadcrumbNameMap[value] || (value.match(/^[0-9]+$/) && pathnames[index-1] === 'processos' ? 'Detalhe do Processo' : capitalize(value.replace(/-/g, ' ')));

                    return (
                        <li key={to} className="flex items-center gap-2">
                            {index > 0 && <Icons.ChevronsRight className="h-3 w-3 opacity-60" />}
                            {isLast ? (
                                <span className="text-brand-ink dark:text-gray-300">{displayValue}</span>
                            ) : (
                                <Link to={to} className="text-gray-500 transition-colors hover:text-brand-blue dark:hover:text-blue-300">
                                    {displayValue}
                                </Link>
                            )}
                        </li>
                    );
                })}
            </ol>
        </nav>
    );
};

const ContentWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return (
        <div className="space-y-4">
            <Breadcrumb />
            <div className="rounded-3xl border border-white/70 bg-white/80 p-6 shadow-xl shadow-gray-200/40 backdrop-blur dark:border-gray-700/70 dark:bg-gray-900/70 dark:shadow-none">
                {children}
            </div>
        </div>
    );
};

export default ContentWrapper;
