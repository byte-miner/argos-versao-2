<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Models\ContactNote;
use App\Models\Atendimento;
use App\Models\Task;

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
        'responsible_user_id',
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

    public function attendimentos(): HasMany
    {
        return $this->hasMany(Atendimento::class);
    }

    public function tasks(): HasMany
    {
        return $this->hasMany(Task::class, 'contact_id');
    }

    public function responsibleUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'responsible_user_id');
    }
}
