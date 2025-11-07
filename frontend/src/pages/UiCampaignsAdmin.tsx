import React, { useEffect, useMemo, useState } from 'react';
import ContentWrapper from '../components/layout/ContentWrapper';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Icons } from '../components/icons/Icons';
import api from '../lib/api';
import { layoutsBySlot, findLayout, mergeLayoutData, LayoutDefinition } from '../config/uiLayouts';
import { markdownToHtml, sanitizeHtml } from '../lib/sanitize';
import { UiCampaign, UiCampaignCapping, UiCampaignContentType, UiSlot } from '../types';
import { useAuth } from '../hooks/useAuth';
import { useUiContent } from '../contexts/UiContentContext';

interface TenantOption {
    id: string;
    name: string;
    slug: string;
}

type SlotFilter = UiSlot | 'all';

type CampaignFormState = {
    id?: string;
    name: string;
    slot: UiSlot;
    contentType: UiCampaignContentType;
    content: string;
    layoutKey: string;
    layoutData: Record<string, string>;
    capping: UiCampaignCapping;
    isActive: boolean;
    priority: number;
    startsAt: string;
    endsAt: string;
    targetRoles: string[];
    targetTenants: string[];
};

const SLOT_OPTIONS: Array<{ label: string; value: UiSlot }> = [
    { label: 'Header fixo', value: 'header' },
    { label: 'Rodapé fixo', value: 'footer' },
    { label: 'Popup inicial', value: 'modal' },
];

const CONTENT_TYPE_OPTIONS: Array<{ label: string; value: UiCampaignContentType }> = [
    { label: 'Layout pré-definido', value: 'layout' },
    { label: 'HTML personalizado', value: 'html' },
    { label: 'Markdown', value: 'markdown' },
];

const CAPPING_OPTIONS: Array<{ label: string; value: UiCampaignCapping; helper?: string }> = [
    { label: 'Sempre exibir', value: 'always', helper: 'Reaparece a cada nova navegação.' },
    { label: 'Exibir apenas uma vez', value: 'once', helper: 'Após o usuário fechar ou interagir, não exibe novamente.' },
    { label: 'Uma vez por dia', value: 'once_per_day', helper: 'Reaparece somente no dia seguinte.' },
];

const ROLE_OPTIONS: Array<{ label: string; value: string }> = [
    { label: 'Administradores', value: 'administrador' },
    { label: 'Advogados', value: 'advogado' },
    { label: 'Estagiários', value: 'estagiario' },
];

const DEFAULT_FORM: CampaignFormState = {
    name: '',
    slot: 'header',
    contentType: 'layout',
    content: '',
    layoutKey: layoutsBySlot('header')[0]?.key ?? '',
    layoutData: layoutsBySlot('header')[0]?.defaultData ?? {},
    capping: 'always',
    isActive: true,
    priority: 0,
    startsAt: '',
    endsAt: '',
    targetRoles: [],
    targetTenants: [],
};

const toDateTimeLocal = (value?: string | null): string => {
    if (!value) {
        return '';
    }
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        return '';
    }
    const iso = date.toISOString();
    return iso.slice(0, 16);
};

const normalizeHtml = (form: CampaignFormState): string => {
    if (form.contentType === 'markdown') {
        return sanitizeHtml(markdownToHtml(form.content));
    }
    if (form.contentType === 'html') {
        return sanitizeHtml(form.content);
    }
    return '';
};

