import React, { useState, useMemo, useEffect } from 'react';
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

const categoryConfig: Record<DocumentTemplate['category'], { icon: keyof typeof Icons; color: string }> = {
    Contrato: { icon: 'Documentos', color: 'text-blue-500' },
    Procuração: { icon: 'FilePlus', color: 'text-green-500' },
    Notificação: { icon: 'Publicacoes', color: 'text-yellow-500' },
    Petição: { icon: 'Processos', color: 'text-red-500' },
    Declaração: { icon: 'Paperclip', color: 'text-purple-500' },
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
        const color = categoryConfig[category].color;
        return <IconComponent className={`w-8 h-8 ${color}`} />;
    };

    const renderContent = () => {
        if (loading) {
            return (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <DocumentCardSkeleton key={i} />
                    ))}
                </div>
            );
        }

        if (error) {
            return (
                <Card>
                    <CardContent className="p-6 text-center text-sm text-red-500">
                        {error}
                    </CardContent>
                </Card>
            );
        }

        if (filteredTemplates.length === 0) {
            return (
                <div className="text-center py-16 text-gray-500 dark:text-gray-400 bg-white dark:bg-gray-800 rounded-lg border dark:border-gray-700">
                    <Icons.Documentos className="w-12 h-12 mx-auto mb-4 text-gray-300 dark:text-gray-600" />
                    <h3 className="text-lg font-medium">Nenhum modelo encontrado</h3>
                    <p>Tente ajustar sua busca ou filtros.</p>
                </div>
            );
        }

        return (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTemplates.map((template: DocumentTemplate) => (
                    <Card key={template.id} className="flex flex-col hover:shadow-md transition-shadow">
                        <CardHeader className="flex-row items-start gap-4 space-y-0">
                            <div className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg">
                                {getCategoryIcon(template.category)}
                            </div>
                            <div className="flex-1">
                                <CardTitle className="text-base text-brand-blue cursor-pointer hover:underline">{template.title}</CardTitle>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{template.category}</p>
                            </div>
                            <Button variant="ghost" className="p-1 h-auto -mr-2 -mt-2">
                                <Icons.MoreVertical className="w-4 h-4" />
                            </Button>
                        </CardHeader>
                        <CardContent className="flex-grow">
                            <p className="text-sm text-gray-600 dark:text-gray-300">{template.description}</p>
                        </CardContent>
                        <div className="p-4 border-t dark:border-gray-700 flex justify-between items-center text-xs text-gray-500 dark:text-gray-400">
                            <span>Atualizado em: {formatDate(template.lastUpdated)}</span>
                            <div className="flex items-center space-x-2">
                                <Button variant="secondary" className="text-xs px-2 py-1 h-auto font-normal">Editar</Button>
                                <Button variant="primary" className="text-xs px-2 py-1 h-auto font-normal">Usar</Button>
                            </div>
                        </div>
                    </Card>
                ))}
            </div>
        );
    };

    return (
        <ContentWrapper>
            <div className="p-6">
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <h2 className="text-2xl font-light text-gray-800 dark:text-gray-200">Modelos de Documentos</h2>
                        <div className="flex items-center space-x-2">
                            <Button variant="primary" className="px-4 py-2">
                                <Icons.Plus className="w-4 h-4 mr-2" />
                                CRIAR MODELO
                            </Button>
                        </div>
                    </div>

                    <Card>
                        <CardContent className="p-4">
                            <div className="flex items-center space-x-2">
                                <div className="relative flex-grow">
                                    <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                                    <input
                                        type="text"
                                        placeholder="Pesquisar por título ou descrição..."
                                        className="w-full bg-light-gray dark:bg-gray-700 border border-gray-200 dark:border-gray-600 rounded-md pl-9 pr-4 py-2 text-sm focus:outline-none"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                    />
                                </div>
                                <div className="flex space-x-1 bg-gray-100 dark:bg-gray-900 p-1 rounded-md">
                                    {categories.map(cat => (
                                        <button
                                            key={cat}
                                            onClick={() => setActiveFilter(cat)}
                                            className={cn(
                                                'px-3 py-1 text-sm rounded-md',
                                                activeFilter === cat ? 'bg-white dark:bg-gray-700 shadow' : 'text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700/50'
                                            )}
                                        >
                                            {cat}
                                        </button>
                                    ))}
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
