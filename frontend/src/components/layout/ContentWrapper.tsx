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

    // return (
    //     <nav className="mb-3 text-xs sm:text-sm" aria-label="Breadcrumb">
    //         <ol className="inline-flex list-none items-center p-0 text-gray-500 dark:text-gray-400">
    //             {pathnames.map((value, index) => {
    //                 const to = `/app/${pathnames.slice(0, index + 1).join('/')}`;
    //                 const isLast = index === pathnames.length - 1;
                    
    //                 const displayValue = breadcrumbNameMap[value] || (value.match(/^[0-9]+$/) && pathnames[index-1] === 'processos' ? 'Detalhe do Processo' : capitalize(value.replace(/-/g, ' ')));

    //                 return (
    //                     <li key={to} className="flex items-center">
    //                         {index > 0 && <Icons.ChevronsRight className="w-4 h-4 mx-1" />}
    //                         {isLast ? (
    //                             <span className="text-gray-700 dark:text-gray-300 font-medium">{displayValue}</span>
    //                         ) : (
    //                             <Link to={to} className="hover:text-brand-blue">{displayValue}</Link>
    //                         )}
    //                     </li>
    //                 );
    //             })}
    //         </ol>
    //     </nav>
    // );
};

const ContentWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    return (
        <section className="space-y-2 sm:space-y-3">
            <Breadcrumb />
            <div className="rounded-md border border-gray-200/80 bg-white p-3 shadow-sm dark:border-[#1C222D] dark:bg-[#1C222D] sm:p-4 lg:rounded-lg lg:p-5">
                {children}
            </div>
        </section>
    );
};

export default ContentWrapper;
