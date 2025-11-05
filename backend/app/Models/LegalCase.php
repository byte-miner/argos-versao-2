<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

/**
 * @property string $tenant_id
 */

class LegalCase extends Model
{
    use HasFactory;

    protected $table = 'cases';

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'tenant_id',
        'contact_id',
        'title',
        'case_number',
        'client',
        'court',
        'action',
        'status',
        'last_update',
        'parties',
        'value',
        'created_date',
        'distributed_date',
        'responsible',
        'responsible_user_id',
        'description',
        'internal_notes',
    ];

    protected $casts = [
        'last_update' => 'datetime',
        'parties' => 'array',
        'value' => 'decimal:2',
        'created_date' => 'date',
        'distributed_date' => 'date',
    ];

    public function tenant()
    {
        return $this->belongsTo(Tenant::class);
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }

    public function tasks()
    {
        return $this->hasMany(Task::class, 'case_id');
    }

    public function agendaEvents()
    {
        return $this->hasMany(AgendaEvent::class, 'case_id');
    }

    public function responsibleUser()
    {
        return $this->belongsTo(User::class, 'responsible_user_id');
    }
}
