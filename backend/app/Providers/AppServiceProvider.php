<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Facades\Schema;
use Illuminate\Database\Schema\Blueprint;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (! app()->runningInConsole()) {
            $this->ensureTaskPublicColumn();
        }
    }

    private function ensureTaskPublicColumn(): void
    {
        if (! Schema::hasTable('tasks')) {
            return;
        }

        if (Schema::hasColumn('tasks', 'is_public')) {
            return;
        }

        Schema::table('tasks', function (Blueprint $table) {
            $table->boolean('is_public')->default(false)->after('notes');
        });
    }
}
