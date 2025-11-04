<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\ContactNote;

class Contact extends Model
{
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'tenant_id',
        'name',
        'type',
        'cpf',
        'email',
        'phone',
        'address',
        'civil_status',
        'profession',
        'responsible',
        'tags',
    ];

    protected $casts = [
        'tags' => 'array',
    ];

    protected $attributes = [
        'tags' => '[]',
    ];

    public function tenant(): BelongsTo
    {
        return $this->belongsTo(Tenant::class);
    }

    public function notes(): HasMany
    {
        return $this->hasMany(ContactNote::class);
    }
}