const UiCampaignsAdmin: React.FC = () => {
    const { user } = useAuth();
    const { refresh } = useUiContent();
    const [campaigns, setCampaigns] = useState<UiCampaign[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [slotFilter, setSlotFilter] = useState<SlotFilter>('all');
    const [formState, setFormState] = useState<CampaignFormState>(DEFAULT_FORM);
    const [isFormOpen, setIsFormOpen] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [tenants, setTenants] = useState<TenantOption[]>([]);
    const [tenantsLoading, setTenantsLoading] = useState(false);
    const [formError, setFormError] = useState<string | null>(null);

    const isEditing = Boolean(formState.id);

    const loadCampaigns = async () => {
        setLoading(true);
        try {
            const response = await api.get('/ui-campaigns', {
                params: {
                    per_page: 100,
                    slot: slotFilter !== 'all' ? slotFilter : undefined,
                },
            });
            const payload = Array.isArray(response.data?.data) ? response.data.data : response.data;
            setCampaigns(payload);
            setError(null);
        } catch (err) {
            console.error('Erro ao carregar campanhas', err);
            setError('Não foi possível carregar as campanhas.');
        } finally {
            setLoading(false);
        }
    };

    const loadTenants = async () => {
        setTenantsLoading(true);
        try {
            const response = await api.get<TenantOption[]>('/tenants');
            setTenants(response.data);
        } catch (err) {
            console.error('Erro ao carregar tenants', err);
        } finally {
            setTenantsLoading(false);
        }
    };

    useEffect(() => {
        loadCampaigns();
    }, [slotFilter]);

    useEffect(() => {
        loadTenants();
    }, []);

    const filteredCampaigns = useMemo(() => {
        if (slotFilter === 'all') {
            return campaigns;
        }
        return campaigns.filter(campaign => campaign.slot === slotFilter);
    }, [campaigns, slotFilter]);

    const openCreateForm = () => {
        const firstLayout = layoutsBySlot(DEFAULT_FORM.slot)[0];
        setFormState({
            ...DEFAULT_FORM,
            layoutKey: firstLayout?.key ?? '',
            layoutData: firstLayout?.defaultData ?? {},
        });
        setFormError(null);
        setIsFormOpen(true);
    };

    const openEditForm = (campaign: UiCampaign) => {
        const layoutDefinition = findLayout(campaign.layoutKey);
        setFormState({
            id: campaign.id,
            name: campaign.name,
            slot: campaign.slot,
            contentType: campaign.contentType,
            content: campaign.content ?? '',
            layoutKey: campaign.layoutKey ?? layoutsBySlot(campaign.slot)[0]?.key ?? '',
            layoutData: layoutDefinition ? mergeLayoutData(campaign, layoutDefinition) : (campaign.layoutData as Record<string, string>) ?? {},
            capping: campaign.capping,
            isActive: campaign.isActive,
            priority: campaign.priority ?? 0,
            startsAt: toDateTimeLocal(campaign.startsAt),
            endsAt: toDateTimeLocal(campaign.endsAt),
            targetRoles: campaign.targetRoles ?? [],
            targetTenants: campaign.targetTenants ?? [],
        });
        setFormError(null);
        setIsFormOpen(true);
    };

    const handleSlotChange = (slot: UiSlot) => {
        const defaultLayout = layoutsBySlot(slot)[0];
        setFormState(current => ({
            ...current,
            slot,
            layoutKey: defaultLayout?.key ?? '',
            layoutData: defaultLayout?.defaultData ?? {},
        }));
    };

    const handleLayoutChange = (layoutKey: string) => {
        const definition = findLayout(layoutKey);
        setFormState(current => ({
            ...current,
            layoutKey,
            layoutData: definition?.defaultData ?? {},
        }));
    };

    const handleChange = (field: keyof CampaignFormState, value: any) => {
        setFormState(current => ({
            ...current,
            [field]: value,
        }));
    };

    const handleLayoutFieldChange = (field: string, value: string) => {
        setFormState(current => ({
            ...current,
            layoutData: {
                ...current.layoutData,
                [field]: value,
            },
        }));
    };

    const payloadFromForm = (state: CampaignFormState) => {
        const body: any = {
            name: state.name,
            slot: state.slot,
            content_type: state.contentType,
            capping: state.capping,
            is_active: state.isActive,
            priority: Number(state.priority) || 0,
            starts_at: state.startsAt || null,
            ends_at: state.endsAt || null,
            target_roles: state.targetRoles.length ? state.targetRoles : null,
            target_tenants: state.targetTenants.length ? state.targetTenants : null,
        };

        if (state.contentType === 'layout') {
            body.layout_key = state.layoutKey;
            body.layout_data = state.layoutData;
            body.content = null;
        } else {
            body.content = state.content;
            body.layout_key = null;
            body.layout_data = null;
        }

        return body;
    };

    const handleSubmit = async (event: React.FormEvent) => {
        event.preventDefault();
        setIsSubmitting(true);
        setFormError(null);

        try {
            const body = payloadFromForm(formState);
            if (formState.id) {
                await api.put(`/ui-campaigns/${formState.id}`, body);
            } else {
                await api.post('/ui-campaigns', body);
            }
            setIsFormOpen(false);
            await loadCampaigns();
            await refresh();
        } catch (err: any) {
            console.error('Erro ao salvar campanha', err);
            const message = err?.response?.data?.message ?? 'Não foi possível salvar a campanha.';
            setFormError(message);
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleDelete = async (campaign: UiCampaign) => {
        if (!window.confirm(`Remover a campanha "${campaign.name}"?`)) {
            return;
        }
        try {
            await api.delete(`/ui-campaigns/${campaign.id}`);
            await loadCampaigns();
            await refresh();
        } catch (err) {
            console.error('Erro ao remover campanha', err);
            alert('Não foi possível remover a campanha.');
        }
    };

    const handleDuplicate = async (campaign: UiCampaign) => {
        try {
            await api.post(`/ui-campaigns/${campaign.id}/duplicate`);
            await loadCampaigns();
            await refresh();
        } catch (err) {
            console.error('Erro ao duplicar campanha', err);
            alert('Não foi possível duplicar a campanha.');
        }
    };

    const handleToggle = async (campaign: UiCampaign, nextState: boolean) => {
        try {
            await api.post(`/ui-campaigns/${campaign.id}/toggle`, { is_active: nextState });
            await loadCampaigns();
            await refresh();
        } catch (err) {
            console.error('Erro ao atualizar campanha', err);
            alert('Não foi possível atualizar o status.');
        }
    };

    const currentLayoutDefinition: LayoutDefinition | undefined = useMemo(() => {
        if (formState.contentType !== 'layout') {
            return undefined;
        }
        return findLayout(formState.layoutKey);
    }, [formState.contentType, formState.layoutKey]);

    const previewNode = useMemo(() => {
        if (formState.contentType === 'layout' && currentLayoutDefinition) {
            const data = { ...currentLayoutDefinition.defaultData, ...formState.layoutData };
            return (
                <div className="rounded-lg border border-dashed border-gray-300 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                    {currentLayoutDefinition.render(data, {})}
                </div>
            );
        }

        if (formState.contentType === 'html' || formState.contentType === 'markdown') {
            const html = normalizeHtml(formState);
            return (
                <div className="rounded-lg border border-dashed border-gray-300 bg-white p-4 dark:border-gray-700 dark:bg-gray-900">
                    <div className="prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: html }} />
                </div>
            );
        }

        return null;
    }, [formState, currentLayoutDefinition]);

    if (user?.role !== 'administrador') {
        return (
            <ContentWrapper>
                <div className="p-4">
                    <Card>
                        <CardContent className="p-4 text-sm text-red-500">
                            Apenas administradores podem gerenciar as campanhas dinâmicas.
                        </CardContent>
                    </Card>
                </div>
            </ContentWrapper>
        );
    }

    return (
        <ContentWrapper>
            <div className="space-y-4 p-4">
                <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div>
                        <h1 className="heading-2">Campanhas dinâmicas</h1>
                        <p className="body-muted">Gerencie mensagens em tempo real para header, footer e popup sem precisar de deploy.</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={loadCampaigns} disabled={loading}>
                            <Icons.Cloud className="mr-2 h-4 w-4" /> Atualizar
                        </Button>
                        <Button size="sm" onClick={openCreateForm}>
                            <Icons.Plus className="mr-2 h-4 w-4" /> Nova campanha
                        </Button>
                    </div>
                </div>

                {error && (
                    <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                        {error}
                    </div>
                )}

                <Card>
                    <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <CardTitle>Campanhas cadastradas</CardTitle>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                            <label className="flex items-center gap-2">
                                Slot:
                                <select
                                    value={slotFilter}
                                    onChange={event => setSlotFilter(event.target.value as SlotFilter)}
                                    className="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs dark:border-gray-700 dark:bg-gray-900"
                                >
                                    <option value="all">Todos</option>
                                    {SLOT_OPTIONS.map(option => (
                                        <option key={option.value} value={option.value}>{option.label}</option>
                                    ))}
                                </select>
                            </label>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="bg-gray-50 text-left text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                                    <tr>
                                        <th className="px-4 py-3 font-semibold">Campanha</th>
                                        <th className="px-4 py-3 font-semibold">Slot</th>
                                        <th className="px-4 py-3 font-semibold">Conteúdo</th>
                                        <th className="px-4 py-3 font-semibold">Capping</th>
                                        <th className="px-4 py-3 font-semibold">Janela</th>
                                        <th className="px-4 py-3 font-semibold">Métricas</th>
                                        <th className="px-4 py-3 font-semibold">Status</th>
                                        <th className="px-4 py-3 font-semibold text-right">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                                Carregando campanhas...
                                            </td>
                                        </tr>
                                    ) : filteredCampaigns.length === 0 ? (
                                        <tr>
                                            <td colSpan={8} className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                                                Nenhuma campanha encontrada para o filtro selecionado.
                                            </td>
                                        </tr>
                                    ) : (
                                        filteredCampaigns.map(campaign => (
                                            <tr key={campaign.id} className="border-t border-gray-200 text-sm dark:border-gray-800">
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-col">
                                                        <span className="font-medium text-gray-800 dark:text-gray-100">{campaign.name}</span>
                                                        <span className="text-xs text-gray-500 dark:text-gray-400">Prioridade {campaign.priority}</span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3 capitalize text-gray-700 dark:text-gray-300">{campaign.slot}</td>
                                                <td className="px-4 py-3 capitalize text-gray-700 dark:text-gray-300">{campaign.contentType}</td>
                                                <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                                                    {campaign.capping === 'always' && 'Sempre'}
                                                    {campaign.capping === 'once' && 'Uma vez'}
                                                    {campaign.capping === 'once_per_day' && '1 vez/dia'}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400">
                                                    {campaign.startsAt ? new Date(campaign.startsAt).toLocaleString('pt-BR') : 'Livre'}
                                                    {' '}–{' '}
                                                    {campaign.endsAt ? new Date(campaign.endsAt).toLocaleString('pt-BR') : 'sem data fim'}
                                                </td>
                                                <td className="px-4 py-3 text-xs text-gray-500 dark:text-gray-400">
                                                    <div>Impressões: {campaign.metrics?.impressions ?? 0}</div>
                                                    <div>Cliques: {campaign.metrics?.clicks ?? 0}</div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${campaign.isActive ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-200' : 'bg-gray-200 text-gray-600 dark:bg-gray-800 dark:text-gray-300'}`}>
                                                        {campaign.isActive ? 'Ativa' : 'Inativa'}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex justify-end gap-1">
                                                        <Button variant="ghost" size="sm" onClick={() => openEditForm(campaign)}>
                                                            <Icons.Edit className="h-4 w-4" />
                                                        </Button>
                                                        <Button variant="ghost" size="sm" onClick={() => handleDuplicate(campaign)}>
                                                            <Icons.Copy className="h-4 w-4" />
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => handleToggle(campaign, !campaign.isActive)}
                                                        >
                                                            {campaign.isActive ? <Icons.EyeOff className="h-4 w-4" /> : <Icons.Eye className="h-4 w-4" />}
                                                        </Button>
                                                        <Button variant="ghost" size="sm" onClick={() => handleDelete(campaign)}>
                                                            <Icons.Trash className="h-4 w-4" />
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {isFormOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-8">
                    <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-gray-900">
                        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
                            <div>
                                <h2 className="heading-3">{isEditing ? 'Editar campanha' : 'Nova campanha'}</h2>
                                <p className="body-muted">Defina conteúdo, segmentação e agenda da campanha.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsFormOpen(false)}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                                aria-label="Fechar formulário"
                            >
                                <Icons.X className="h-4 w-4" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="grid gap-6 px-6 py-6 md:grid-cols-[1fr,0.9fr]">
                            <div className="space-y-4">
                                <div className="grid gap-3">
                                    <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">Nome da campanha</label>
                                    <input
                                        type="text"
                                        value={formState.name}
                                        onChange={event => handleChange('name', event.target.value)}
                                        required
                                        className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-blue dark:border-gray-700 dark:bg-gray-900"
                                    />
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Slot
                                        <select
                                            value={formState.slot}
                                            onChange={event => handleSlotChange(event.target.value as UiSlot)}
                                            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                                        >
                                            {SLOT_OPTIONS.map(option => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                    <label className="flex flex-col gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Tipo de conteúdo
                                        <select
                                            value={formState.contentType}
                                            onChange={event => handleChange('contentType', event.target.value as UiCampaignContentType)}
                                            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                                        >
                                            {CONTENT_TYPE_OPTIONS.map(option => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                    </label>
                                </div>

                                {formState.contentType === 'layout' && (
                                    <div className="grid gap-3">
                                        <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                            Layout pré-definido
                                        </label>
                                        <select
                                            value={formState.layoutKey}
                                            onChange={event => handleLayoutChange(event.target.value)}
                                            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                                        >
                                            {layoutsBySlot(formState.slot).map(layout => (
                                                <option key={layout.key} value={layout.key}>{layout.label}</option>
                                            ))}
                                        </select>
                                        {currentLayoutDefinition && (
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{currentLayoutDefinition.description}</p>
                                        )}

                                        {currentLayoutDefinition && (
                                            <div className="mt-2 grid gap-3">
                                                {currentLayoutDefinition.fields.map(field => (
                                                    <label key={field.name} className="grid gap-1 text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                                        {field.label}
                                                        {field.type === 'textarea' ? (
                                                            <textarea
                                                                value={formState.layoutData[field.name] ?? ''}
                                                                onChange={event => handleLayoutFieldChange(field.name, event.target.value)}
                                                                rows={3}
                                                                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-blue dark:border-gray-700 dark:bg-gray-900"
                                                            />
                                                        ) : (
                                                            <input
                                                                type={field.type === 'color' ? 'color' : field.type === 'url' ? 'url' : 'text'}
                                                                value={formState.layoutData[field.name] ?? ''}
                                                                onChange={event => handleLayoutFieldChange(field.name, event.target.value)}
                                                                className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-blue dark:border-gray-700 dark:bg-gray-900"
                                                            />
                                                        )}
                                                        {field.helperText && <span className="text-[10px] text-gray-500 dark:text-gray-400">{field.helperText}</span>}
                                                    </label>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}

                                {(formState.contentType === 'html' || formState.contentType === 'markdown') && (
                                    <div className="grid gap-3">
                                        <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                            {formState.contentType === 'html' ? 'HTML personalizado' : 'Markdown'}
                                        </label>
                                        <textarea
                                            required
                                            value={formState.content}
                                            onChange={event => handleChange('content', event.target.value)}
                                            rows={10}
                                            className="rounded-md border border-gray-300 bg-white px-3 py-2 text-sm outline-none transition focus:border-brand-blue dark:border-gray-700 dark:bg-gray-900"
                                        />
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {formState.contentType === 'markdown'
                                                ? 'Suporte a títulos (#), destaques (**texto**), listas (- item) e links [texto](url).'
                                                : 'Evite scripts e estilos. O conteúdo é sanitizado automaticamente.'}
                                        </p>
                                    </div>
                                )}

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Capping
                                        <select
                                            value={formState.capping}
                                            onChange={event => handleChange('capping', event.target.value as UiCampaignCapping)}
                                            className="mt-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                                        >
                                            {CAPPING_OPTIONS.map(option => (
                                                <option key={option.value} value={option.value}>{option.label}</option>
                                            ))}
                                        </select>
                                        <span className="text-[10px] text-gray-500 dark:text-gray-400">
                                            {CAPPING_OPTIONS.find(option => option.value === formState.capping)?.helper}
                                        </span>
                                    </label>
                                    <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Prioridade
                                        <input
                                            type="number"
                                            value={formState.priority}
                                            onChange={event => handleChange('priority', Number(event.target.value))}
                                            className="mt-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                                        />
                                        <span className="text-[10px] text-gray-500 dark:text-gray-400">Maior prioridade prevalece.</span>
                                    </label>
                                </div>

                                <div className="grid gap-3 sm:grid-cols-2">
                                    <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Início
                                        <input
                                            type="datetime-local"
                                            value={formState.startsAt}
                                            onChange={event => handleChange('startsAt', event.target.value)}
                                            className="mt-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                                        />
                                    </label>
                                    <label className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">
                                        Fim
                                        <input
                                            type="datetime-local"
                                            value={formState.endsAt}
                                            onChange={event => handleChange('endsAt', event.target.value)}
                                            className="mt-1 rounded-md border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                                        />
                                    </label>
                                </div>

                                <div className="grid gap-3">
                                    <span className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">Segmentação</span>
                                    <div className="rounded-md border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900">
                                        <p className="text-[11px] font-semibold text-gray-500 dark:text-gray-400">Perfis</p>
                                        <div className="mt-2 flex flex-wrap gap-3 text-sm">
                                            {ROLE_OPTIONS.map(option => (
                                                <label key={option.value} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                                                    <input
                                                        type="checkbox"
                                                        checked={formState.targetRoles.includes(option.value)}
                                                        onChange={event => {
                                                            const checked = event.target.checked;
                                                            setFormState(current => ({
                                                                ...current,
                                                                targetRoles: checked
                                                                    ? [...current.targetRoles, option.value]
                                                                    : current.targetRoles.filter(role => role !== option.value),
                                                            }));
                                                        }}
                                                    />
                                                    {option.label}
                                                </label>
                                            ))}
                                        </div>
                                        <p className="mt-4 text-[11px] font-semibold text-gray-500 dark:text-gray-400">Tenants</p>
                                        <select
                                            multiple
                                            value={formState.targetTenants}
                                            onChange={event => {
                                                const values = Array.from(event.target.selectedOptions).map(option => option.value);
                                                handleChange('targetTenants', values);
                                            }}
                                            className="mt-2 h-24 w-full rounded-md border border-gray-300 bg-white px-2 py-2 text-xs dark:border-gray-700 dark:bg-gray-900"
                                        >
                                            {tenantsLoading && <option>Carregando...</option>}
                                            {!tenantsLoading && tenants.length === 0 && <option>Nenhum tenant cadastrado</option>}
                                            {tenants.map(tenant => (
                                                <option key={tenant.id} value={tenant.id}>{tenant.name}</option>
                                            ))}
                                        </select>
                                        <p className="mt-2 text-[10px] text-gray-500 dark:text-gray-400">Deixe em branco para aplicar a todos os perfis/tenants.</p>
                                    </div>
                                </div>

                                <label className="mt-2 flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                                    <input
                                        type="checkbox"
                                        checked={formState.isActive}
                                        onChange={event => handleChange('isActive', event.target.checked)}
                                    />
                                    Campanha ativa
                                </label>

                                {formError && (
                                    <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-200">
                                        {formError}
                                    </div>
                                )}

                                <div className="flex flex-wrap justify-end gap-2 pt-2">
                                    <Button variant="ghost" size="sm" type="button" onClick={() => setIsFormOpen(false)}>
                                        Cancelar
                                    </Button>
                                    <Button size="sm" type="submit" disabled={isSubmitting}>
                                        {isSubmitting ? 'Salvando...' : isEditing ? 'Atualizar campanha' : 'Criar campanha'}
                                    </Button>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400">Preview</h3>
                                    <p className="text-[11px] text-gray-500 dark:text-gray-400">Visualização aproximada do conteúdo renderizado.</p>
                                    <div className="mt-3">
                                        {previewNode ?? (
                                            <div className="rounded-md border border-dashed border-gray-300 bg-white p-4 text-center text-xs text-gray-400 dark:border-gray-700 dark:bg-gray-900">
                                                Selecione um layout ou insira conteúdo para visualizar.
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </ContentWrapper>
    );
};

export default UiCampaignsAdmin;
