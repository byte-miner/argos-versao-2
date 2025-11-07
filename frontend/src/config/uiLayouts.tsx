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
        key: 'header_flash_sale',
        slot: 'header',
        label: 'Promoção relâmpago',
        description: 'Destaque promoções por tempo limitado ou cupons especiais.',
        defaultData: {
            title: 'Promoção por tempo limitado',
            subtitle: 'Garanta 25% OFF no módulo Financeiro até sexta-feira.',
            ctaLabel: 'Ativar oferta',
            ctaUrl: '/app/financeiro',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-2 rounded-md border border-rose-500/40 bg-gradient-to-r from-rose-600 via-rose-500 to-rose-600 px-4 py-3 text-sm text-white shadow-lg md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white/20 text-white">
                        <Icons.Clock className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="font-semibold leading-tight">{valueOrDefault(data, 'title', 'Oferta especial')}</p>
                        <p className="text-xs text-white/90">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-rose-600 shadow-sm transition hover:bg-rose-100"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Aproveitar agora')}
                    <Icons.ChevronRight className="h-4 w-4" />
                </button>
            </div>
        ),
    },
    {
        key: 'header_upgrade_plan',
        slot: 'header',
        label: 'Upgrade de plano',
        description: 'Promova o upsell para um plano superior com benefícios claros.',
        defaultData: {
            title: 'Atualize para o Plano Enterprise',
            subtitle: 'Dashboards avançados, suporte prioritário e automações exclusivas.',
            ctaLabel: 'Comparar planos',
            ctaUrl: '/app/configuracoes?tab=planos',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-2 rounded-md border border-violet-200 bg-gradient-to-r from-violet-50 via-white to-violet-100 px-4 py-3 text-sm text-gray-800 shadow-sm dark:border-violet-500/30 dark:from-violet-900/30 dark:via-gray-900 dark:to-violet-900/50 dark:text-violet-100 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-violet-500/15 text-violet-600 dark:bg-violet-500/20 dark:text-violet-200">
                        <Icons.Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="font-semibold leading-tight">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-300">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center gap-2 rounded-md border border-violet-500 px-3 py-1.5 text-xs font-semibold text-violet-600 transition hover:bg-violet-500 hover:text-white dark:text-violet-200"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Ver vantagens')}
                </button>
            </div>
        ),
    },
    {
        key: 'header_release_notes',
        slot: 'header',
        label: 'Novidades do produto',
        description: 'Compartilhe releases recentes ou novidades do mês.',
        defaultData: {
            title: 'Novidades de novembro',
            subtitle: 'Boards Kanban, filtros avançados de tarefas e integração com agenda externa.',
            ctaLabel: 'Ler release notes',
            ctaUrl: 'https://argosapp.com/releases',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-2 rounded-md border border-sky-200 bg-white px-4 py-3 text-sm text-gray-800 shadow-sm dark:border-sky-500/20 dark:bg-gray-900 dark:text-gray-100 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500/15 text-sky-600 dark:bg-sky-500/20 dark:text-sky-200">
                        <Icons.Info className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="font-semibold leading-tight">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-300">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center gap-2 rounded-md bg-sky-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-sky-400"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Ver novidades')}
                </button>
            </div>
        ),
    },
    {
        key: 'header_integration_highlight',
        slot: 'header',
        label: 'Integração em destaque',
        description: 'Comunique integrações ou parcerias disponíveis.',
        defaultData: {
            title: 'Integração com WhatsApp Business',
            subtitle: 'Envie mensagens e receba contatos automaticamente no Argos.',
            ctaLabel: 'Ativar integração',
            ctaUrl: '/app/configuracoes?tab=integracoes',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-900/40 dark:text-emerald-100 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <Icons.MessageCircle className="h-5 w-5" />
                    <div>
                        <p className="font-semibold leading-tight">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs text-emerald-900/80 dark:text-emerald-100/80">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-sm transition hover:bg-emerald-100"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Configurar agora')}
                </button>
            </div>
        ),
    },
    {
        key: 'header_feedback_nps',
        slot: 'header',
        label: 'Pesquisa NPS',
        description: 'Convide usuários a responder pesquisas de satisfação.',
        defaultData: {
            title: 'Como está sua experiência com o Argos?',
            subtitle: 'Participe da nossa pesquisa NPS e ajude a priorizar melhorias.',
            ctaLabel: 'Responder pesquisa',
            ctaUrl: 'https://forms.gle/pesquisa-nps',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="flex flex-col gap-2 rounded-md border border-indigo-200 bg-white px-4 py-3 text-sm text-gray-800 shadow-sm dark:border-indigo-500/20 dark:bg-gray-900 dark:text-gray-100 md:flex-row md:items-center md:justify-between">
                <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-200">
                        <Icons.MessageCircle className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="font-semibold leading-tight">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-300">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="inline-flex items-center gap-2 rounded-md bg-indigo-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-400"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Enviar feedback')}
                </button>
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
        key: 'modal_flash_sale',
        slot: 'modal',
        label: 'Cupom promocional',
        description: 'Modal destacado para divulgar cupons e promoções de tempo limitado.',
        defaultData: {
            title: 'Cupom exclusivo para você',
            body: 'Use ARGOS15 para ganhar 15% de desconto no módulo Business Intelligence até 31/12.',
            ctaLabel: 'Aplicar cupom',
            ctaUrl: '/app/configuracoes?tab=faturamento',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-amber-500 via-orange-500 to-amber-500 p-6 text-sm text-white shadow-2xl">
                <div className="flex items-center gap-3">
                    <Icons.Gift className="h-6 w-6" />
                    <span className="text-xs font-semibold uppercase tracking-[0.3em]">Oferta limitada</span>
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-white">{valueOrDefault(data, 'title', '')}</h3>
                <p className="mt-2 text-white/90">{valueOrDefault(data, 'body', '')}</p>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="mt-6 w-full rounded-md bg-white py-2 text-sm font-semibold text-amber-600 transition hover:bg-amber-100"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Aproveitar desconto')}
                </button>
            </div>
        ),
    },
    {
        key: 'modal_plan_upgrade',
        slot: 'modal',
        label: 'Upgrade de plano',
        description: 'Convide usuários a migrarem para planos anuais ou completos.',
        defaultData: {
            title: 'Economize 20% no plano anual',
            body: 'Migre para o plano anual e destrave dashboards estratégicos ilimitados.',
            ctaLabel: 'Ver planos',
            ctaUrl: '/app/configuracoes?tab=planos',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl border border-violet-200 bg-white p-6 text-gray-800 shadow-2xl dark:border-violet-500/20 dark:bg-gray-900 dark:text-gray-100">
                <div className="flex items-center gap-2 text-violet-500">
                    <Icons.Sparkles className="h-5 w-5" />
                    <span className="text-xs font-semibold uppercase tracking-[0.25em]">Upgrade</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold">{valueOrDefault(data, 'title', '')}</h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{valueOrDefault(data, 'body', '')}</p>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="mt-6 w-full rounded-md bg-violet-500 py-2 text-sm font-semibold text-white transition hover:bg-violet-400"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Comparar planos')}
                </button>
            </div>
        ),
    },
    {
        key: 'modal_release_notes',
        slot: 'modal',
        label: 'Lançamento de funcionalidade',
        description: 'Comunique recursos recém-lançados com um CTA direto.',
        defaultData: {
            title: 'Lançamos o Kanban de tarefas',
            body: 'Arraste cartões, defina prioridades e acompanhe status em tempo real.',
            ctaLabel: 'Experimentar agora',
            ctaUrl: '/app/tarefas?view=kanban',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-gray-800 shadow-2xl dark:bg-gray-900 dark:text-gray-100">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/15 text-blue-600 dark:bg-blue-500/20 dark:text-blue-200">
                    <Icons.Info className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">{valueOrDefault(data, 'title', '')}</h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{valueOrDefault(data, 'body', '')}</p>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="mt-6 w-full rounded-md bg-brand-blue py-2 text-sm font-semibold text-white transition hover:bg-brand-blue/90"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Ler sobre a novidade')}
                </button>
            </div>
        ),
    },
    {
        key: 'modal_system_maintenance',
        slot: 'modal',
        label: 'Manutenção programada',
        description: 'Alerta operacional com janela de disponibilidade.',
        defaultData: {
            title: 'Manutenção programada',
            body: 'O Argos ficará indisponível domingo (12/11) das 00h às 02h para melhorias de performance.',
            ctaLabel: 'Ver detalhes',
            ctaUrl: 'https://status.argosapp.com',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl border border-red-300 bg-red-50 p-6 text-sm text-red-800 shadow-2xl dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-100">
                <div className="flex items-center gap-2 text-red-600 dark:text-red-200">
                    <Icons.ShieldAlert className="h-5 w-5" />
                    <span className="text-xs font-semibold uppercase tracking-[0.3em]">Aviso</span>
                </div>
                <h3 className="mt-4 text-xl font-semibold">{valueOrDefault(data, 'title', '')}</h3>
                <p className="mt-2 text-red-700/80 dark:text-red-100/80">{valueOrDefault(data, 'body', '')}</p>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="mt-6 w-full rounded-md bg-red-600 py-2 text-sm font-semibold text-white transition hover:bg-red-500"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Saiba mais')}
                </button>
            </div>
        ),
    },
    {
        key: 'modal_nps',
        slot: 'modal',
        label: 'Pesquisa NPS',
        description: 'Convite para pesquisa rápida de satisfação ou feedback.',
        defaultData: {
            title: 'Nos ajude a melhorar o Argos',
            body: 'Responda nossa pesquisa de satisfação e concorra a uma consultoria gratuita.',
            ctaLabel: 'Responder agora',
            ctaUrl: 'https://forms.gle/pesquisa-nps',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-gray-800 shadow-2xl dark:bg-gray-900 dark:text-gray-100">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-500/15 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-200">
                    <Icons.MessageCircle className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-xl font-semibold">{valueOrDefault(data, 'title', '')}</h3>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">{valueOrDefault(data, 'body', '')}</p>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="mt-6 w-full rounded-md bg-indigo-500 py-2 text-sm font-semibold text-white transition hover:bg-indigo-400"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Responder pesquisa')}
                </button>
            </div>
        ),
    },
    {
        key: 'modal_referral',
        slot: 'modal',
        label: 'Programa de indicação',
        description: 'Estimule o referral program com benefícios ao indicar novos clientes.',
        defaultData: {
            title: 'Indique e ganhe 1 mês grátis',
            body: 'Convide outros escritórios para conhecer o Argos e ganhe bônus em cada ativação.',
            ctaLabel: 'Gerar link de indicação',
            ctaUrl: '/app/configuracoes?tab=indicacoes',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link do botão', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="w-full max-w-sm rounded-2xl bg-gradient-to-br from-emerald-500 via-emerald-400 to-emerald-500 p-6 text-sm text-white shadow-2xl">
                <div className="flex items-center gap-3">
                    <Icons.Star className="h-6 w-6" />
                    <span className="text-xs font-semibold uppercase tracking-[0.3em]">Indique e ganhe</span>
                </div>
                <h3 className="mt-4 text-2xl font-semibold text-white">{valueOrDefault(data, 'title', '')}</h3>
                <p className="mt-2 text-white/90">{valueOrDefault(data, 'body', '')}</p>
                <button
                    type="button"
                    onClick={helpers.onPrimaryAction}
                    className="mt-6 w-full rounded-md bg-white py-2 text-sm font-semibold text-emerald-600 transition hover:bg-emerald-100"
                >
                    {valueOrDefault(data, 'ctaLabel', 'Compartilhar agora')}
                </button>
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
    {
        key: 'footer_coupon',
        slot: 'footer',
        label: 'Cupom de desconto',
        description: 'Estimule o uso de cupons promocionais no rodapé.',
        defaultData: {
            title: 'Use o cupom ARGOS10',
            subtitle: 'Ganhe 10% de desconto na contratação do módulo BI até 15/12.',
            couponCode: 'ARGOS10',
            ctaLabel: 'Copiar cupom',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'couponCode', label: 'Código do cupom', type: 'text' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
        ],
        render: (data, helpers) => (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-5 py-4 text-sm text-amber-900 shadow-sm dark:border-amber-500/30 dark:bg-amber-900/40 dark:text-amber-100">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="font-semibold">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                    <button
                        type="button"
                        className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-amber-600 shadow-sm transition hover:bg-amber-100"
                        onClick={() => {
                            helpers.onPrimaryAction?.();
                            const code = valueOrDefault(data, 'couponCode', 'ARGOS10');
                            if (navigator?.clipboard) {
                                navigator.clipboard.writeText(code);
                            }
                        }}
                    >
                        <Icons.Gift className="h-4 w-4" />
                        {valueOrDefault(data, 'ctaLabel', 'Copiar cupom')}
                    </button>
                </div>
            </div>
        ),
    },
    {
        key: 'footer_upgrade',
        slot: 'footer',
        label: 'Upgrade anual',
        description: 'Promova planos anuais e seus benefícios.',
        defaultData: {
            title: 'Economize 17% no plano anual',
            subtitle: 'Migre agora e ganhe consultoria de implantação gratuita.',
            ctaLabel: 'Ver vantagens',
            ctaUrl: '/app/configuracoes?tab=planos',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="rounded-lg border border-violet-200 bg-white px-5 py-4 text-sm text-gray-800 shadow-md dark:border-violet-500/20 dark:bg-gray-900 dark:text-gray-100">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="font-semibold">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                    <button
                        type="button"
                        onClick={helpers.onPrimaryAction}
                        className="inline-flex items-center gap-2 rounded-md bg-brand-blue px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-blue/90"
                    >
                        <Icons.Sparkles className="h-4 w-4" />
                        {valueOrDefault(data, 'ctaLabel', 'Ver planos')}
                    </button>
                </div>
            </div>
        ),
    },
    {
        key: 'footer_release_notes',
        slot: 'footer',
        label: 'Novidades e integrações',
        description: 'Divulgue releases ou integrações recém-lançadas.',
        defaultData: {
            title: 'Integração com Calendly liberada',
            subtitle: 'Agende reuniões automaticamente pela agenda do Argos.',
            ctaLabel: 'Configurar integração',
            ctaUrl: '/app/agenda',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="rounded-lg border border-sky-200 bg-sky-50 px-5 py-4 text-sm text-sky-900 shadow-sm dark:border-sky-500/30 dark:bg-sky-900/40 dark:text-sky-100">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="font-semibold">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                    <button
                        type="button"
                        onClick={helpers.onPrimaryAction}
                        className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-sky-700 shadow-sm transition hover:bg-sky-100"
                    >
                        <Icons.Info className="h-4 w-4" />
                        {valueOrDefault(data, 'ctaLabel', 'Saiba mais')}
                    </button>
                </div>
            </div>
        ),
    },
    {
        key: 'footer_maintenance_notice',
        slot: 'footer',
        label: 'Instabilidade ou manutenção',
        description: 'Banner para comunicados operacionais e status do sistema.',
        defaultData: {
            title: 'Instabilidade identificada no módulo de documentos',
            body: 'Estamos monitorando e normalizaremos o serviço nas próximas horas.',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'body', label: 'Mensagem', type: 'textarea' },
        ],
        render: (data) => (
            <div className="rounded-lg border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-800 shadow-sm dark:border-red-500/40 dark:bg-red-950/50 dark:text-red-200">
                <div className="flex items-start gap-3">
                    <Icons.ShieldAlert className="mt-0.5 h-4 w-4" />
                    <div>
                        <p className="font-semibold">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs">{valueOrDefault(data, 'body', '')}</p>
                    </div>
                </div>
            </div>
        ),
    },
    {
        key: 'footer_referral',
        slot: 'footer',
        label: 'Indique e ganhe',
        description: 'Divulgue o programa de indicações no rodapé.',
        defaultData: {
            title: 'Indique o Argos para outros escritórios',
            subtitle: 'Cada indicação ativa rende 1 mês extra de licença para sua equipe.',
            ctaLabel: 'Gerar link de indicação',
            ctaUrl: '/app/configuracoes?tab=indicacoes',
        },
        fields: [
            { name: 'title', label: 'Título', type: 'text' },
            { name: 'subtitle', label: 'Mensagem', type: 'textarea' },
            { name: 'ctaLabel', label: 'Texto do botão', type: 'text' },
            { name: 'ctaUrl', label: 'Link', type: 'url' },
        ],
        render: (data, helpers) => (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-900 shadow-sm dark:border-emerald-500/30 dark:bg-emerald-900/40 dark:text-emerald-100">
                <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                    <div>
                        <p className="font-semibold">{valueOrDefault(data, 'title', '')}</p>
                        <p className="text-xs">{valueOrDefault(data, 'subtitle', '')}</p>
                    </div>
                    <button
                        type="button"
                        onClick={helpers.onPrimaryAction}
                        className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1.5 text-xs font-semibold text-emerald-600 shadow-sm transition hover:bg-emerald-100"
                    >
                        <Icons.Star className="h-4 w-4" />
                        {valueOrDefault(data, 'ctaLabel', 'Participar')}
                    </button>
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
