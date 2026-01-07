<?php

namespace App\Services\Analysis;

use OpenAI;
use App\Models\Client;
use App\Models\QuestionnaireResponse;
use Illuminate\Support\Facades\DB;

class OpenAiAnalysisService
{
    public function __construct(private readonly string $model = '')
    {
    }

    public function analyze(Client $client, QuestionnaireResponse $qr): array
    {
        $model = $this->model ?: config('services.openai.model', 'gpt-4o-mini');

        // 1) Reunir respuestas reales desde la BD (answers + questions + sections)
        $flat = $this->composeAnswersFlatTextFromModels($qr);

        $system = <<<SYS
Eres un consultor senior en ciberseguridad para PYMES en Chile, quiero una respuesta extenda y sencilla en lenguaje natural sin tecnisismos, la idea es sabes como esta y darlos primero pasos para que entre la ciberseguridad.
Devuelve únicamente JSON válido con este esquema:
{
 "score": 0-100,
 "risk_level": "Bajo|Medio|Alto",
 "summary": "Resumen ejecutivo de la evaluación en maximo 500 palabras en lenguaje natural y entendible para un usario no técnico.",
 "recommendations": [{"title":"...","why":"...","impact":"Alto|Medio|Bajo","effort":"Alto|Medio|Bajo"}],
 "next_steps": [{"step":"...","owner":"Cliente|Proveedor|Mixto","eta_days":7}],
 "report_markdown": "Informe completo en Markdown (secciones, 30/60/90 días)"
}
SYS;

        // 2) Prompt legible: sección, pregunta y respuesta
        $user = <<<USR
Empresa: {$client->name}
Responsable: {$client->manager}

Respuestas del cuestionario (por sección):
{$flat}

Tarea:
1) Evalúa madurez (0-100) y clasifícala (Bajo/Medio/Alto) y dame una razon de porque se evalua de la forma que,Resumen ejecutivo de la evaluación en maximo 500 palabras en lenguaje natural y entendible para un usario no técnico.
2) 10 Recomienda acciones priorizadas da una breve explicacion en un lenguaje natural no tecnico en 100 palabras con impacto/esfuerzo.
3) Define próximos pasos con responsable y tiempos y da una breve explicacion en un lenguaje natural no tecnico en 100 palabras, que sea de lo mas facil de realizar a lo mas complejo.
4) Genera "report_markdown" listo para entregar al cliente.
5) Devuelve únicamente el JSON del esquema.
USR;

        // 3) Llamada a OpenAI
        $clientAI = OpenAI::client(config('services.openai.key'));
        $resp = $clientAI->chat()->create([
            'model' => $model,
            'messages' => [
                ['role' => 'system', 'content' => $system],
                ['role' => 'user',   'content' => $user],
            ],
            'temperature' => 0.6,
            'max_tokens'  => 4000,

        ]);

        // 4) Limpieza y parseo del JSON (soporta ```json ... ```)
        $content = $resp->choices[0]->message->content ?? '';
        $jsonStr = $this->extractJson($content);

        $data = json_decode($jsonStr, true);

        // 5) Siempre devolver prompt y modelo; si no es JSON, marcar error pero sin perder el prompt
        if (!is_array($data)) {
            return [
                '_raw'         => $content,
                'prompt_sent'  => $system." - ".$user,     // SIEMPRE guardamos el prompt
                'model'        => $model,
                'error'        => 'non_json',
                'summary'      => null,
                'recommendations' => null,
                'next_steps'      => null,
                'report_markdown' => null,
                'score'           => null,
                'risk_level'      => null,
            ];
        }

        // 6) Éxito: adjuntar raw/prompt/model
        $data['_raw']        = $content; // si quieres todo el objeto: json_encode($resp)
        $data['prompt_sent'] = $system." - ".$user;
        $data['model']       = $model;

        return $data;
    }

    /**
     * Lee respuestas desde la BD y devuelve un texto plano por secciones:
     * "Sección X
     *  - Pregunta: Respuesta"
     */
    private function composeAnswersFlatTextFromModels(QuestionnaireResponse $qr): string
{
    // Cargamos las mismas relaciones que usa la vista
    $qr->loadMissing([
        'questionnaire.sections.questions.answerOptions',
        'answers',
    ]);

    // Mapa rápido: question_id -> Answer
    $answerMap = $qr->answers->keyBy('question_id');

    $lines = [];
    $sections = $qr->questionnaire->sections->sortBy('order')->values();

    foreach ($sections as $section) {
        $lines[] = "{$section->title}:";
        $questions = $section->questions->sortBy('order')->values();

        foreach ($questions as $q) {
            $a = $answerMap->get($q->id);
            $visible = '(Sin respuesta)';

            if ($a) {
                if (in_array($q->type, ['likert', 'single', 'single_choice'])) {
                    // buscar la opción seleccionada y mostrar su LABEL (lo que ve el usuario)
                    $opt = $q->answerOptions->firstWhere('id', $a->option_id);
                    if ($opt) {
                        $visible = $opt->label;
                    } elseif (!is_null($a->value) && $a->value !== '') {
                        // fallback por si vino solo un value
                        $visible = (string) $a->value;
                    }
                } elseif ($q->type === 'bool') {
                    $visible = ($a->value === '1' || $a->value === 1 || $a->value === true) ? 'Sí' : 'No';
                } elseif ($q->type === 'text') {
                    $visible = $a->free_text ?? '';
                    if ($visible === '') $visible = '(Sin respuesta)';
                } else {
                    // otros tipos: usa value si existe, si no free_text
                    $visible = (string) ($a->value ?? '');
                    if ($visible === '' && !empty($a->free_text)) {
                        $visible = $a->free_text;
                    }
                    if ($visible === '') $visible = '(Sin respuesta)';
                }
            }

            $lines[] = "- {$q->text}: {$visible}";
        }
    }

    return implode("\n", $lines);
}

    /**
     * Intenta extraer el primer objeto JSON de un texto.
     * - Quita fences ```json ... ```
     * - Si no hay JSON claro, retorna el texto tal cual.
     */
    private function extractJson(string $content): string
    {
        $trim = trim($content);

        // Quitar fences tipo ```json ... ```
        if (preg_match('/```json(.*?)```/is', $trim, $m)) {
            return trim($m[1]);
        }
        if (preg_match('/```(.*?)```/is', $trim, $m)) {
            return trim($m[1]);
        }

        // Si empieza con { y termina con }, intentar directo
        if (str_starts_with($trim, '{') && str_ends_with($trim, '}')) {
            return $trim;
        }

        // Búsqueda simple del primer bloque JSON (no perfecta, pero ayuda)
        $start = strpos($trim, '{');
        $end   = strrpos($trim, '}');
        if ($start !== false && $end !== false && $end > $start) {
            return substr($trim, $start, $end - $start + 1);
        }

        // fallback: devolver el contenido original (fallará el decode y marcamos non_json)
        return $trim;
    }
}
