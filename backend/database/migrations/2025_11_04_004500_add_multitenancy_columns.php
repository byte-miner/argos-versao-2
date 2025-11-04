<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('cases')) {
            Schema::table('cases', function (Blueprint $table) {
                if (! Schema::hasColumn('cases', 'tenant_id')) {
                    $table->uuid('tenant_id')->after('id');
                    $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
                }
            });
        }

        if (Schema::hasTable('tasks')) {
            Schema::table('tasks', function (Blueprint $table) {
                if (! Schema::hasColumn('tasks', 'tenant_id')) {
                    $table->uuid('tenant_id')->after('id');
                    $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
                }
                if (! Schema::hasColumn('tasks', 'case_id')) {
                    $table->uuid('case_id')->nullable()->after('tenant_id');
                    $table->foreign('case_id')->references('id')->on('cases')->cascadeOnDelete();
                }
                if (! Schema::hasColumn('tasks', 'related_case')) {
                    $table->string('related_case')->nullable();
                }
            });
        }

        if (Schema::hasTable('app_notifications')) {
            Schema::table('app_notifications', function (Blueprint $table) {
                if (! Schema::hasColumn('app_notifications', 'tenant_id')) {
                    $table->uuid('tenant_id')->after('id');
                    $table->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
                }
                if (! Schema::hasColumn('app_notifications', 'user_id')) {
                    $table->unsignedBigInteger('user_id')->nullable()->after('tenant_id');
                    $table->foreign('user_id')->references('id')->on('users')->nullOnDelete();
                }
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('app_notifications')) {
            Schema::table('app_notifications', function (Blueprint $table) {
                if (Schema::hasColumn('app_notifications', 'user_id')) {
                    $table->dropForeign(['user_id']);
                    $table->dropColumn('user_id');
                }
                if (Schema::hasColumn('app_notifications', 'tenant_id')) {
                    $table->dropForeign(['tenant_id']);
                    $table->dropColumn('tenant_id');
                }
            });
        }

        if (Schema::hasTable('tasks')) {
            Schema::table('tasks', function (Blueprint $table) {
                if (Schema::hasColumn('tasks', 'case_id')) {
                    $table->dropForeign(['case_id']);
                    $table->dropColumn('case_id');
                }
                if (Schema::hasColumn('tasks', 'tenant_id')) {
                    $table->dropForeign(['tenant_id']);
                    $table->dropColumn('tenant_id');
                }
            });
        }

        if (Schema::hasTable('cases')) {
            Schema::table('cases', function (Blueprint $table) {
                if (Schema::hasColumn('cases', 'tenant_id')) {
                    $table->dropForeign(['tenant_id']);
                    $table->dropColumn('tenant_id');
                }
            });
        }
    }
};
