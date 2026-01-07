<?php

namespace App\Http\Controllers;

use App\Models\Client;
use App\Models\Analysis;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Dompdf\Options;
use Dompdf\Dompdf;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function latest(Client $client)
{
    $a = DB::table('ai_analyses as a')
        ->join('questionnaire_responses as qr', 'qr.id', '=', 'a.questionnaire_response_id')
        ->where('a.client_id', $client->id)
        ->where('a.status', 'succeeded')
        ->where('qr.status', 'completed')
        ->orderByDesc('a.id')
        ->select('a.*')
        ->first();

    abort_if(!$a, 404, 'Sin análisis disponible');

    return response()->json([
        'company'  => [
            'name'     => $client->name,
            'address'  => $client->address,
            'phone'    => $client->phone,
            'manager'  => $client->manager,
            'email'    => $client->email,
            'logo_url' => $client->logo_path ? asset('storage/'.$client->logo_path) : null,
        ],
        'analysis' => [
            'id'               => $a->id,
            'status'           => $a->status,
            'score'            => $a->score,
            'risk_level'       => $a->risk_level,
            'summary'          => $a->summary,
            'recommendations'  => json_decode($a->recommendations ?? '[]', true),
            'next_steps'       => json_decode($a->next_steps ?? '[]', true),
            'report_markdown'  => $a->report_markdown,
            'updated_at'       => optional($a->updated_at)->format('Y-m-d H:i'),
        ],
    ]);
}
    public function index()
    {
        // Puedes permitir ?per_page= en la URL (por defecto 10)
        $perPage = (int) request('per_page', 10);
        if ($perPage <= 0 || $perPage > 100) {
            $perPage = 10;
        }

        // Subconsulta: último ai_analysis SUCCEEDED y con questionnaire_response COMPLETED por cliente
        $latestSucceededPerClient = DB::table('ai_analyses as a')
            ->join('questionnaire_responses as qr', 'qr.id', '=', 'a.questionnaire_response_id')
            ->where('a.status', 'succeeded')
            ->where('qr.status', 'completed')
            ->selectRaw('MAX(a.id) as last_ai_id, a.client_id')
            ->groupBy('a.client_id');

        // Query base con joins
        $query = Client::query()
            ->joinSub($latestSucceededPerClient, 'last_a', function ($join) {
                $join->on('last_a.client_id', '=', 'clients.id');
            })
            ->join('ai_analyses as aa', 'aa.id', '=', 'last_a.last_ai_id')
            ->select([
                'clients.id',
                'clients.name',
                'clients.manager',
                'clients.email',
                'clients.phone',
                'clients.logo_path',
                'aa.score',
                'aa.risk_level',
                'aa.updated_at',
            ])
            ->orderBy('clients.name');

        // Paginación + mapeo sin perder metadatos del paginador
        $rows = $query
            ->paginate($perPage)
            ->withQueryString()
            ->through(function ($c) {
                return [
                    'id'         => $c->id,
                    'name'       => $c->name,
                    'manager'    => $c->manager,
                    'email'      => $c->email,
                    'phone'      => $c->phone,
                    'logo_url'   => $c->logo_path ? asset('storage/'.$c->logo_path) : null,
                    'score'      => $c->score,
                    'risk_level' => $c->risk_level,
                    'updated_at' => optional($c->updated_at)?->format('Y-m-d H:i'),
                ];
            });

        return Inertia::render('Reports/Index', [
            'rows' => $rows,
        ]);
    }

    /** Genera (si falta) y descarga el PDF del último análisis IA del cliente — sin Blade */
    public function pdf(Client $client)
    {
        $dir  = "reports/clients/{$client->id}";
        $file = "{$dir}/informe.pdf";
        $abs  = storage_path('app/'.$file); // storage/app/reports/clients/{id}/informe.pdf

        // Si ya existe -> descargar directo por ruta absoluta
        if (file_exists($abs)) {
            return response()->download($abs, "Informe-{$client->name}.pdf");
        }

        // Último análisis SUCCEEDED + response COMPLETED
        $analysis = DB::table('ai_analyses as a')
            ->join('questionnaire_responses as qr', 'qr.id', '=', 'a.questionnaire_response_id')
            ->where('a.client_id', $client->id)
            ->where('a.status', 'succeeded')
            ->where('qr.status', 'completed')
            ->orderByDesc('a.id')
            ->select('a.*')
            ->first();

        abort_if(!$analysis, 404, 'No hay análisis IA disponible para este cliente.');

        // Resolver path absoluto del logo para Dompdf (no usar URL)
        $logoAbs = null;
        if (!empty($client->logo_path)) {
            // 1) público vía symlink
            $candidate = public_path('storage/' . ltrim($client->logo_path, '/'));
            if (!file_exists($candidate)) {
                // 2) fallback directo a storage app/public
                $candidate = storage_path('app/public/' . ltrim($client->logo_path, '/'));
            }
            if (file_exists($candidate)) {
                $logoAbs = $candidate;
            }
        }

        // Datos y HTML (sin Blade)
        $data = [
            'client'  => [
                'name'    => $client->name,
                'manager' => $client->manager,
                'email'   => $client->email,
                'phone'   => $client->phone,
                'address' => $client->address,
                'logo'    => $logoAbs, // path absoluto o null
            ],
            'analysis' => [
                'score'           => $analysis->score,
                'risk_level'      => $analysis->risk_level,
                'summary'         => $analysis->summary,
                'recommendations' => json_decode($analysis->recommendations ?? '[]', true),
                'next_steps'      => json_decode($analysis->next_steps ?? '[]', true),
                'report_markdown' => $analysis->report_markdown,
                'updated_at'      => $analysis->updated_at,
            ],
            'generated_at' => now()->format('Y-m-d H:i'),
        ];

        $html = $this->renderAnalysisHtml($data);

        // Dompdf con opciones para SVG/HTML5/remote
        $options = new Options();
        $options->set('defaultFont', 'DejaVu Sans');
        $options->set('isRemoteEnabled', true);
        $options->set('isHtml5ParserEnabled', true);
        $options->set('enable_svg', true);
        $options->set('enable_remote', true);
        $options->set('enable_css_float', true);

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html, 'UTF-8');
        $dompdf->setPaper('A4', 'portrait');
        $dompdf->render();

        // Crear el directorio completo si no existe
        if (!file_exists(dirname($abs))) {
            mkdir(dirname($abs), 0775, true);
        }

        // Guardar el PDF
        file_put_contents($abs, $dompdf->output());

        return response()->download($abs, "Informe-{$client->name}.pdf");
    }

    private function renderAnalysisHtml(array $data): string
    {
        $c  = $data['client'];
        $a  = $data['analysis'];
        $ts = $data['generated_at'];
        $e  = fn($v) => htmlspecialchars((string)($v ?? ''), ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');

        $lvl = strtolower((string)($a['risk_level'] ?? ''));
        $badgeBg = '#6c757d';
        if ($lvl === 'alto')  $badgeBg = '#dc3545';
        if ($lvl === 'medio') $badgeBg = '#fd7e14';
        if ($lvl === 'bajo')  $badgeBg = '#198754';

        $score = is_numeric($a['score'] ?? null) ? (int)$a['score'] : null;
        if ($lvl === 'alto')       { $risk = 85; }
        elseif ($lvl === 'medio')  { $risk = 50; }
        elseif ($lvl === 'bajo')   { $risk = 15; }
        else                       { $risk = is_numeric($score) ? (100 - max(0, min(100, $score))) : 50; }
        $angle = -90 + (180 * max(0, min(100, $risk))) / 100;

        // SVG del gauge (robusto en Dompdf)
        $gaugeSvg = <<<SVG
<svg viewBox="-110 -110 220 140" width="100%" height="130" aria-label="Indicador de riesgo">
  <path d="M -100 0 A 100 100 0 0 1 100 0" fill="none" stroke="#e9ecef" stroke-width="16" />
  <path d="M -100 0 A 100 100 0 0 1 -33.3 -94.3" fill="none" stroke="#198754" stroke-width="16" />
  <path d="M -33.3 -94.3 A 100 100 0 0 1 33.3 -94.3" fill="none" stroke="#fd7e14" stroke-width="16" />
  <path d="M 33.3 -94.3 A 100 100 0 0 1 100 0" fill="none" stroke="#dc3545" stroke-width="16" />
  <g transform="rotate({$angle})">
    <polygon points="0,-78 6,-64 -6,-64" fill="{$badgeBg}" />
    <line x1="0" y1="-64" x2="0" y2="-10" stroke="{$badgeBg}" stroke-width="4" />
    <circle cx="0" cy="0" r="8" fill="{$badgeBg}" />
  </g>
</svg>
SVG;

        // Logo
        $logo = '';
        if (!empty($c['logo']) && file_exists($c['logo'])) {
            $logo = '<img src="file://'.$c['logo'].'" style="width:80px;height:80px;object-fit:contain;border:1px solid #e9ecef;border-radius:6px;background:#fff;">';
        } else {
            $logo = '<div style="width:80px;height:80px;border:1px solid #e9ecef;border-radius:6px;background:#f8f9fa;"></div>';
        }

        // Recomendaciones en dos columnas con tabla
        $recsTable = '';
        if (!empty($a['recommendations']) && is_array($a['recommendations'])) {
            $pairs = array_chunk($a['recommendations'], 2);
            $rows  = [];
            foreach ($pairs as $pair) {
                $left  = $pair[0] ?? null;
                $right = $pair[1] ?? null;
                $rows[] =
                  '<tr>'.
                    '<td style="width:50%;padding:6px;vertical-align:top;">'.($left  ? $this->renderRec($left, $e)  : '').'</td>'.
                    '<td style="width:50%;padding:6px;vertical-align:top;">'.($right ? $this->renderRec($right, $e) : '').'</td>'.
                  '</tr>';
            }
            $recsTable =
              '<table width="100%" cellspacing="0" cellpadding="0" style="border-collapse:separate;border-spacing:0;">'
              .implode('', $rows).
              '</table>';
        }

        // CSS para Dompdf
        $css = <<<CSS
* { box-sizing: border-box; }
body { font-family: DejaVu Sans, Arial, Helvetica, sans-serif; font-size: 12px; color:#212529; margin:0; }
.wrapper { padding:16px; }

/* Banner: color sólido (sin gradiente) */
.banner { background:#0d6efd; color:#fff; border-radius:8px; padding:12px 14px; margin-bottom:12px; }
.banner-table { width:100%; }
.banner-title { font-size:16px; font-weight:700; }
.banner-right { text-align:right; font-size:11px; opacity:.9; }

/* Card genérica */
.card { border:1px solid #e9ecef; border-radius:8px; background:#fff; padding:10px; margin-bottom:10px; }

/* Título sección */
.section-h { background:#f3f5f8; border:1px solid #e9ecef; border-radius:6px; padding:6px 8px; font-weight:700; color:#516173; margin:10px 0 6px; }

/* Cliente */
.client-table { width:100%; }
.client-logo { width:90px; vertical-align:top; }
.client-data { padding-left:10px; }
.small { color:#6c757d; }

/* Indicador */
svg { display:block; margin:0 auto; } /* centra el gauge */
.center { text-align:center; }
.score { font-size:22px; font-weight:700; color:#212529; }
.badge { display:inline-block; padding:3px 8px; border-radius:999px; color:#fff; font-size:11px; background:{$badgeBg}; }

/* Recomendación tarjeta */
.rec { border:1px solid #e9ecef; border-radius:8px; padding:8px; }
.rec-title { font-weight:700; margin-bottom:3px; color:#1d4ed8; }
.rec-why { color:#6c757d; font-size:11px; margin:3px 0 4px; }
.rec-meta { color:#6c757d; font-size:11px; }

/* Pasos */
.steps { margin:6px 0 0 18px; }
.steps li { margin:4px 0; }

/* Conclusión */
.conclusion { border:1px solid #cbeecd; background:#eefaf0; border-radius:8px; padding:10px; }
CSS;

        // HTML
        return <<<HTML
<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>Informe de Seguridad - {$e($c['name'])}</title>
  <style>{$css}</style>
</head>
<body>
<div class="wrapper">

  <!-- Banner -->
  <div class="banner">
    <table class="banner-table" cellspacing="0" cellpadding="0">
      <tr>
        <td class="banner-title">Informe de Evaluación de Seguridad</td>
        <td class="banner-right">Informe generado: {$e($ts)}</td>
      </tr>
    </table>
  </div>

  <!-- Cliente -->
  <div class="card">
    <table class="client-table" cellspacing="0" cellpadding="0">
      <tr>
        <td class="client-logo">{$logo}</td>
        <td class="client-data">
          <div style="font-weight:700;">{$e($c['name'])}</div>
          <div class="small">Encargado: {$e($c['manager'] ?? '—')}</div>
          <div class="small">Email: {$e($c['email'] ?? '—')}</div>
          <div class="small">Teléfono: {$e($c['phone'] ?? '—')}</div>
        </td>
      </tr>
    </table>
  </div>

  <!-- Indicador -->
  <div class="section-h">Indicador de Riesgo</div>
  <div class="card">
    {$gaugeSvg}
    <div class="center">
      <div class="score">{$e($score ?? '—')}</div>
      <div class="small" style="margin-top:-2px;">Puntaje / 100</div>
      <div style="margin-top:6px;"><span class="badge">{$e($a['risk_level'] ?? '—')}</span></div>
    </div>
  </div>

  <!-- Resumen -->
  <div class="section-h">Resumen del Análisis</div>
  <div class="card">{$e($a['summary'] ?? '—')}</div>

  <!-- Recomendaciones -->
  <div class="section-h">Recomendaciones Prioritarias</div>
  <div class="card">{$recsTable}</div>

  <!-- Pasos -->
  <div class="section-h">Pasos a Seguir</div>
  <div class="card">
    <ol class="steps">
      {$this->renderSteps($a['next_steps'] ?? [], $e)}
    </ol>
  </div>

  <!-- Conclusión -->
  <div class="section-h">Conclusión</div>
  <div class="conclusion">
    Implementar estos pasos ayudará a proteger la información y el funcionamiento de la empresa, reduciendo
    riesgos y ganando confianza de los clientes. No se requieren grandes inversiones, solo compromiso y constancia.
  </div>

</div>
</body>
</html>
HTML;
    }

    private function renderRec(array $r, callable $e): string
    {
        $title  = $e($r['title'] ?? 'Sin título');
        $why    = trim((string)($r['why'] ?? ''));
        $impact = trim((string)($r['impact'] ?? ''));
        $effort = trim((string)($r['effort'] ?? ''));
        $whyLine  = $why !== '' ? '<div class="rec-why">'.$e($why).'</div>' : '';
        $meta     = [];
        if ($impact !== '') $meta[] = 'Impacto: '.$e($impact);
        if ($effort !== '') $meta[] = 'Esfuerzo: '.$e($effort);
        $metaLine = $meta ? '<div class="rec-meta">'.implode(' · ', $meta).'</div>' : '';
        return '<div class="rec"><div class="rec-title">'.$title.'</div>'.$whyLine.$metaLine.'</div>';
    }

    private function renderSteps($steps, callable $e): string
    {
        if (!is_array($steps) || empty($steps)) return '';
        $html = '';
        foreach ($steps as $s) {
            $main  = $e($s['step'] ?? $s['action'] ?? '—');
            $owner = trim((string)($s['owner'] ?? ''));
            $eta   = $s['eta_days'] ?? null;
            $meta  = [];
            if ($owner !== '') $meta[] = $e($owner);
            if ($eta !== null && $eta !== '') $meta[] = $e($eta).' días';
            $metaLine = $meta ? ' <span class="small">('.implode(', ', $meta).')</span>' : '';
            $html .= "<li>{$main}{$metaLine}</li>";
        }
        return $html;
    }

    public function preview(Client $client)
    {
        // Último análisis (SUCCEEDED) con response COMPLETED
        $a = DB::table('ai_analyses as ai')
            ->join('questionnaire_responses as qr', 'qr.id', '=', 'ai.questionnaire_response_id')
            ->where('ai.client_id', $client->id)
            ->where('ai.status', 'succeeded')
            ->where('qr.status', 'completed')
            ->orderByDesc('ai.id')
            ->select('ai.*')
            ->first();

        abort_if(!$a, 404, 'No hay análisis IA para este cliente.');

        $company = [
            'name'     => $client->name,
            'address'  => $client->address,
            'phone'    => $client->phone,
            'manager'  => $client->manager,
            'email'    => $client->email,
            'logo_url' => $client->logo_path ? asset('storage/'.$client->logo_path) : null,
        ];

        $analysis = [
            'id'               => $a->id,
            'status'           => $a->status,
            'score'            => $a->score,
            'risk_level'       => $a->risk_level,
            'summary'          => $a->summary,
            'recommendations'  => json_decode($a->recommendations ?? '[]', true),
            'next_steps'       => json_decode($a->next_steps ?? '[]', true),
            'report_markdown'  => $a->report_markdown,
            'updated_at'       => optional($a->updated_at)->format('Y-m-d H:i'),
        ];

        return response()->json([
            'analysis' => $analysis,
            'company'  => $company,
            'site'     => ['logo_url' => asset('images/logo.png')], // ajusta si usas otro logo
        ]);
    }

public function sendEmail($clientId)
    {
        Log::info('Iniciando envío de correo para cliente ID: ' . $clientId);
        // Buscar el cliente y su último análisis completado
        $a = DB::table('ai_analyses as ai')
            ->join('questionnaire_responses as qr', 'qr.id', '=', 'ai.questionnaire_response_id')
            ->where('ai.client_id', $clientId)
            ->where('ai.status', 'succeeded')
            ->where('qr.status', 'completed')
            ->orderByDesc('ai.id')
            ->select('ai.*')
            ->first();

        if (!$a) {
            return response()->json(['error' => 'No se encontró un análisis completado para este cliente.'], 404);
        }

        // Obtener los datos del cliente
        $client = DB::table('clients')->find($clientId);

        if (!$client || !$client->email) {
            return response()->json(['error' => 'El cliente no tiene correo configurado.'], 422);
        }

        // Decodificar campos JSON
        $recommendations = json_decode($a->recommendations ?? '[]', true);
        $next_steps = json_decode($a->next_steps ?? '[]', true);

        // Determinar color del riesgo
        $color = match(strtolower($a->risk_level)) {
            'bajo' => '#28a745',
            'medio' => '#fd7e14',
            'alto' => '#dc3545',
            default => '#6c757d'
        };

        // === HTML del correo ===
        $html = "
        <html>
        <body style='font-family: Arial, sans-serif; background:#f8f9fa; color:#333; padding:20px;'>
            <div style='max-width:700px; margin:auto; background:white; border-radius:10px; overflow:hidden;'>
                <div style='background:linear-gradient(90deg,#007bff,#00a6c8); color:white; padding:15px 20px;'>
                    <h2 style='margin:0;'>Informe de Evaluación de Seguridad</h2>
                    <small>Generado: " . now()->format('d-m-Y H:i:s') . "</small>
                </div>
                <div style='padding:20px;'>
                    <h3 style='margin-top:0;'>Datos de la Empresa</h3>
                    <p><strong>{$client->name}</strong></p>
                    <p>Dirección: {$client->address}</p>
                    <p>Teléfono: {$client->phone}</p>
                    <p>Encargado/a: {$client->manager}</p>
                    <p>Email: {$client->email}</p>
                </div>
                <div style='padding:20px; background:#f9f9f9;'>
                    <h3>Indicador de Riesgo</h3>
                    <p style='font-size:32px; color:{$color}; font-weight:bold;'>{$a->score}/100</p>
                    <p style='color:{$color}; font-weight:bold; text-transform:uppercase;'>{$a->risk_level}</p>
                </div>
                <div style='padding:20px;'>
                    <h3>Resumen del Análisis</h3>
                    <p>{$a->summary}</p>
                </div>";

        // === Recomendaciones ===
        if (!empty($recommendations)) {
            $html .= "<div style='padding:20px; background:#f9fafb;'>
                <h3>Recomendaciones Prioritarias</h3>";
            foreach ($recommendations as $r) {
                $html .= "
                    <div style='border:1px solid #ddd; border-radius:5px; padding:10px; margin:10px 0;'>
                        <strong style='color:#007bff;'>{$r['title']}</strong>
                        <p>{$r['why']}</p>
                        <small><strong>Impacto:</strong> {$r['impact']} | <strong>Esfuerzo:</strong> {$r['effort']}</small>
                    </div>";
            }
            $html .= "</div>";
        }

        // === Pasos a seguir ===
        if (!empty($next_steps)) {
            $html .= "<div style='padding:20px;'>
                <h3>Pasos a Seguir</h3>
                <ol>";
            foreach ($next_steps as $s) {
                $html .= "<li>{$s['step']} <small>({$s['owner']}, {$s['eta_days']} días)</small></li>";
            }
            $html .= "</ol></div>";
        }

        // === Conclusión ===
        $html .= "
            <div style='padding:20px; background:#eaf9ea;'>
                <h3>Conclusión</h3>
                <p>La implementación de estas medidas fortalecerá la seguridad digital de tu empresa y reducirá los riesgos asociados.</p>
            </div>
        </div>
        </body>
        </html>";

        // === Enviar correo ===
        Mail::html($html, function ($message) use ($client) {
            $message->to($client->email, $client->manager ?? $client->name)
                ->subject('Informe de Evaluación de Seguridad - ' . $client->name);
        });

        //return response()->json(['success' => true]);
    }


}
