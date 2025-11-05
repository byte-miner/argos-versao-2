<?php

namespace App\Models;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Str;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable;

    public const ROLE_ADMIN = 'administrador';
    public const ROLE_LAWYER = 'advogado';
    public const ROLE_INTERN = 'estagiario';

    public const ROLES = [
        self::ROLE_ADMIN,
        self::ROLE_LAWYER,
        self::ROLE_INTERN,
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'tenant_id',
        'name',
        'email',
        'password',
        'role',
        'mention_alias',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
        'api_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (self $user): void {
            if (! $user->mention_alias) {
                $user->mention_alias = static::generateUniqueMentionAlias($user->name ?? 'usuario');
            }
        });
    }

    public function tenant()
    {
        return $this->belongsTo(Tenant::class);
    }

    public static function generateUniqueMentionAlias(string $name): string
    {
        $base = Str::slug($name, '.');
        $base = $base !== '' ? $base : 'usuario';

        $alias = $base;
        $suffix = 1;

        while (static::where('mention_alias', $alias)->exists()) {
            $suffix++;
            $alias = $base.'_'.$suffix;
        }

        return $alias;
    }
}
