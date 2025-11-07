<?php

namespace Database\Seeders;

use App\Models\Tenant;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DefaultUserSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::firstOrCreate(
            ['slug' => 'argos'],
            [
                'id' => (string) Str::uuid(),
                'name' => 'Argos Demo',
            ]
        );

        User::updateOrCreate(
            ['email' => 'admin@argos.local'],
            [
                'tenant_id' => $tenant->id,
                'name' => 'Administrador Argos',
                'password' => Hash::make('senha-segura'),
                'role' => 'administrador',
            ]
        );

        User::updateOrCreate(
            ['email' => 'fernandokerber@gmail.com'],
            [
                'tenant_id' => $tenant->id,
                'name' => 'Fernandokerber Admin',
                'password' => Hash::make('admin123'),
                'role' => 'administrador',
            ]
        );
    }
}
