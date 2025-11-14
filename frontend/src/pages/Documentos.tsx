import React, { useState, useMemo, useEffect, useRef } from 'react';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { DocumentTemplate } from '../types';
import { formatDate } from '../lib/utils';
import { cn } from '../lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import { Skeleton } from '../components/ui/Skeleton';
import ContentWrapper from '../components/layout/ContentWrapper';
import api from '../lib/api';

type Category = 'Todos' | DocumentTemplate['category'];

const categoryConfig: Record<DocumentTemplate['category'], { icon: keyof typeof Icons; iconBg: string }> = {
    Contrato: { icon: 'Documentos', iconBg: 'bg-blue-500' },
    Procuração: { icon: 'FilePlus', iconBg: 'bg-emerald-500' },
    Notificação: { icon: 'Publicacoes', iconBg: 'bg-yellow-500' },
    Petição: { icon: 'Processos', iconBg: 'bg-red-500' },
    Declaração: { icon: 'Paperclip', iconBg: 'bg-brand-blue' },
};

const DocumentCardSkeleton: React.FC = () => (
    <Card className="flex flex-col">
        <CardHeader className="flex-row items-start gap-4 space-y-0">
            <Skeleton className="w-14 h-14 rounded-lg" />
            <div className="flex-1 space-y-2">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-3 w-1/4" />
            </div>
        </CardHeader>
        <CardContent className="flex-grow space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-5/6" />
        </CardContent>
        <div className="p-4 border-t dark:border-gray-700 flex justify-between items-center">
            <Skeleton className="h-4 w-1/3" />
            <Skeleton className="h-8 w-1/3" />
        </div>
    </Card>
);

