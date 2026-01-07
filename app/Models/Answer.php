<?php
// app/Models/Answer.php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Answer extends Model
{
    protected $fillable = ['questionnaire_response_id', 'question_id', 'option_id', 'value', 'free_text'];
    public function response() { return $this->belongsTo(QuestionnaireResponse::class,'questionnaire_response_id'); }
    public function question() { return $this->belongsTo(Question::class); }
    public function option() {return $this->belongsTo(\App\Models\AnswerOption::class, 'option_id');}
}

