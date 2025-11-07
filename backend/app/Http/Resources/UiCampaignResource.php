<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\UiCampaign */
class UiCampaignResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray(Request $request): array
    {
        $impressions = $this->impressions_count ?? null;
        $clicks = $this->clicks_count ?? null;

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slot' => $this->slot,
            'contentType' => $this->content_type,
            'content' => $this->content,
            'layoutKey' => $this->layout_key,
            'layoutData' => $this->getEffectiveLayoutData(),
            'capping' => $this->capping,
            'isActive' => $this->is_active,
            'priority' => $this->priority,
            'startsAt' => optional($this->starts_at)->toIso8601String(),
            'endsAt' => optional($this->ends_at)->toIso8601String(),
            'targetRoles' => $this->target_roles ?? [],
            'targetTenants' => $this->target_tenants ?? [],
            'createdAt' => optional($this->created_at)->toIso8601String(),
            'updatedAt' => optional($this->updated_at)->toIso8601String(),
            'metrics' => $this->when(! is_null($impressions) || ! is_null($clicks), [
                'impressions' => $impressions ?? 0,
                'clicks' => $clicks ?? 0,
            ]),
        ];
    }
}
