<?php

// app/Models/QuestionnaireResponse.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QuestionnaireResponse extends Model
{
    protected $fillable = [
        'user_id','questionnaire_id','status','current_index'
    ];
    public function answers() { return $this->hasMany(Answer::class); }
    public function questionnaire() { return $this->belongsTo(Questionnaire::class); }
    public function user() { return $this->belongsTo(User::class); }
    
    public function client()
    {
        return $this->belongsTo(Client::class);
    }    
    
    protected $table = 'questionnaire_responses';
}
