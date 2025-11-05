<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (! Schema::hasColumn('users', 'mention_alias')) {
                $table->string('mention_alias')->nullable()->unique()->after('email');
            }
        });

        $aliases = [];

        DB::table('users')
            ->select('id', 'name')
            ->orderBy('id')
            ->get()
            ->each(function ($user) use (&$aliases): void {
                $base = Str::slug($user->name ?? 'user', '.');
                $base = $base !== '' ? $base : 'usuario';
                $alias = $base;
                $suffix = 1;

                while (in_array($alias, $aliases, true)) {
                    $suffix++;
                    $alias = $base.'_'.$suffix;
                }

                $aliases[] = $alias;

                DB::table('users')
                    ->where('id', $user->id)
                    ->update(['mention_alias' => $alias]);
            });

        Schema::table('tasks', function (Blueprint $table) {
            if (! Schema::hasColumn('tasks', 'notes')) {
                $table->text('notes')->nullable()->after('status');
            }
        });

        if (Schema::hasTable('cases')) {
            Schema::table('cases', function (Blueprint $table) {
                if (! Schema::hasColumn('cases', 'description')) {
                    $table->text('description')->nullable()->after('parties');
                }

                if (! Schema::hasColumn('cases', 'internal_notes')) {
                    $table->text('internal_notes')->nullable()->after('description');
                }

                if (! Schema::hasColumn('cases', 'responsible_user_id')) {
                    $table->foreignId('responsible_user_id')
                        ->nullable()
                        ->after('responsible')
                        ->constrained('users')
                        ->nullOnDelete();
                }
            });
        }

        if (Schema::hasTable('attendimentos')) {
            Schema::table('attendimentos', function (Blueprint $table) {
                if (! Schema::hasColumn('attendimentos', 'responsible_user_id')) {
                    $table->foreignId('responsible_user_id')
                        ->nullable()
                        ->after('responsible')
                        ->constrained('users')
                        ->nullOnDelete();
                }
            });
        }

        if (Schema::hasTable('contacts')) {
            Schema::table('contacts', function (Blueprint $table) {
                if (! Schema::hasColumn('contacts', 'responsible_user_id')) {
                    $table->foreignId('responsible_user_id')
                        ->nullable()
                        ->after('responsible')
                        ->constrained('users')
                        ->nullOnDelete();
                }
            });
        }

        $usersByTenant = DB::table('users')
            ->select('id', 'tenant_id', 'name', 'mention_alias')
            ->get()
            ->groupBy('tenant_id');

        if (Schema::hasTable('cases')) {
            DB::table('cases')
                ->select('id', 'tenant_id', 'responsible')
                ->orderBy('id')
                ->get()
                ->each(function ($case) use ($usersByTenant): void {
                    $user = $this->matchResponsible($case->responsible, $usersByTenant->get($case->tenant_id, collect()));

                    if ($user) {
                        DB::table('cases')
                            ->where('id', $case->id)
                            ->update([
                                'responsible_user_id' => $user->id,
                                'responsible' => $user->name,
                            ]);
                    }
                });
        }

        if (Schema::hasTable('attendimentos')) {
            DB::table('attendimentos')
                ->select('id', 'tenant_id', 'responsible')
                ->orderBy('id')
                ->get()
                ->each(function ($record) use ($usersByTenant): void {
                    $user = $this->matchResponsible($record->responsible, $usersByTenant->get($record->tenant_id, collect()));

                    if ($user) {
                        DB::table('attendimentos')
                            ->where('id', $record->id)
                            ->update([
                                'responsible_user_id' => $user->id,
                                'responsible' => $user->name,
                            ]);
                    }
                });
        }

        if (Schema::hasTable('contacts')) {
            DB::table('contacts')
                ->select('id', 'tenant_id', 'responsible')
                ->orderBy('id')
                ->get()
                ->each(function ($contact) use ($usersByTenant): void {
                    $user = $this->matchResponsible($contact->responsible, $usersByTenant->get($contact->tenant_id, collect()));

                    if ($user) {
                        DB::table('contacts')
                            ->where('id', $contact->id)
                            ->update([
                                'responsible_user_id' => $user->id,
                                'responsible' => $user->name,
                            ]);
                    }
                });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('contacts')) {
            Schema::table('contacts', function (Blueprint $table) {
                if (Schema::hasColumn('contacts', 'responsible_user_id')) {
                    $table->dropConstrainedForeignId('responsible_user_id');
                }
            });
        }

        if (Schema::hasTable('attendimentos')) {
            Schema::table('attendimentos', function (Blueprint $table) {
                if (Schema::hasColumn('attendimentos', 'responsible_user_id')) {
                    $table->dropConstrainedForeignId('responsible_user_id');
                }
            });
        }

        if (Schema::hasTable('cases')) {
            Schema::table('cases', function (Blueprint $table) {
                if (Schema::hasColumn('cases', 'responsible_user_id')) {
                    $table->dropConstrainedForeignId('responsible_user_id');
                }
                if (Schema::hasColumn('cases', 'internal_notes')) {
                    $table->dropColumn('internal_notes');
                }
                if (Schema::hasColumn('cases', 'description')) {
                    $table->dropColumn('description');
                }
            });
        }

        Schema::table('tasks', function (Blueprint $table) {
            if (Schema::hasColumn('tasks', 'notes')) {
                $table->dropColumn('notes');
            }
        });

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'mention_alias')) {
                $table->dropUnique('users_mention_alias_unique');
                $table->dropColumn('mention_alias');
            }
        });
    }

    private function matchResponsible(?string $responsible, $candidates)
    {
        if (! $responsible || $candidates->isEmpty()) {
            return null;
        }

        $normalized = Str::lower(trim($responsible));
        $byName = $candidates->first(fn ($user) => Str::lower($user->name) === $normalized);

        if ($byName) {
            return $byName;
        }

        $normalizedSlug = Str::slug($responsible, '.');

        return $candidates->first(fn ($user) => $user->mention_alias === $normalizedSlug);
    }
};
