import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import { Skeleton } from '../components/ui/Skeleton';
import api from '../lib/api';
import useUsers from '../hooks/useUsers';
import { AuditLogEntry } from '../types';

const INITIAL_FILTERS = {
    search: '',
    userId: '',
    action: '',
    resourceType: '',
    startDate: '',
    endDate: '',
};

const ACTION_OPTIONS = [
    { value: '', label: 'Todas as ações' },
    { value: 'created', label: 'Criações' },
    { value: 'updated', label: 'Atualizações' },
    { value: 'deleted', label: 'Exclusões' },
    { value: 'viewed', label: 'Visualizações' },
    { value: 'login', label: 'Logins' },
    { value: 'logout', label: 'Logouts' },
];

const RESOURCE_OPTIONS = [
    { value: '', label: 'Todos os recursos' },
    { value: 'processo', label: 'Processos' },
    { value: 'tarefa', label: 'Tarefas' },
    { value: 'contato', label: 'Contatos' },
    { value: 'atendimento', label: 'Atendimentos' },
    { value: 'documento', label: 'Documentos' },
    { value: 'usuario', label: 'Usuários' },
];

const actionIcon = (action: string): React.ReactElement => {
    const baseProps = { className: 'w-4 h-4' };

    switch (action) {
        case 'created':
            return <Icons.Plus {...baseProps} />;
        case 'updated':
            return <Icons.Edit {...baseProps} />;
        case 'deleted':
            return <Icons.Trash {...baseProps} />;
        case 'viewed':
            return <Icons.Eye {...baseProps} />;
        case 'login':
            return <Icons.Laptop {...baseProps} />;
        case 'logout':
            return <Icons.Cloud {...baseProps} />;
        default:
            return <Icons.Layers {...baseProps} />;
    }
};

const formatTimestamp = (timestamp: string) => {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
        return '—';
    }

    return date.toLocaleString('pt-BR', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
    });
};

