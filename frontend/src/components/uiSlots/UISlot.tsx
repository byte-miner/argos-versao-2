import React, { useEffect, useRef } from 'react';
import { useUiContent } from '../../contexts/UiContentContext';
import { LayoutRenderHelpers, findLayout, mergeLayoutData } from '../../config/uiLayouts';
import { sanitizeHtml, markdownToHtml } from '../../lib/sanitize';
import { Icons } from '../icons/Icons';
import { UiCampaign, UiSlot } from '../../types';
import { useCampaignCapping } from './useCampaignCapping';

type UISlotProps = {
    slot: UiSlot;
    className?: string;
};

const HtmlContent: React.FC<{ content: string }> = ({ content }) => (
    <div
        className="prose prose-sm max-w-none dark:prose-invert"
        dangerouslySetInnerHTML={{ __html: content }}
    />
);

const generateHtml = (campaign: UiCampaign): string => {
    if (campaign.contentType === 'markdown') {
        return sanitizeHtml(markdownToHtml(campaign.content ?? ''));
    }

    return sanitizeHtml(campaign.content ?? '');
};

const UISlot: React.FC<UISlotProps> = ({ slot, className }) => {
    const { slots, logEvent } = useUiContent();
    const campaign = slots[slot] ?? null;
    const { isHidden, dismiss } = useCampaignCapping(campaign);
    const impressionSentRef = useRef<string | null>(null);

    useEffect(() => {
        impressionSentRef.current = null;
    }, [campaign?.id]);

    useEffect(() => {
        if (!campaign || isHidden) {
            return;
        }

        if (impressionSentRef.current === campaign.id) {
            return;
        }

        impressionSentRef.current = campaign.id;
        logEvent(campaign.id, 'impression');
    }, [campaign, isHidden, logEvent]);

    const handleClick = (href?: string | null) => {
        if (!campaign) {
            return;
        }
        logEvent(campaign.id, 'click');
        if (href) {
            if (href.startsWith('http')) {
                window.open(href, '_blank', 'noopener');
            } else {
                window.location.href = href;
            }
        }
    };

    if (!campaign || isHidden) {
        return null;
    }

    const renderContent = () => {
        if (campaign.contentType === 'layout') {
            const layout = findLayout(campaign.layoutKey);
            if (!layout) {
                return null;
            }
            const mergedData = mergeLayoutData(campaign, layout);
            const openKnownUrl = (...keys: string[]) => {
                for (const key of keys) {
                    const value = mergedData[key];
                    if (value) {
                        handleClick(value);
                        dismiss();
                        return;
                    }
                }
                handleClick(undefined);
                dismiss();
            };
            const helpers: LayoutRenderHelpers = {
                onPrimaryAction: () => openKnownUrl('ctaUrl', 'primaryUrl', 'url'),
                onSecondaryAction: () => {
                    if (mergedData['secondaryUrl']) {
                        openKnownUrl('secondaryUrl');
                    } else {
                        dismiss();
                    }
                },
            };
            return layout.render(mergedData, helpers);
        }

        const html = generateHtml(campaign);
        return <HtmlContent content={html} />;
    };

    const dismissible = campaign.capping !== 'always' || slot === 'modal';

    return (
        <div className={className}>
            <div className="relative">
                {dismissible && (
                    <button
                        type="button"
                        onClick={() => dismiss()}
                        className="absolute right-2 top-2 inline-flex items-center justify-center p-1 text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-300 transition-colors"
                        aria-label="Fechar aviso"
                    >
                        <Icons.X className="h-3.5 w-3.5" />
                    </button>
                )}
                {renderContent()}
            </div>
        </div>
    );
};

export default UISlot;
