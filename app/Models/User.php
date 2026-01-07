<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = ['name','email','password','role'];

    // Usa solo un mecanismo de casts; te propongo el método:
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password'          => 'hashed',
            'role'              => \App\Enums\Role::class, // mueve aquí el enum
        ];
    }

    // ✅ relación correcta
    public function client()
    {
        return $this->hasOne(\App\Models\Client::class);
    }
}
