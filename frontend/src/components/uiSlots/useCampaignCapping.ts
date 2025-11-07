import { useEffect, useMemo, useState } from 'react';
import { UiCampaign } from '../../types';

const storageKeyForCampaign = (campaignId: string) => `ui.campaign.dismissed.${campaignId}`;
const todayKey = () => new Date().toISOString().slice(0, 10);

export const useCampaignCapping = (campaign: UiCampaign | null | undefined) => {
    const [dismissed, setDismissed] = useState(false);

    useEffect(() => {
        setDismissed(false);
    }, [campaign?.id]);

    const isHidden = useMemo(() => {
        if (!campaign) {
            return true;
        }

        if (campaign.capping === 'always') {
            return dismissed;
        }

        if (typeof window === 'undefined') {
            return false;
        }

        const key = storageKeyForCampaign(campaign.id);
        const stored = window.localStorage.getItem(key);

        if (!stored) {
            return false;
        }

        if (campaign.capping === 'once') {
            return stored === 'dismissed';
        }

        if (campaign.capping === 'once_per_day') {
            return stored === todayKey();
        }

        return false;
    }, [campaign, dismissed]);

    const dismiss = () => {
        if (!campaign) {
            return;
        }

        if (campaign.capping === 'always') {
            setDismissed(true);
            return;
        }

        if (typeof window === 'undefined') {
            return;
        }

        const key = storageKeyForCampaign(campaign.id);

        if (campaign.capping === 'once') {
            window.localStorage.setItem(key, 'dismissed');
        }

        if (campaign.capping === 'once_per_day') {
            window.localStorage.setItem(key, todayKey());
        }

        setDismissed(true);
    };

    return { isHidden, dismiss };
};
