<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class UiCampaign extends Model
{
    use HasFactory;
    use SoftDeletes;

    public $incrementing = false;

    protected $keyType = 'string';

    public const SLOT_HEADER = 'header';
    public const SLOT_FOOTER = 'footer';
    public const SLOT_MODAL = 'modal';

    public const SLOTS = [
        self::SLOT_HEADER,
        self::SLOT_FOOTER,
        self::SLOT_MODAL,
    ];

    public const CONTENT_HTML = 'html';
    public const CONTENT_MARKDOWN = 'markdown';
    public const CONTENT_LAYOUT = 'layout';

    public const CONTENT_TYPES = [
        self::CONTENT_HTML,
        self::CONTENT_MARKDOWN,
        self::CONTENT_LAYOUT,
    ];

    public const CAPPING_ALWAYS = 'always';
    public const CAPPING_ONCE = 'once';
    public const CAPPING_ONCE_PER_DAY = 'once_per_day';

    public const CAPPINGS = [
        self::CAPPING_ALWAYS,
        self::CAPPING_ONCE,
        self::CAPPING_ONCE_PER_DAY,
    ];

    protected $fillable = [
        'name',
        'slot',
        'content_type',
        'content',
        'layout_key',
        'layout_data',
        'capping',
        'is_active',
        'priority',
        'starts_at',
        'ends_at',
        'target_roles',
        'target_tenants',
        'created_by',
        'updated_by',
    ];

    protected $casts = [
        'layout_data' => 'array',
        'target_roles' => 'array',
        'target_tenants' => 'array',
        'is_active' => 'boolean',
        'priority' => 'integer',
        'starts_at' => 'datetime',
        'ends_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(function (self $campaign): void {
            if (! $campaign->getAttribute('id')) {
                $campaign->setAttribute('id', (string) Str::uuid());
            }
        });
    }

    public function scopeActive(Builder $query): Builder
    {
        $now = now();

        return $query
            ->where('is_active', true)
            ->where(function (Builder $query) use ($now): void {
                $query->whereNull('starts_at')->orWhere('starts_at', '<=', $now);
            })
            ->where(function (Builder $query) use ($now): void {
                $query->whereNull('ends_at')->orWhere('ends_at', '>=', $now);
            });
    }

    public function scopeForUser(Builder $query, User $user): Builder
    {
        return $query->where(function (Builder $inner) use ($user): void {
            $inner->whereNull('target_roles')->orWhereJsonContains('target_roles', $user->role);
        })->where(function (Builder $inner) use ($user): void {
            $inner->whereNull('target_tenants')->orWhereJsonContains('target_tenants', $user->tenant_id);
        });
    }

    public function events()
    {
        return $this->hasMany(UiCampaignEvent::class, 'campaign_id');
    }

    public function impressions()
    {
        return $this->events()->where('event_type', UiCampaignEvent::TYPE_IMPRESSION);
    }

    public function clicks()
    {
        return $this->events()->where('event_type', UiCampaignEvent::TYPE_CLICK);
    }

    public function appliesToUser(User $user): bool
    {
        $roles = collect($this->target_roles ?? []);
        $tenants = collect($this->target_tenants ?? []);

        $roleMatches = $roles->isEmpty() || $roles->contains($user->role);
        $tenantMatches = $tenants->isEmpty() || $tenants->contains($user->tenant_id);

        return $roleMatches && $tenantMatches;
    }

    public function isWithinSchedule(): bool
    {
        $now = now();

        if ($this->starts_at && $now->lt($this->starts_at)) {
            return false;
        }

        if ($this->ends_at && $now->gt($this->ends_at)) {
            return false;
        }

        return $this->is_active;
    }

    public function getEffectiveLayoutData(): array
    {
        $data = $this->layout_data ?? [];

        return is_array($data) ? $data : [];
    }

    public function hasContent(): bool
    {
        return match ($this->content_type) {
            self::CONTENT_LAYOUT => (bool) $this->layout_key,
            default => (bool) $this->content,
        };
    }
}
