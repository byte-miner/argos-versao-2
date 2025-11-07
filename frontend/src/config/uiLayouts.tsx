import React from 'react';
import { Icons } from '../components/icons/Icons';
import { UiCampaign, UiSlot } from '../types';

export type LayoutFieldType = 'text' | 'textarea' | 'url' | 'color';

export type LayoutField = {
    name: string;
    label: string;
    type: LayoutFieldType;
    placeholder?: string;
    helperText?: string;
};

export type LayoutRenderHelpers = {
    onPrimaryAction?: () => void;
    onSecondaryAction?: () => void;
};

export type LayoutDefinition = {
    key: string;
    slot: UiSlot;
    label: string;
    description: string;
    defaultData: Record<string, string>;
    fields: LayoutField[];
    render: (data: Record<string, string>, helpers: LayoutRenderHelpers) => React.ReactNode;
};

const valueOrDefault = (data: Record<string, string>, key: string, fallback: string) =>
    data[key] ?? fallback;

export const UI_LAYOUTS: LayoutDefinition[] = [
    {
        key: 'header_announcement',
        slot: 'header',
        label: 'Aviso Institucional',
        description: 'Faixa leve com mensagem e link de ação.',
        defaultData: {
            title: 'Atualização importante no Argos',
            subtitle: 'Conheça os novos indicadores de performance disponíveis no painel.',
            ctaLabel: 'Ver novidades',
            ctaUrl: '/app/indicadores',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Descrição', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-2 rounded-md border border-blue-100 bg-gradient-to-r from-blue-50 via-white to-blue-50 px-4 py-3 text-sm text-gray-800 shadow-sm dark:border-blue-500/20 dark:from-blue-900/30 dark:via-gray-900 dark:to-blue-900/40 dark:text-gray-100 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-200">
                        <Icons.Info className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="font-semibold leading-tight">{valueOrDefault(data, 'title', 'Anúncio importante')}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-300">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-brand-blue/90"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Saiba mais')}
                    <Icons.ChevronRight className="h-4 w-4" />
                </button>
            </div>
        ),
    },
    {
        key: 'header_black_friday',
        slot: 'header',
        label: 'Faixa Black Friday',
        description: 'Estilo promocional com fundo escuro e destaques em dourado.',
        defaultData: {
            title: 'Semana Black Friday Argos',
            subtitle: 'Planos com 30% de desconto para novos clientes até domingo.',
            ctaLabel: 'Falar com consultor',
            ctaUrl: 'https://api.whatsapp.com/send?phone=5548999999999',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-2 rounded-md border border-yellow-500/40 bg-gradient-to-r from-gray-900 via-black to-gray-900 px-4 py-3 text-sm text-yellow-100 shadow-lg md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-500/20 text-yellow-300">
                        <Icons.Gift className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="font-semibold uppercase tracking-wide text-yellow-200">{valueOrDefault(data, 'title', 'Oferta especial')}</p>
                        <p className="text-xs text-yellow-100/90">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center gap-2 rounded-md bg-yellow-500 px-3 py-1.5 text-xs font-semibold text-gray-900 shadow-sm transition hover:bg-yellow-400"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Aproveitar agora')}
                    <Icons.ChevronRight className="h-4 w-4" />
                </button>
            </div>
        ),
    },
    {
        key: 'header_alert',
        slot: 'header',
        label: 'Aviso de Alerta',
        description: 'Faixa para avisos urgentes com destaque em vermelho.',
        defaultData: {
            title: 'Instabilidade detectada',
            subtitle: 'Estamos monitorando uma oscilação nos serviços de agenda. Atualizaremos em breve.',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
        ],
        render: (data) => (
            <div className="flex flex-col gap-2 rounded-md border border-red-500/30 bg-red-50 px-4 py-3 text-sm text-red-700 shadow-sm dark:border-red-500/40 dark:bg-red-950/60 dark:text-red-200 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <Icons.AlertTriangle className="h-5 w-5" />
                    <div>
                        <p className="font-semibold leading-tight">{valueOrDefault(data, 'title', 'Aviso importante')}</p>
                        <p className="text-xs text-red-600/80 dark:text-red-200/80">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
            </div>
        ),
    },
    {
        key: 'modal_showcase',
        slot: 'modal',
        label: 'Destaque de Recurso',
        description: 'Modal com imagem ilustrativa e CTA primária.',
        defaultData: {
            title: 'Novo painel de auditoria',
            body: 'Monitore alterações, acessos e interações em tempo real com filtros avançados.',
            ctaLabel: 'Abrir painel',
            ctaUrl: '/app/configuracoes/auditoria',
            accentColor: '#6366f1',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Descrição', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
            { name: 'accentColor', label: 'Cor de destaque', type: 'color' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-4 rounded-2xl bg-white p-6 text-gray-800 shadow-2xl dark:bg-gray-900 dark:text-gray-100 sm:w-[420px]">
                <div className="flex h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: `${valueOrDefault(data, 'accentColor', '#6366f1')}20`, color: valueOrDefault(data, 'accentColor', '#6366f1') }}>
                    <Icons.Sparkles className="h-6 w-6" />
                </div>
                <div className="space-y-2">
                    <h3 className="text-xl font-semibold">{valueOrDefault(data, 'title', 'Título do destaque')}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300">{valueOrDefault(data, 'body', '')}</p>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center justify-center gap-2 rounded-md bg-brand-blue px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Ver detalhes')}
                    <Icons.ChevronRight className="h-4 w-4" />
                </button>
            </div>
        ),
    },
    {
        key: 'modal_black_friday',
        slot: 'modal',
        label: 'Modal Black Friday',
        description: 'Modal com visual escuro e CTA chamativo.',
        defaultData: {
            title: 'Descontos exclusivos Black Friday',
            body: 'Assine um novo módulo Argos com 40% OFF apenas até 30/11.',
            ctaLabel: 'Quero aproveitar',
            ctaUrl: '#',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-gray-950 via-gray-900 to-gray-950 p-6 text-gray-100 shadow-2xl">
                <div className="flex items-center gap-3 text-yellow-400">
                    <Icons.Star className="h-5 w-5" />
                    <span className="text-xs font-semibold uppercase tracking-[0.3em]">Oferta limitada</span>
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-yellow-200">{valueOrDefault(data, 'title', 'Título da promoção')}</h3>
                <p className="mt-2 text-sm text-gray-200/80">{valueOrDefault(data, 'body', '')}</p>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="mt-6 w-full rounded-md bg-yellow-400 py-2 text-sm font-semibold text-gray-900 transition hover:bg-yellow-300"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Aproveitar agora')}
                </button>
            </div>
        ),
    },
    {
        key: 'modal_alert',
        slot: 'modal',
        label: 'Modal de Alerta',
        description: 'Modal para avisos institucionais com CTA secundário.',
        defaultData: {
            title: 'Atualização de privacidade',
            body: 'Leia atentamente as novas políticas de privacidade e confirme sua ciência.',
            primaryLabel: 'Ler documento',
            primaryUrl: '#',
            secondaryLabel: 'Agora não',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'primaryLabel', label: 'Texto ação principal', type: 'text' },
            { name: 'primaryUrl', label: 'Link ação principal', type: 'url' },
            { name: 'secondaryLabel', label: 'Texto ação secundária', type: 'text' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-gray-800 shadow-2xl dark:bg-gray-900 dark:text-gray-100">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/20 dark:text-red-300">
                    <Icons.ShieldAlert className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">{valueOrDefault(data, 'title', 'Comunicação oficial')}</h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{valueOrDefault(data, 'body', '')}</p>
                <div className="mt-6 flex flex-col gap-2">
                    <button
                        type="button"
                        onClick={helpers.onPrimaryAction}
                        className="w-full rounded-md bg-brand-blue py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-blue/90"
                    >
                        {valueOrDefault(data, 'primaryLabel', 'Ver documento')}
                    </button>
                    <button
                        type="button"
                        onClick={helpers.onSecondaryAction}
                        className="w-full rounded-md border border-gray-200 py-2 text-sm font-semibold text-gray-700 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                        {valueOrDefault(data, 'secondaryLabel', 'Depois')}
                    </button>
                </div>
            </div>
        ),
    },
    {
        key: 'footer_cta',
        slot: 'footer',
        label: 'Rodapé com CTA',
        description: 'Bloco claro com chamada para ação e botão.',
        defaultData: {
            title: 'Precisa de ajuda?',
            subtitle: 'A equipe Argos pode auxiliar na migração de dados e implantação.',
            ctaLabel: 'Agendar conversa',
            ctaUrl: 'https://cal.com/argos/help',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="mt-6 rounded-lg border border-gray-200 bg-white px-5 py-4 text-sm text-gray-800 shadow-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="font-semibold">{valueOrDefault(data, 'title', 'Entre em contato')}</p>
                        <p className="text-xs text-gray-600 dark:text-gray-400">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                    <button
                        type="button"
                        onClick={helpers.onPrimaryAction}
                        className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-blue/90"
                    >
                        <Icons.MessageCircle className="h-4 w-4" />
                        {valueOrDefault(data, 'ctaLabel', 'Falar com suporte')}
                    </button>
                </div>
            </div>
        ),
    },
    {
        key: 'footer_stats',
        slot: 'footer',
        label: 'Rodapé com Indicadores',
        description: 'Bloco com contadores resumidos e link secundário.',
        defaultData: {
            metricOneTitle: 'Processos ativos',
            metricOneValue: '128',
            metricTwoTitle: 'Tarefas concluídas hoje',
            metricTwoValue: '42',
            ctaLabel: 'Ver relatórios',
            ctaUrl: '/app/indicadores',
        },
        fields: [
            { name: 'metricOneTitle', label: 'Título métrica 1', type: 'text' },
            { name: 'metricOneValue', label: 'Valor métrica 1', type: 'text' },
            { name: 'metricTwoTitle', label: 'Título métrica 2', type: 'text' },
            { name: 'metricTwoValue', label: 'Valor métrica 2', type: 'text' },
            { name: 'ctaLabel', label: 'Texto link', type: 'text' },
            { name: 'ctaUrl', label: 'Link', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 px-5 py-4 text-sm text-gray-800 shadow-sm dark:border-gray-700 dark:bg-gray-900/60 dark:text-gray-100">
                <div className="grid gap-4 md:grid-cols-3 md:items-center">
                    <div>
                        <p className="text-xs uppercase tracking-widest text-gray-500 dark:text-gray-400">Resumo</p>
                        <p className="text-sm font-semibold">{valueOrDefault(data, 'metricOneTitle', '')}</p>
                        <p className="text-lg font-semibold text-brand-blue">{valueOrDefault(data, 'metricOneValue', '')}</p>
                    </div>
                    <div>
                        <p className="text-xs uppercase tracking-widest text-gray-500 dark:text-gray-400">Produtividade</p>
                        <p className="text-sm font-semibold">{valueOrDefault(data, 'metricTwoTitle', '')}</p>
                        <p className="text-lg font-semibold text-emerald-500">{valueOrDefault(data, 'metricTwoValue', '')}</p>
                    </div>
                    <button
                        type="button"
                        onClick={helpers.onPrimaryAction}
                        className="justify-self-start rounded-md border border-brand-blue px-3 py-1.5 text-xs font-semibold text-brand-blue transition hover:bg-brand-blue hover:text-white"
                    >
                        {valueOrDefault(data, 'ctaLabel', 'Explorar')}
                    </button>
                </div>
            </div>
        ),
    },
    {
        key: 'footer_notice',
        slot: 'footer',
        label: 'Aviso Institucional',
        description: 'Rodapé discreto para comunicações oficiais.',
        defaultData: {
            title: 'Aviso de manutenção programada',
            body: 'O Argos ficará indisponível no domingo das 02h às 04h para atualização de infraestrutura.',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
        ],
        render: (data) => (
            <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 shadow-sm dark:border-amber-500/30 dark:bg-amber-900/40 dark:text-amber-100">
                <div className="flex items-start gap-3">
                    <Icons.Info className="mt-0.5 h-4 w-4" />
                    <div>
                        <p className="font-semibold">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs">{valueOrDefault(data, 'body', '')}</p>
                    </div>
                </div>
            </div>
        ),
    },
];

export const layoutsBySlot = (slot: UiSlot): LayoutDefinition[] => UI_LAYOUTS.filter(layout => layout.slot === slot);

export const findLayout = (key?: string | null): LayoutDefinition | undefined =>
    UI_LAYOUTS.find(layout => layout.key === key);

export const mergeLayoutData = (campaign: UiCampaign, definition?: LayoutDefinition): Record<string, string> => {
    const base = definition?.defaultData ?? {};
    const payload = (campaign.layoutData ?? {}) as Record<string, string>;
    return { ...base, ...payload };
};
