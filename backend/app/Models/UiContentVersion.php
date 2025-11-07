<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class UiContentVersion extends Model
{
    use HasFactory;

    protected $fillable = ['version'];

    public static function current(): int
    {
        $record = static::query()->first();

        return $record?->version ?? 1;
    }

    public static function bump(): int
    {
        return DB::transaction(function () {
            $record = static::lockForUpdate()->first();

            if (! $record) {
                $record = static::create(['version' => 1]);
                return $record->version;
            }

            $record->increment('version');

            return $record->version;
        });
    }
}
