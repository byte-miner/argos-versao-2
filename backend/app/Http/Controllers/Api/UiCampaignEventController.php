<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\UiCampaign;
use App\Models\UiCampaignEvent;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;

class UiCampaignEventController extends Controller
{
    public function store(Request $request): Response
    {
        $data = $request->validate([
            'campaign_id' => ['required', 'uuid', 'exists:ui_campaigns,id'],
            'event_type' => ['required', Rule::in([UiCampaignEvent::TYPE_IMPRESSION, UiCampaignEvent::TYPE_CLICK])],
        ]);

        $campaign = UiCampaign::findOrFail($data['campaign_id']);

        UiCampaignEvent::create([
            'campaign_id' => $campaign->id,
            'user_id' => Auth::id(),
            'tenant_id' => optional(Auth::user())->tenant_id,
            'event_type' => $data['event_type'],
            'occurred_at' => now(),
        ]);

        return response()->noContent();
    }
}
