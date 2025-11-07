import React, { useEffect, useRef, useState } from 'react';
import { useUiContent } from '../../contexts/UiContentContext';
import { findLayout, mergeLayoutData } from '../../config/uiLayouts';
import { sanitizeHtml, markdownToHtml } from '../../lib/sanitize';
import { useCampaignCapping } from './useCampaignCapping';
import { UiCampaign } from '../../types';
import { Icons } from '../icons/Icons';

const generateHtml = (campaign: UiCampaign): string => {
    if (campaign.contentType === 'markdown') {
        return sanitizeHtml(markdownToHtml(campaign.content ?? ''));
    }
    return sanitizeHtml(campaign.content ?? '');
};

const UIModalSlot: React.FC = () => {
    const { slots, logEvent } = useUiContent();
    const campaign = slots.modal ?? null;
    const { isHidden, dismiss } = useCampaignCapping(campaign);
    const [isOpen, setIsOpen] = useState(false);
    const impressionSentRef = useRef<string | null>(null);

    useEffect(() => {
        impressionSentRef.current = null;
    }, [campaign?.id]);

    useEffect(() => {
        setIsOpen(Boolean(campaign) && !isHidden);
    }, [campaign, isHidden]);

    useEffect(() => {
        if (!campaign || !isOpen) {
            return;
        }
        if (impressionSentRef.current === campaign.id) {
            return;
        }
        impressionSentRef.current = campaign.id;
        logEvent(campaign.id, 'impression');
    }, [campaign, isOpen, logEvent]);

    const handleClose = () => {
        dismiss();
        setIsOpen(false);
    };

    const handlePrimaryAction = (url?: string | null) => {
        if (!campaign) {
            return;
        }
        logEvent(campaign.id, 'click');
        if (url) {
            if (url.startsWith('http')) {
                window.open(url, '_blank', 'noopener');
            } else {
                window.location.href = url;
            }
        }
        dismiss();
        setIsOpen(false);
    };

    if (!campaign || !isOpen) {
        return null;
    }

    const renderContent = () => {
        if (campaign.contentType === 'layout') {
            const layout = findLayout(campaign.layoutKey);
            if (!layout) {
                return null;
            }
            const mergedData = mergeLayoutData(campaign, layout);
            return layout.render(mergedData, {
                onPrimaryAction: () => handlePrimaryAction(mergedData['ctaUrl'] ?? mergedData['primaryUrl'] ?? mergedData['url']),
                onSecondaryAction: handleClose,
            });
        }

        const html = generateHtml(campaign);
        return (
            <div className="rounded-2xl bg-white p-6 text-gray-800 shadow-2xl dark:bg-gray-900 dark:text-gray-100 sm:w-[420px]">
                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={handleClose}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                        aria-label="Fechar comunicado"
                    >
                        <Icons.X className="h-4 w-4" />
                    </button>
                </div>
                <div
                    className="prose prose-sm max-w-none dark:prose-invert"
                    dangerouslySetInnerHTML={{ __html: html }}
                />
            </div>
        );
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
            <button
                type="button"
                className="absolute inset-0"
                onClick={handleClose}
                aria-label="Fechar comunicado"
            />
            <div className="relative z-10 max-w-full px-4 py-6 sm:px-6">
                {renderContent()}
            </div>
        </div>
    );
};

export default UIModalSlot;
