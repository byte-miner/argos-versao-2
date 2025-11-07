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
            <ol className="list-none p-0 inline-flex items-center text-gray-500 dark:text-gray-400">
                {pathnames.map((value, index) => {
                    const to = `/app/${pathnames.slice(0, index + 1).join('/')}`;
                    const isLast = index === pathnames.length - 1;
                    
                    const displayValue = breadcrumbNameMap[value] || (value.match(/^[0-9]+$/) && pathnames[index-1] === 'processos' ? 'Detalhe do Processo' : capitalize(value.replace(/-/g, ' ')));

                    return (
                        <li key={to} className="flex items-center">
                            {index > 0 && <Icons.ChevronsRight className="w-4 h-4 mx-1" />}
                            {isLast ? (
                                <span className="text-gray-700 dark:text-gray-300 font-medium">{displayValue}</span>
                            ) : (
                                <Link to={to} className="hover:text-brand-blue">{displayValue}</Link>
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
        <section className="space-y-2 sm:space-y-3">
            <Breadcrumb />
            <div className="rounded-lg border border-gray-200 bg-gray-50 shadow-sm dark:border-gray-800 dark:bg-gray-900/60">
                <div className="rounded-md bg-white p-3 shadow-sm dark:bg-gray-900/80 sm:p-4 lg:p-5">
                    {children}
                </div>
            </div>
        </section>
    );
};

export default ContentWrapper;
