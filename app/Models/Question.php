<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Question extends Model
{
    protected $fillable = ['section_id','text','type','position','meta'];
    protected $casts = ['meta' => 'array'];

    public function section()
    {
        return $this->belongsTo(Section::class);
    }

    public function options()
    {
        return $this->hasMany(AnswerOption::class)->orderBy('position');
    }
    
    public function answerOptions()
    {
        // ajusta el FQCN si tu modelo está en otro namespace
        return $this->hasMany(AnswerOption::class, 'question_id');
    }
}
