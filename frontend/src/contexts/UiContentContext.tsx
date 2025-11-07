import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../lib/api';
import { UiCampaign, UiContentResponse, UiSlot } from '../types';

type UiContentContextValue = {
    slots: Partial<Record<UiSlot, UiCampaign>>;
    version: number;
    isLoading: boolean;
    refresh: () => Promise<void>;
    logEvent: (campaignId: string, eventType: 'impression' | 'click') => Promise<void>;
};

const UiContentContext = createContext<UiContentContextValue | undefined>(undefined);

const POLLING_INTERVAL = 30_000;

export const UiContentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [slots, setSlots] = useState<Partial<Record<UiSlot, UiCampaign>>>({});
    const [version, setVersion] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const pollingRef = useRef<number | null>(null);

    const fetchContent = useCallback(async () => {
        try {
            setIsLoading(true);
            const response = await api.get<UiContentResponse>('/ui/content');
            const activeSlots: Partial<Record<UiSlot, UiCampaign>> = {};

            (Object.keys(response.data.slots) as UiSlot[]).forEach(slot => {
                const campaign = response.data.slots[slot];
                if (campaign && campaign.isActive) {
                    activeSlots[slot] = campaign;
                }
            });

            setSlots(activeSlots);
            setVersion(response.data.version);
        } catch (error) {
            console.error('Failed to load UI content', error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    const checkVersionAndRefresh = useCallback(async () => {
        try {
            const response = await api.get<{ version: number }>('/ui/version');
            const remoteVersion = response.data.version;
            if (remoteVersion !== version) {
                await fetchContent();
            }
        } catch (error) {
            console.warn('Unable to check UI content version', error);
        }
    }, [fetchContent, version]);

    useEffect(() => {
        fetchContent();
    }, [fetchContent]);

    useEffect(() => {
        if (typeof window === 'undefined') {
            return;
        }

        pollingRef.current = window.setInterval(() => {
            checkVersionAndRefresh();
        }, POLLING_INTERVAL);

        return () => {
            if (pollingRef.current) {
                window.clearInterval(pollingRef.current);
                pollingRef.current = null;
            }
        };
    }, [checkVersionAndRefresh]);

    const logEvent = useCallback(async (campaignId: string, eventType: 'impression' | 'click') => {
        try {
            await api.post('/ui/events', { campaign_id: campaignId, event_type: eventType });
        } catch (error) {
            console.warn('Failed to register UI campaign event', error);
        }
    }, []);

    const value = useMemo<UiContentContextValue>(() => ({
        slots,
        version,
        isLoading,
        refresh: fetchContent,
        logEvent,
    }), [slots, version, isLoading, fetchContent, logEvent]);

    return <UiContentContext.Provider value={value}>{children}</UiContentContext.Provider>;
};

export const useUiContent = (): UiContentContextValue => {
    const context = useContext(UiContentContext);
    if (!context) {
        throw new Error('useUiContent must be used within UiContentProvider');
    }
    return context;
};
