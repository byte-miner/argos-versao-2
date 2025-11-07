<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UiCampaignEvent extends Model
{
    use HasFactory;

    public const TYPE_IMPRESSION = 'impression';
    public const TYPE_CLICK = 'click';

    protected $fillable = [
        'campaign_id',
        'user_id',
        'tenant_id',
        'event_type',
        'occurred_at',
    ];

    protected $casts = [
        'occurred_at' => 'datetime',
    ];

    public function campaign()
    {
        return $this->belongsTo(UiCampaign::class, 'campaign_id');
    }

    public function scopeImpressions($query)
    {
        return $query->where('event_type', self::TYPE_IMPRESSION);
    }

    public function scopeClicks($query)
    {
        return $query->where('event_type', self::TYPE_CLICK);
    }
}
