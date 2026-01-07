<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

use App\Http\Controllers\AuthController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\MfaController;
use App\Http\Middleware\AdminOnly;
use App\Http\Middleware\EnsureClientRole;

// Admin controllers
use App\Http\Controllers\Admin\QuestionnaireController;
use App\Http\Controllers\Admin\SectionController;
use App\Http\Controllers\Admin\QuestionController;
use App\Http\Controllers\Admin\OptionController;
use App\Http\Controllers\Admin\QuestionnairePreviewController as Preview;
use App\Http\Controllers\ClientController;
use App\Http\Controllers\Client\ClientQuizController;
use App\Http\Controllers\Admin\ResultsController;
use App\Http\Controllers\AnalysisController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\Admin\SettingsController;
use Inertia\Middleware;

use App\Http\Controllers\ContactController;

    Route::get('/', function () {return Inertia::render('Landing/Index');})->name('landing');
    Route::post('/contact', [ContactController::class, 'store']);
/* Invitados (login) */
    Route::middleware('guest')->group(function () {
    Route::get('/login', fn () => Inertia::render('Auth/Login'))->name('login');
    Route::post('/login', [AuthController::class, 'login'])->name('login.attempt');
});

/* Logout */
    Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

/* Post-login protegido por MFA (usa la CLASE del middleware) */
    Route::middleware(['auth', \App\Http\Middleware\EnsureMfaIsVerified::class])->group(function () {
    //Route::get('/', fn () => redirect()->route('dashboard'));
    Route::get('/dashboard', [DashboardController::class, 'index'])->name('dashboard');

    // (si aplica) rutas internas adicionales
    Route::get('/quiz/{q}',         [Preview::class, 'start'])->name('quiz.start');
    Route::post('/quiz/{q}/save',   [Preview::class, 'save'])->name('quiz.save');
    Route::post('/quiz/{q}/finish', [Preview::class, 'finish'])->name('quiz.finish');
});

/* Cliente autenticado (también pasa por MFA) */
    Route::middleware(['auth', \App\Http\Middleware\EnsureMfaIsVerified::class, EnsureClientRole::class])->group(function () {
    Route::get('/cliente/quiz', [ClientQuizController::class, 'entry'])->name('cliente.quiz.entry');
    Route::get('/cliente/quiz/{response}', [ClientQuizController::class, 'show'])->whereNumber('response')->name('cliente.quiz.show');
    Route::post('/cliente/quiz/{response}/save', [ClientQuizController::class, 'save'])->name('cliente.quiz.save');
    Route::post('/cliente/quiz/{response}/submit', [ClientQuizController::class, 'submit'])->name('cliente.quiz.submit');
    Route::get('/cliente/quiz/{response}/results', [ClientQuizController::class, 'results'])->name('cliente.quiz.results');
});

/* Admin (solo admin) — ahora TAMBIÉN pasa por MFA */
    Route::middleware(['auth', \App\Http\Middleware\EnsureMfaIsVerified::class, AdminOnly::class])
    ->prefix('admin')
    ->name('admin.')
    ->group(function () {
        // Questionnaires
        Route::get('/questionnaires', [QuestionnaireController::class, 'index'])->name('q.index');
        Route::get('/questionnaires/{q}', [QuestionnaireController::class, 'edit'])->name('q.edit');
        Route::post('/questionnaires/{q}/sections', [SectionController::class, 'store'])->name('s.store');
        Route::put('/sections/{section}', [SectionController::class, 'update'])->name('s.update');
        Route::delete('/sections/{section}', [SectionController::class, 'destroy'])->name('s.destroy');
        Route::post('/questionnaires/{q}/sections/reorder', [SectionController::class, 'reorder'])->name('s.reorder');
        Route::post('/sections/{section}/questions', [QuestionController::class, 'store'])->name('qs.store');
        Route::put('/questions/{question}', [QuestionController::class, 'update'])->name('qs.update');
        Route::delete('/questions/{question}', [QuestionController::class, 'destroy'])->name('qs.destroy');
        Route::post('/sections/{section}/questions/reorder', [QuestionController::class, 'reorder'])->name('qs.reorder');
        Route::post('/questions/{question}/options', [OptionController::class, 'store'])->name('opt.store');
        Route::put('/options/{option}', [OptionController::class, 'update'])->name('opt.update');
        Route::delete('/options/{option}', [OptionController::class, 'destroy'])->name('opt.destroy');
        Route::post('/questions/{question}/options/reorder', [OptionController::class, 'reorder'])->name('opt.reorder');
        Route::get('/questionnaires/{q}/preview', [Preview::class, 'adminPreview'])->name('q.preview');
        Route::post('/questionnaires/{q}/publish', [QuestionnaireController::class, 'publish'])->name('q.publish');
        Route::post('/questionnaires/{q}/unpublish', [QuestionnaireController::class, 'unpublish'])->name('q.unpublish');

        // Clients (usa el ClientController normal)
        Route::get('/clients/create',   [ClientController::class, 'create'])->name('clients.create');
        Route::post('/clients',         [ClientController::class, 'store'])->name('clients.store');
        Route::get('/clients',          [ClientController::class, 'index'])->name('clients.index');
        Route::put('/clients/{client}', [ClientController::class, 'update'])->name('clients.update');

        // (Opcional) acciones MFA sobre clientes
        // Route::put('/clients/{client}/mfa-toggle', [ClientController::class, 'toggleMfa'])->name('clients.mfa.toggle');
        // Route::put('/clients/{client}/mfa-reset',  [ClientController::class, 'resetMfa'])->name('clients.mfa.reset');
        
        // Resultados
        Route::get('/results', [ResultsController::class, 'index'])->name('results.index');

        // las dejaremos declaradas para los botones; las implementamos en la siguiente parte
        Route::post('/results/{qr}/analyze', [AnalysisController::class,'analyze'])->name('results.analyze');
        Route::get('/results/{qr}/analysis/status', [AnalysisController::class,'status'])->name('results.analysis.status');
        Route::get('/results/{qr}/analysis', [AnalysisController::class,'show'])->name('results.analysis.show');

        Route::get('reports', [ReportController::class, 'index'])->name('reports.index');
        Route::get('reports/{client}/pdf', [ReportController::class, 'pdf'])->name('reports.pdf'); 
        Route::post('/reports/{clientId}/email', [ReportController::class, 'sendEmail'])->name('reports.email'); 
        Route::get('/reports/{client}/preview', [ReportController::class, 'preview'])->name('reports.preview');
       
        Route::get('/reports/{client}/latest', [ReportController::class, 'latest'])->name('reports.latest');

        Route::post('/settings/mfa', [SettingsController::class, 'updateMfa'])->name('admin.settings.mfa');


    });

/* Rutas MFA — SOLO 'auth' (sin verificación) */
Route::middleware('auth')->group(function () {
    Route::get('/mfa/challenge', [MfaController::class, 'showChallenge'])->name('mfa.challenge.show');
    Route::post('/mfa/challenge', [MfaController::class, 'verify'])->name('mfa.challenge.verify');
    Route::get('/mfa/enroll',  [MfaController::class, 'enroll'])->name('mfa.enroll');
    Route::post('/mfa/enable', [MfaController::class, 'enable'])->name('mfa.enable');
    Route::post('/mfa/disable', [MfaController::class, 'disable'])->name('mfa.disable'); // si la usas
});

Route::middleware('auth')->put('/me/password', [\App\Http\Controllers\AuthController::class, 'updatePassword'])->name('me.password.update');