const AuditLogs: React.FC = () => {
    const navigate = useNavigate();
    const { users } = useUsers();

    const [logs, setLogs] = useState<AuditLogEntry[]>([]);
    const [meta, setMeta] = useState<{ currentPage: number; lastPage: number; perPage: number; total: number } | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [filters, setFilters] = useState(() => ({ ...INITIAL_FILTERS }));

    const fetchLogs = async (page = 1, appliedFilters = filters) => {
        setLoading(true);
        try {
            const params: Record<string, string | number> = {
                page,
                per_page: 20,
            };

            if (appliedFilters.search) params.search = appliedFilters.search;
            if (appliedFilters.userId) params.user_id = appliedFilters.userId;
            if (appliedFilters.action) params.action = appliedFilters.action;
            if (appliedFilters.resourceType) params.resource_type = appliedFilters.resourceType;
            if (appliedFilters.startDate) params.start_date = appliedFilters.startDate;
            if (appliedFilters.endDate) params.end_date = appliedFilters.endDate;

            const response = await api.get('/audit-logs', { params });
            setLogs(response.data.data);
            setMeta({
                currentPage: response.data.meta.current_page,
                lastPage: response.data.meta.last_page,
                perPage: response.data.meta.per_page,
                total: response.data.meta.total,
            });
            setError(null);
        } catch (err) {
            console.error('Failed to fetch audit logs', err);
            setError('Não foi possível carregar os registros de auditoria.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLogs(1, INITIAL_FILTERS);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const hasFiltersApplied = useMemo(
        () =>
            Boolean(
                filters.search ||
                filters.userId ||
                filters.action ||
                filters.resourceType ||
                filters.startDate ||
                filters.endDate
            ),
        [filters]
    );

    const handleFilterSubmit = (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        fetchLogs(1);
    };

    const handleResetFilters = () => {
        setFilters({ ...INITIAL_FILTERS });
        fetchLogs(1, INITIAL_FILTERS);
    };

    const handleNavigate = (entry: AuditLogEntry) => {
        if (entry.resource.url) {
            navigate(entry.resource.url);
        }
    };

    const handlePageChange = (direction: 'prev' | 'next') => {
        if (!meta) {
            return;
        }

        const targetPage = direction === 'prev' ? meta.currentPage - 1 : meta.currentPage + 1;
        if (targetPage < 1 || targetPage > meta.lastPage) {
            return;
        }

        fetchLogs(targetPage);
    };

    const renderChanges = (entry: AuditLogEntry) => {
        if (!entry.changes || entry.changes.length === 0) {
            return null;
        }

        return (
            <div className="mt-3 space-y-1 text-xs text-gray-500 dark:text-gray-400">
                {entry.changes.map(change => (
                    <p key={`${entry.id}-${change.field}`}>
                        <span className="font-medium text-gray-700 dark:text-gray-200">{change.label ?? change.field}</span>{' '}
                        alterado de <span className="text-gray-700 dark:text-gray-200">{String(change.from ?? '—')}</span> para{' '}
                        <span className="text-gray-700 dark:text-gray-200">{String(change.to ?? '—')}</span>
                    </p>
                ))}
            </div>
        );
    };

    const renderContext = (entry: AuditLogEntry) => {
        const bits: string[] = [];
        if (entry.context?.ip) bits.push(`IP ${entry.context.ip}`);
        if (entry.context?.path) bits.push(`rota ${entry.context.path}`);
        if (entry.context?.userAgent) bits.push(`agente ${entry.context.userAgent}`);

        if (bits.length === 0) {
            return null;
        }

        return <p className="mt-3 text-[11px] text-gray-400 dark:text-gray-500">{bits.join(' · ')}</p>;
    };

    const renderEntry = (entry: AuditLogEntry) => (
        <li key={entry.id} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
            <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-700 text-brand-blue">
                    {actionIcon(entry.action)}
                </div>
                <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">{entry.summary}</p>
                        <span className="text-xs text-gray-500 dark:text-gray-400">{formatTimestamp(entry.timestamp)}</span>
                    </div>
                    <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 flex flex-wrap items-center gap-3">
                        {entry.user && (
                            <span>
                                Por <span className="text-gray-700 dark:text-gray-200 font-medium">{entry.user.name}</span>
                            </span>
                        )}
                        <span>
                            Recurso: <span className="text-gray-700 dark:text-gray-200 font-medium">{entry.resource.type}</span>
                            {entry.resource.label && ` • ${entry.resource.label}`}
                        </span>
                        {entry.resource.url && (
                            <button
                                type="button"
                                className="text-brand-blue font-medium hover:underline flex items-center gap-1"
                                onClick={() => handleNavigate(entry)}
                            >
                                <Icons.FolderSearch className="w-3.5 h-3.5" /> Abrir
                            </button>
                        )}
                    </div>
                    {renderChanges(entry)}
                    {renderContext(entry)}
                </div>
            </div>
        </li>
    );

    return (
        <ContentWrapper>
            <div className="p-6 space-y-6">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-light text-gray-800 dark:text-gray-100">Auditoria</h1>
                        <p className="text-sm text-gray-500 dark:text-gray-400">
                            Acompanhe logins, visualizações, criações e alterações realizadas pela equipe.
                        </p>
                    </div>
                    {hasFiltersApplied && (
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-3 py-1 text-xs font-medium text-brand-blue dark:bg-blue-900/30 dark:text-blue-200">
                            Filtros ativos
                        </span>
                    )}
                </div>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                            <Icons.Filter className="w-4 h-4" />
                            <span>Filtrar registros</span>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleFilterSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 block mb-1">Usuário</label>
                                <select
                                    value={filters.userId}
                                    onChange={(e) => setFilters(prev => ({ ...prev, userId: e.target.value }))}
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
                                >
                                    <option value="">Todos</option>
                                    {users.map(option => (
                                        <option key={option.id} value={option.id}>{option.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 block mb-1">Ação</label>
                                <select
                                    value={filters.action}
                                    onChange={(e) => setFilters(prev => ({ ...prev, action: e.target.value }))}
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
                                >
                                    {ACTION_OPTIONS.map(option => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 block mb-1">Recurso</label>
                                <select
                                    value={filters.resourceType}
                                    onChange={(e) => setFilters(prev => ({ ...prev, resourceType: e.target.value }))}
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
                                >
                                    {RESOURCE_OPTIONS.map(option => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 block mb-1">Pesquisar</label>
                                <input
                                    type="text"
                                    value={filters.search}
                                    onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                                    placeholder="Busque por ação, usuário, recurso..."
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 block mb-1">De</label>
                                <input
                                    type="date"
                                    value={filters.startDate}
                                    onChange={(e) => setFilters(prev => ({ ...prev, startDate: e.target.value }))}
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold uppercase text-gray-500 dark:text-gray-400 block mb-1">Até</label>
                                <input
                                    type="date"
                                    value={filters.endDate}
                                    onChange={(e) => setFilters(prev => ({ ...prev, endDate: e.target.value }))}
                                    className="w-full rounded-md border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-700 dark:text-gray-200"
                                />
                            </div>
                            <div className="md:col-span-2 xl:col-span-3 flex flex-wrap items-center justify-end gap-2">
                                <Button type="button" variant="ghost" onClick={handleResetFilters} disabled={!hasFiltersApplied}>
                                    Limpar
                                </Button>
                                <Button type="submit" variant="primary">
                                    Aplicar filtros
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                            <Icons.Layers className="w-4 h-4" />
                            <span>Histórico de ações</span>
                        </div>
                    </CardHeader>
                    <CardContent>
                        {loading ? (
                            <ul className="space-y-3">
                                {Array.from({ length: 4 }).map((_, index) => (
                                    <li key={index} className="rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-4 shadow-sm">
                                        <div className="flex items-start gap-3">
                                            <Skeleton className="w-9 h-9 rounded-full" />
                                            <div className="flex-1 space-y-2">
                                                <Skeleton className="h-4 w-3/4" />
                                                <Skeleton className="h-3 w-1/2" />
                                                <Skeleton className="h-3 w-full" />
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        ) : error ? (
                            <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                                {error}
                            </div>
                        ) : logs.length === 0 ? (
                            <div className="text-center py-12">
                                <Icons.FolderSearch className="w-10 h-10 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Nenhum registro encontrado para os filtros selecionados.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <ul className="space-y-3">
                                    {logs.map(renderEntry)}
                                </ul>
                                {meta && meta.lastPage > 1 && (
                                    <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400 pt-2 border-t border-gray-100 dark:border-gray-700">
                                        <span>
                                            Página {meta.currentPage} de {meta.lastPage} — {meta.total} eventos
                                        </span>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                onClick={() => handlePageChange('prev')}
                                                disabled={meta.currentPage === 1}
                                                className="flex items-center gap-1"
                                            >
                                                <Icons.ChevronsLeft className="w-4 h-4" />
                                                Anterior
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                onClick={() => handlePageChange('next')}
                                                disabled={meta.currentPage === meta.lastPage}
                                                className="flex items-center gap-1"
                                            >
                                                Próxima
                                                <Icons.ChevronsRight className="w-4 h-4" />
                                            </Button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </ContentWrapper>
    );
};

export default AuditLogs;
