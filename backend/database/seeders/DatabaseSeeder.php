<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            DefaultUserSeeder::class,
            LegalCaseSeeder::class,
            TaskSeeder::class,
            AppNotificationSeeder::class,
            ContactSeeder::class,
            ContactNoteSeeder::class,
            FinancialTransactionSeeder::class,
            AgendaEventSeeder::class,
            AtendimentoSeeder::class,
            DocumentTemplateSeeder::class,
        ]);
    }
}
