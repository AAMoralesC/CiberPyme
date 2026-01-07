<?php
namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Storage;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\BelongsTo;


class Client extends Model
{
    // Asegúrate de permitir user_id o usa la relación para crearlo
    protected $fillable = [
        'user_id','name','logo_path','address','phone','manager','email','password','status'
    ];
    
    public function responses(): HasMany
    {
        // Ajusta el nombre del modelo/tabla si difiere
        return $this->hasMany(\App\Models\QuestionnaireResponse::class, 'client_id');
    }
    
public function aiAnalyses()
{
    return $this->hasMany(\App\Models\AiAnalysis::class, 'client_id');
}

// último análisis IA con estado succeeded
public function latestSucceededAiAnalysis()
{
    return $this->hasOne(\App\Models\AiAnalysis::class, 'client_id')
        ->ofMany('id', 'max', function ($q) {
            $q->where('status', 'succeeded');
        });
}
    
    protected $appends = ['logo_url'];

    public function getLogoUrlAttribute(): ?string
    {
        if (!$this->logo_path) return null;
        return Storage::url($this->logo_path); // ej: /storage/logos/xxx.jpg
    }

    public function user()
    {
        return $this->belongsTo(\App\Models\User::class);
    }
}

/**
 * Minimal Analysis model so static analyzers and the app can resolve App\Models\Analysis.
 * Adjust fields and relationships as needed for your application.
 */
class Analysis extends Model
{
    protected $fillable = [
        'client_id',
        'report', // example column
    ];

    public function client(): BelongsTo
    {
        return $this->belongsTo(\App\Models\Client::class, 'client_id');
    }
}