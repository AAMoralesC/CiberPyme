<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\QuestionnaireResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Illuminate\Support\Carbon;


class ResultsController extends Controller
{
    public function index()
    {
        $rows = DB::table('questionnaire_responses as qr')
        ->leftJoin('users as u',   'u.id',   '=', 'qr.user_id')
        ->leftJoin('clients as c', 'c.user_id', '=', 'u.id') // empresa
        ->leftJoin('ai_analyses as aa', 'aa.questionnaire_response_id', '=', 'qr.id')
        ->leftJoin('answers as an', 'an.questionnaire_response_id', '=', 'qr.id') // <- respuestas
        ->select([
            'qr.id as response_id',
            DB::raw('COALESCE(u.name, "—") as responsable'),
            DB::raw('COALESCE(c.name, "—") as empresa'),
            'qr.status',
            'aa.status as ai_status',
            // última actividad: el máximo entre respuestas y el propio QR
            DB::raw('GREATEST(
                COALESCE(MAX(an.updated_at), "1970-01-01 00:00:00"),
                COALESCE(MAX(an.created_at), "1970-01-01 00:00:00"),
                COALESCE(qr.updated_at,      "1970-01-01 00:00:00")
            ) as last_modified'),
        ])
        // por usar agregados, hay que agrupar el resto de columnas
        ->groupBy('qr.id','u.name','c.name','qr.status','aa.status','qr.updated_at')
        ->orderByDesc('last_modified')
        ->paginate(10)
        ->through(function ($r) {
            // formatea la fecha (ajusta a tu huso horario si quieres)
            $fmt = null;
            if ($r->last_modified && $r->last_modified !== '1970-01-01 00:00:00') {
                $fmt = Carbon::parse($r->last_modified)->format('Y-m-d H:i');
            }
            return [
                'response_id' => $r->response_id,
                'responsable' => $r->responsable,
                'empresa'     => $r->empresa,
                'updated_at'  => $fmt,               // <- la vista ya lo usa
                'status'      => $r->status,
                'ai_status'   => $r->ai_status,
            ];
        });

        return inertia('Admin/Results/Index', ['rows' => $rows]);
    }

    public function show(QuestionnaireResponse $response)
    {
           // Solo renderiza la vista con un texto
        return Inertia::render('Admin/Results/Show', [
            'message' => 'Hola',
        ]);
    }

    public function analyze(QuestionnaireResponse $response) { abort(501); } // siguiente parte
}
