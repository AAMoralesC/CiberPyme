<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Questionnaire extends Model
{
    protected $fillable = ['title','description','is_published'];
    protected $casts = ['is_published' => 'boolean'];

    public function sections()
    {
        return $this->hasMany(Section::class)->orderBy('position');
    }
}
