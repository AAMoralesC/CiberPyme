<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;     // IMPORTANTE
use Illuminate\Support\Facades\Hash;   // para Hash::make
use Illuminate\Support\Facades\Gate;   // para autorización
use App\Models\User;
use App\Models\Client;
use App\Enums\Role;                    // si usas enum para role
use App\Models\Questionnaire;
use App\Models\QuestionnaireResponse;
use Illuminate\Validation\Rule;

class ClientController extends Controller
{
    public function create()
    {
        $questionnaires = Questionnaire::query()
            ->where('is_published', true)
            ->orderBy('title')
            ->get(['id','title']);

         return Inertia::render('Clients/Create', ['questionnaires' => $questionnaires,]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'      => ['required','string','max:255'],
            'logo'      => ['required','image','mimes:jpg,jpeg,png,webp','max:2048'],
            'address'   => ['required','string','max:255'],
            'phone'     => ['required','string','max:30'],
            'manager'   => ['required','string','max:255'],
            'email'     => ['required','email','max:255',
            Rule::unique('clients','email'),  // valida email único en clients
            Rule::unique('users','email'),   // FALTABA ESTO PARA VALIDAR EL EMAIL DEL USUARIO GLOBAL
],
            'password'  => ['required','string','min:6'],
            'questionnaire_id' => ['required','integer','exists:questionnaires,id'],
            
        ],
        // mensajes 
        [
            'required' => 'El campo :attribute es obligatorio.',
            'unique'   => 'Este :attribute ya está registrado.',
            'email'    => 'El :attribute debe ser un correo válido.',
            'image'    => 'El :attribute debe ser una imagen.',
        ],
        // atributos 
        [
            'name'     => 'nombre',
            'logo'     => 'logo',
            'address'  => 'dirección',
            'phone'    => 'teléfono',
            'manager'  => 'responsable',
            'email'    => 'correo',
            'password' => 'contraseña',
        ] 
    
    );

        $path = null;
        if ($request->hasFile('logo')) {
            // guarda en storage/app/public/logos
            $path = $request->file('logo')->store('logos', 'public');
        }

        DB::transaction(function () use ($data, $path) {
        // 1) Crear el usuario con rol cliente
            $user = User::create([
                'name'     => $data['manager'],          // responsable
                'email'    => $data['email'],
                'password' => Hash::make($data['password']),
                'role'     => Role::CLIENTE,  // o 'cliente' si no usas enum
            ]);

            // 2) Crear el cliente y enlazarlo al usuario
            Client::create([
                'user_id'   => $user->id,        // requiere la FK opcional
                'name'      => $data['name'],
                'logo_path' => $path,
                'address'   => $data['address'] ?? null,
                'phone'     => $data['phone'] ?? null,
                'manager'   => $data['manager'],
                'email'     => $data['email'],   // si tienes esta columna en clients
                'password'  => Hash::make($data['password']), // si guardas también en clients
                'status'     => null,
            ]);

            if (!empty($data['questionnaire_id'])) {
            QuestionnaireResponse::firstOrCreate(
                ['user_id' => $user->id, 'questionnaire_id' => $data['questionnaire_id']],
                ['status' => 'in_progress', 'current_index' => 0]
            );
        }
        
        });

        


        return redirect()->route('dashboard')->with('success','Cliente creado correctamente.');
    }

