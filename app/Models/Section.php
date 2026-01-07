<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Section extends Model
{
    protected $fillable = ['questionnaire_id','title','description','position'];

    public function questionnaire()
    {
        return $this->belongsTo(Questionnaire::class);
    }

    public function questions()
    {
        return $this->hasMany(Question::class)->orderBy('position');
    }
}