const Documentos: React.FC = () => {
    const [templates, setTemplates] = useState<DocumentTemplate[]>([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [activeFilter, setActiveFilter] = useState<Category>('Todos');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [categoryDropdownOpen, setCategoryDropdownOpen] = useState(false);
    const categoryDropdownRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        let active = true;
        const fetchTemplates = async () => {
            setLoading(true);
            try {
                const response = await api.get<DocumentTemplate[]>('/document-templates');
                if (!active) {
                    return;
                }
                setTemplates(response.data);
                setError(null);
            } catch (err) {
                if (!active) {
                    return;
                }
                console.error('Failed to fetch document templates', err);
                setError('Não foi possível carregar os modelos de documentos.');
            } finally {
                if (active) {
                    setLoading(false);
                }
            }
        };

        fetchTemplates();
        return () => {
            active = false;
        };
    }, []);

    // Close category dropdown when clicking outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target as Node)) {
                setCategoryDropdownOpen(false);
            }
        };

        if (categoryDropdownOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [categoryDropdownOpen]);

    const categories: Category[] = ['Todos', 'Contrato', 'Procuração', 'Notificação', 'Petição', 'Declaração'];

    const filteredTemplates = useMemo(() => {
        return templates
            .filter(template => {
                if (activeFilter === 'Todos') return true;
                return template.category === activeFilter;
            })
            .filter(template =>
                template.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                template.description.toLowerCase().includes(searchTerm.toLowerCase())
            );
    }, [templates, searchTerm, activeFilter]);

    const getCategoryIcon = (category: DocumentTemplate['category']) => {
        const IconComponent = Icons[categoryConfig[category].icon];
        const iconBg = categoryConfig[category].iconBg;
        return (
            <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center`}>
                <IconComponent className="w-6 h-6 text-white" />
            </div>
        );
    };

    const renderContent = () => {
        if (loading) {
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <DocumentCardSkeleton key={i} />
                    ))}
                </div>
            );
        }

        if (error) {
            return (
                <Card>
                    <CardContent className="p-3 text-center text-sm text-red-500">
                        {error}
                    </CardContent>
                </Card>
            );
        }

        if (filteredTemplates.length === 0) {
            return (
                <div className="text-center py-8 sm:py-16 text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700">
                    <Icons.Documentos className="w-10 h-10 sm:w-12 sm:h-12 mx-auto mb-3 sm:mb-4 text-gray-300 dark:text-gray-600" />
                    <h3 className="text-base sm:text-lg font-medium">Nenhum modelo encontrado</h3>
                    <p className="text-sm sm:text-base">Tente ajustar sua busca ou filtros.</p>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                {filteredTemplates.map((template: DocumentTemplate) => (
                    <Card key={template.id} className="flex flex-col hover:shadow-md transition-shadow border-gray-300">
                        <CardHeader className="flex-row items-start gap-2 sm:gap-4 space-y-0 p-3 sm:p-4">
                            <div className="flex-shrink-0">
                                {getCategoryIcon(template.category)}
                            </div>
                            <div className="flex-1 min-w-0">
                                <CardTitle className="text-sm sm:text-base text-brand-blue cursor-pointer hover:underline truncate">{template.title}</CardTitle>
                                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{template.category}</p>
                            </div>
                            <Button variant="ghost" className="p-1 h-auto -mr-2 -mt-2 flex-shrink-0">
                                <Icons.MoreVertical className="w-4 h-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="flex-grow p-3 sm:p-4 pt-0">
                            <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 line-clamp-2">{template.description}</p>
                        </CardContent>
                        <div className="p-3 sm:p-4 border-t dark:border-gray-700 flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                            <span className="text-[10px] sm:text-xs">Atualizado em: {formatDate(template.lastUpdated)}</span>
                            <div className="flex items-center gap-2 w-full sm:w-auto">
                                <Button variant="secondary" className="text-xs px-2 sm:px-3 py-1 h-auto font-normal flex-1 sm:flex-initial">Editar</Button>
                                <Button variant="primary" className="text-xs px-2 sm:px-3 py-1 h-auto font-normal flex-1 sm:flex-initial">Usar</Button>
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        );
    };

    return (
        <ContentWrapper>
            <div className="p-2 sm:p-4">
                <div className="space-y-3 sm:space-y-4">
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
                        <h2 className="heading-2 text-xl sm:text-2xl">Modelos de Documentos</h2>
                        <Button variant="primary" className="px-3 sm:px-4 py-2 text-xs sm:text-sm w-full sm:w-auto">
                            <Icons.Plus className="w-4 h-4 mr-2" />
                            <span className="hidden sm:inline">CRIAR MODELO</span>
                            <span className="sm:hidden">CRIAR</span>
                        </Button>
                    </div>

                    <Card>
                        <CardContent className="p-2 sm:p-3">
                            <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                                <div className="relative flex-grow w-full">
                                    <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Pesquisar por título ou descrição..."
                                        className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-700 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                
                                {/* Desktop: Button Group */}
                                <div className="hidden md:flex space-x-1 bg-gray-200 dark:bg-gray-900 p-1 rounded-md flex-shrink-0">
                                    {categories.map(cat => (
                                        <button
                                            key={cat}
                                            onClick={() => setActiveFilter(cat)}
                                            className={cn(
                                                'px-2 sm:px-3 py-1 text-xs sm:text-sm rounded-md whitespace-nowrap',
                                                activeFilter === cat ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
                                            )}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>

                                {/* Mobile: Dropdown */}
                                <div className="relative md:hidden" ref={categoryDropdownRef}>
                                    <button
                                        type="button"
                                        onClick={() => setCategoryDropdownOpen(!categoryDropdownOpen)}
                                        className="w-full flex items-center justify-between gap-2 rounded-md bg-gray-200 dark:bg-gray-900 px-3 py-2 text-sm text-gray-700 dark:text-gray-300 border border-gray-300 dark:border-gray-700"
                                    >
                                        <span>{activeFilter}</span>
                                        <Icons.ChevronDown className={cn(
                                            "w-4 h-4 transition-transform duration-200",
                                            categoryDropdownOpen && 'rotate-180'
                                        )} />
                                    </button>
                                    {categoryDropdownOpen && (
                                        <div className="absolute top-full left-0 right-0 mt-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-md shadow-lg z-50 overflow-hidden animate-fade-in max-h-60 overflow-y-auto">
                                            {categories.map(cat => (
                                                <button
                                                    key={cat}
                                                    onClick={() => {
                                                        setActiveFilter(cat);
                                                        setCategoryDropdownOpen(false);
                                                    }}
                                                    className={cn(
                                                        'w-full text-left px-4 py-3 text-sm font-medium transition-colors border-b border-gray-100 dark:border-gray-700 last:border-b-0',
                                                        activeFilter === cat
                                                            ? 'bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100'
                                                            : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700'
                                                    )}
                                                >
                                                    {cat}
                                                </button>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {renderContent()}
                </div>
            </div>
        </ContentWrapper>
    );
};

export default Documentos;