public function index(Request $request)
    {
        $search = trim($request->string('search')->toString());

        // 1) Base: listamos clientes con filtros
        $clients = Client::query()
            ->when($search, function ($q) use ($search) {
                $q->where(function ($qq) use ($search) {
                    $qq->where('name', 'like', "%{$search}%")
                       ->orWhere('manager', 'like', "%{$search}%")
                       ->orWhere('email', 'like', "%{$search}%")
                       ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->select('id','user_id','name','manager','email','phone','address','created_at')
            ->latest()
            ->paginate(10)
            ->withQueryString();

        // 2) Transformamos cada fila para incluir cuestionario asignado (último por user)
        $clients->getCollection()->transform(function ($c) {
            $qr = QuestionnaireResponse::with('questionnaire:id,title')
                ->where('user_id', $c->user_id)
                ->latest('id')
                ->first();

            return [
                'id'      => $c->id,
                'user_id' => $c->user_id,
                'name'    => $c->name,
                'manager' => $c->manager,
                'email'   => $c->email,
                'phone'   => $c->phone,
                'address' => $c->address,
                'created' => $c->created_at->format('Y-m-d'),
                'questionnaire' => $qr && $qr->questionnaire ? [
                    'id'    => $qr->questionnaire->id,
                    'title' => $qr->questionnaire->title,
                ] : null,
            ];
        });

        // 3) Cuestionarios publicados para el modal de edición
        $questionnaires = Questionnaire::query()
            ->where('is_published', true)
            ->orderBy('title')
            ->get(['id','title']);

        // 4) Render
        return Inertia::render('Clients/Index', [
            'clients'        => $clients,
            'questionnaires' => $questionnaires,
            'filters'        => ['search' => $search],
        ]);
    }

    public function results(QuestionnaireResponse $response)
    {
        Gate::authorize('view', $response);

        // opcional: solo permitir si está completado
        if ($response->status !== 'completed') {
            return redirect("/cliente/quiz/{$response->id}");
        }

        $response->load([
            'questionnaire.sections.questions.answerOptions',
            'answers',
        ]);

        $answerMap = $response->answers->keyBy('question_id');

        $sections = $response->questionnaire->sections->sortBy('order')->values()->map(function ($s) use ($answerMap) {
            return [
                'id' => $s->id,
                'title' => $s->title,
                'questions' => $s->questions->sortBy('order')->values()->map(function ($q) use ($answerMap) {
                    $a = $answerMap->get($q->id);
                    $selected = null;

                    if ($a) {
                        if (in_array($q->type, ['likert','single','single_choice'])) {
                            $opt = $q->answerOptions->firstWhere('id', $a->option_id);
                            $selected = $opt ? [
                                'id'    => $opt->id,
                                'label' => $opt->label,
                                'value' => (string) $opt->value,
                            ] : null;
                        } elseif ($q->type === 'bool') {
                            $selected = [
                                'label' => $a->value === '1' ? 'Sí' : 'No',
                                'value' => $a->value,
                            ];
                        } elseif ($q->type === 'text') {
                            $selected = [
                                'label' => $a->free_text,
                                'value' => null,
                            ];
                        } else {
                            $selected = [
                                'label' => (string)($a->value ?? ''),
                                'value' => $a->value,
                            ];
                        }
                    }

                    return [
                        'id'       => $q->id,
                        'text'     => $q->text,
                        'type'     => $q->type,
                        'selected' => $selected,
                        'options'  => $q->answerOptions->map(fn($op) => [
                            'id' => $op->id, 'label' => $op->label, 'value' => (string) $op->value
                        ])->values(),
                    ];
                }),
            ];
        });

        return Inertia::render('Clients/Quiz/Results', [
            'response' => [
                'id' => $response->id,
                'status' => $response->status,
                'completed_at' => optional($response->updated_at)->toDateTimeString(),
            ],
            'questionnaire' => [
                'id' => $response->questionnaire->id,
                'title' => $response->questionnaire->title,
            ],
            'sections' => $sections,
        ]);
    }

   public function update(Request $request, Client $client)
{
    // normaliza select vacío
    if ($request->has('questionnaire_id') && $request->input('questionnaire_id') === '') {
        $request->merge(['questionnaire_id' => null]);
    }

    $validated = $request->validate([
        'name'    => ['required','string','max:255'],
        'manager' => ['required','string','max:255'],
        // email único en clients (ignorando este client) **y** en users (ignorando su user_id)
        'email'   => [
            'required','email','max:255',
            Rule::unique('clients','email')->ignore($client->id),
            Rule::unique('users','email')->ignore($client->user_id),
        ],
        'phone'            => ['nullable','string','max:50'],
        'address'          => ['nullable','string','max:255'],
        'questionnaire_id' => ['nullable','exists:questionnaires,id'],
    ]);

    DB::transaction(function () use ($validated, $client) {
        // 1) Actualiza CLIENTE
        $client->update([
            'name'    => $validated['name'],
            'manager' => $validated['manager'],
            'email'   => $validated['email'],
            'phone'   => $validated['phone'] ?? null,
            'address' => $validated['address'] ?? null,
        ]);

        // 2) Actualiza USER (email y, si quieres, el nombre visible)
        if ($client->user_id) {
            User::whereKey($client->user_id)->update([
                'email' => $validated['email'],
                // opcional: sincroniza nombre del usuario con el responsable
                // 'name'  => $validated['manager'],
            ]);
        }

        // 3) (Re)asignación de cuestionario (si corresponde)
        if (array_key_exists('questionnaire_id', $validated)) {
            if (!empty($validated['questionnaire_id'])) {
                QuestionnaireResponse::updateOrCreate(
                    [
                        'user_id'          => $client->user_id,
                        'questionnaire_id' => $validated['questionnaire_id'],
                    ],
                    [
                        'status'        => 'in_progress',
                        'current_index' => 0,
                    ]
                );
            } else {
                // si quieres permitir "quitar" la asignación, podrías eliminar aquí
                // QuestionnaireResponse::where('user_id', $client->user_id)->delete();
            }
        }
    });

    return back()->with('success', 'Cliente y usuario actualizados.');
}

    
}
