<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use App\Models\User;

class DemoUserSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'juan.toledo@nexit.cl'],
            ['name' => 'Juan Carlos', 'password' => Hash::make('password')]
        );
    }
}
