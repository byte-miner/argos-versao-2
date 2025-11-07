<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\UiCampaignResource;
use App\Models\UiCampaign;
use App\Models\UiContentVersion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UiContentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();

        $campaigns = UiCampaign::query()
            ->active()
            ->forUser($user)
            ->orderByDesc('priority')
            ->orderByDesc('updated_at')
            ->get()
            ->filter(fn (UiCampaign $campaign) => $campaign->hasContent() && $campaign->isWithinSchedule())
            ->groupBy('slot')
            ->map(fn ($group) => $group->first());

        $slots = [];

        foreach (UiCampaign::SLOTS as $slot) {
            $campaign = $campaigns->get($slot);
            $slots[$slot] = $campaign ? new UiCampaignResource($campaign) : null;
        }

        return response()->json([
            'version' => UiContentVersion::current(),
            'slots' => $slots,
        ]);
    }

    public function version(): JsonResponse
    {
        return response()->json([
            'version' => UiContentVersion::current(),
        ]);
    }
}
