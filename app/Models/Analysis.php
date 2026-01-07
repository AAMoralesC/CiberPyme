<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Casts\AsArrayObject;

class Analysis extends Model
{
    protected $fillable = [
        'client_id','status','score','risk_level','summary',
        'recommendations','next_steps','report_markdown','prompt_sent'
    ];

    protected $casts = [
        'recommendations' => AsArrayObject::class,
        'next_steps'      => AsArrayObject::class,
    ];

    public function client()
    {
        return $this->belongsTo(Client::class);
    }
}
