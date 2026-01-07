<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class ScaleTemplate extends Model
{
    protected $fillable = ['name','items'];
    protected $casts = ['items' => 'array'];
}
