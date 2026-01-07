import React, { useState } from 'react';
import { Head, usePage, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import Swal from "sweetalert2";
import axios from 'axios';


type PageProps = {
  auth: { user: { role: string; id: number } };
  flash?: { success?: string };
  totalClientes?: number;
  completados?: number;
  pendientes?: number;
  sectionTitles: string[];
};

type Stats = {
  status: string | null;
  status_label: string | null;
  total_questions: number;
  answered_count: number;
  progress: number; // 0..100
};

type QuizInfo = {
  response_id: number;
  status: 'in_progress' | 'completed';
  current_idx: number;
  title?: string;
  run_url: string;
  results_url: string;
};

type Props = {
  quiz?: QuizInfo | null;
  stats: Stats;
  sectionTitles: string[];
  recentActivity: ActivityItem[];
  settings: { require_mfa: boolean };

};

type ActivityItem = {
  id: string;
  name: string;
  type: 'response' | 'client';
  status: 'completed' | 'in_progress' | 'registered' | string;
  subtitle: string;
  date_iso: string;
  date_str: string;
};

export default function Dashboard({ quiz, sectionTitles, settings }: Props) {
  const { auth, flash , totalClientes = 0, completados = 0, pendientes = 0 }: any = usePage().props;
  const { props} = usePage<PageProps>();
  const role = auth?.user?.role ?? '';
  const isAdmin = role === 'administrador';
  const isClient = role === 'cliente';
  const requireMfa = settings?.require_mfa ?? false;
  const [mfaEnabled, setMfaEnabled] = useState(requireMfa);

  console.log('MFA initial:', requireMfa);
  const toggleMfa = async () => {
    const newValue = !mfaEnabled;

    try {
        await axios.post("/admin/settings/mfa", {
            require_mfa: newValue,
        });

        setMfaEnabled(newValue);

    } catch (error) {
        console.error(error);
        alert("Error al guardar configuración");
    }
};
  // arriba del return
  const hoy = new Date();
  const fechaES = new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(hoy);
  // si quieres forzar todo en minúsculas como en tu captura:
  const fechaESmin = fechaES.toLocaleLowerCase('es-ES');

  const { url } = usePage(); // url actual para marcar activo

  const isActive = (path: string) => url.startsWith(path);

   const hasQuiz = Boolean(quiz && quiz.response_id);
   const stats: Stats = props.stats as Stats;
    // Determinar label y destino
    let ctaLabel = 'Comenzar Cuestionario';
    let ctaHref  = quiz?.run_url ?? '#';
    let stateBadge: React.ReactNode | null = null;
    
     console.log('Quiz info:', quiz);
    if (hasQuiz && quiz) {
      if (quiz.status === 'completed') {
        ctaLabel = 'Ver respuestas enviadas';
        ctaHref  = quiz.results_url;
        stateBadge = <span className="badge text-bg-success">Completado</span>;
      } else if (quiz.current_idx > 0) {
        ctaLabel = 'Continuar cuestionario';
        ctaHref  = quiz.run_url;
        stateBadge = <span className="badge text-bg-warning">En progreso</span>;
      } else {
        ctaLabel = 'Comenzar Cuestionario';
        ctaHref  = quiz.run_url;
        stateBadge = <span className="badge text-bg-secondary">Pendiente</span>;
      }
    }


  return (
    <>
      <Head title="Dashboard" />

      {flash?.success && (
        <div className="alert alert-success">{flash.success}</div>
      )}

      
      <div className='text-right mb-3'>
        <div className="text-right d-flex align-items-center gap-2 justify-content-end">
          <i className="bi bi-calendar3"></i>
          <span className="text-right">{fechaESmin}</span>
        </div>

          {isAdmin && (
          <div className="form-check form-switch d-flex align-items-center">
            <input
                className="form-check-input"
                type="checkbox"
                id="mfaSwitch"
                checked={mfaEnabled}
                onChange={toggleMfa}
                style={{ cursor: "pointer" }}
            />

            <label className="ms-2 me-3" htmlFor="mfaSwitch">
                <span className={`badge ${mfaEnabled ? "bg-success" : "bg-secondary"}`}>
                    {mfaEnabled ? "ON" : "OFF"}
                </span>
            </label>

            <span>Requerir doble factor de autenticación (MFA)</span>
        </div>
        )}
      </div>
      {/* Tarjetas para cliente */}
      {isClient && (
         <div className="container py-4">
        {/* Encabezado */}
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h2 className="fw-bold">Bienvenido, {auth?.user?.name}</h2>
            <p className="text-muted">
              Completa tu cuestionario de seguridad.
            </p>
          </div>
        </div>

        {/* Tarjetas resumen */}
        <div className="row g-3 mb-4">
          <div className="col-md-4">
            <div className="card h-100 border-0 shadow-sm bg-warning-subtle">
              <div className="card-body text-center">
                <div className="display-6 text-warning mb-2">
                  <i className="bi bi-clock-history"></i>
                </div>
                <h6 className="fw-semibold">Estado del Cuestionario</h6>
               <div>
                    <div className="fs-5 fw-semibold">
                      
                    </div>
                    {hasQuiz && (
                      <div className="small text-muted">
                        Progreso: {stats.answered_count}/{stats.total_questions} ({stats.progress}%)
                      </div>
                    )}
                  </div>
                  {/* Badge visual */}
                  <div>
                    {stateBadge}
                  </div>
               
                {hasQuiz && (
                    <div className="progress mt-3" style={{ height: 6 }}>
                      <div className="progress-bar" style={{ width: `${stats.progress}%` }} />
                    </div>
                  )}
                
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 border-0 shadow-sm bg-primary-subtle">
              <div className="card-body text-center">
                <div className="display-6 text-primary mb-2">
                  <i className="bi bi-question-circle"></i>
                </div>
                <h6 className="fw-semibold">Preguntas Totales</h6>
                <div className="text-secondary"> {stats.total_questions} {stats.total_questions === 1 ? 'pregunta' : 'preguntas'}</div>
              {hasQuiz && (
                  <div className="small text-muted mt-1">
                    Respondidas: {stats.answered_count}
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card h-100 border-0 shadow-sm bg-info-subtle">
              <div className="card-body text-center">
                <div className="display-6 text-purple mb-2">
                  <i className="bi bi-stopwatch"></i>
                </div>
                <h6 className="fw-semibold">Tiempo Estimado</h6>
                <div className="text-secondary">3–5 minutos</div>
              </div>
            </div>
          </div>
        </div>

        {/* Sección principal */}
        <div className="row g-3">
          <div className="col-md-8">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body">
                <h6 className="fw-semibold mb-3">
                  <i className="bi bi-clipboard-check me-2"></i>
                  Cuestionario de Evaluación
                </h6>
                <h5 className="fw-bold">Evaluación de Seguridad</h5>
                <p className="text-muted">
                  Este cuestionario está diseñado para evaluar su empresa en ambitos de ciberseguridad.
                  Responde con honestidad
                  para obtener resultados precisos.
                </p>
               {/* 🔽 Lista dinámica de secciones */}
              {sectionTitles?.length > 0 ? (
              <>
                <div className="mb-2">El cuestionario incluye:</div>
                <ul className="list-unstyled mb-4">
                  {sectionTitles.map((t, i) => (
                    <li key={i} className="d-flex align-items-center mb-1">
                      <span
                        className="me-2 d-inline-block text-success"
                        style={{ fontSize: 18, lineHeight: 1 }}
                      >
                        ✓
                      </span>
                      <span>{t}</span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <div className="text-muted mb-4">Aún no hay secciones definidas.</div>
            )}

            {/* CTA */}
                
                <div className="card-body">
                  <h5 className="mb-2">{quiz?.title ?? 'Cuestionario asignado'}</h5>
                  <p className="text-muted mb-4">
                    Completa tu cuestionario de seguridad. Puedes retomarlo cuando quieras.
                  </p>

                  <Link
                    href={ctaHref}
                    className="btn btn-dark btn-lg w-100"
                    aria-disabled={!hasQuiz}
                  >
                    {ctaLabel}
                  </Link>

                  {!hasQuiz && (
                    <div className="text-muted small mt-2">
                      Aún no tienes un cuestionario asignado.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="col-md-4">
            <div className="card border-0 shadow-sm mb-3">
              <div className="card-body">
                <h6 className="fw-semibold">
                  <i className="bi bi-info-circle me-2 text-primary"></i>
                  Información Importante
                </h6>
                <p className="fw-bold mb-1">Consejos</p>
                <ul>
                  <li>Responde con honestidad</li>
                  <li>No hay respuestas correctas o incorrectas</li>
                  <li>Tus resultados son confidenciales</li>
                </ul>
              </div>
            </div>

            <div className="card border-0 shadow-sm mb-3 bg-warning-subtle">
              <div className="card-body">
                <h6 className="fw-semibold">
                  <i className="bi bi-clock me-2"></i>
                  Tiempo
                </h6>
                <p className="text-muted mb-0">
                  El cuestionario no tiene límite de tiempo. Tómate el tiempo
                  que necesites para reflexionar sobre cada pregunta.
                </p>
              </div>
            </div>

            <div className="card border-0 shadow-sm bg-success-subtle">
              <div className="card-body">
                <h6 className="fw-semibold">
                  <i className="bi bi-download me-2"></i>
                  Resultados
                </h6>
                <p className="text-muted mb-0">
                  Al finalizar podrás descargar un reporte en PDF con tus
                  resultados.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    
      )}

      {/* Métricas para admin */}
      {isAdmin && (() => {
        // Get recentActivity from props or fallback to empty array
        const recentActivity: ActivityItem[] = (usePage().props.recentActivity as ActivityItem[] | undefined) ?? [];
        return (
          <>
            <div className="row g-3">
              <div className="col-md-4">
                <div className="card border-0 shadow-sm text-white" style={{ background: '#2F80FF' }}>
                  <div className="card-body d-flex justify-content-between align-items-center">
                    <div>
                      <div className="opacity-75">Total Clientes</div>
                      <div className="h2 fw-bold mb-0 mt-2">{totalClientes}</div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="opacity-75"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                      <circle cx="12" cy="7" r="4" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="col-md-4">
                <div className="card border-0 shadow-sm text-white" style={{ background: '#08C058' }}>
                  <div className="card-body d-flex justify-content-between align-items-center">
                    <div>
                      <div className="opacity-75">Completados</div>
                      <div className="h2 fw-bold mb-0 mt-2">{completados}</div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="opacity-75"
                    >
                      <path d="M20 6L9 17l-5-5" />
                    </svg>
                  </div>
                </div>
              </div>

              <div className="col-md-4">
                <div className="card border-0 shadow-sm text-white" style={{ background: '#FF6A00' }}>
                  <div className="card-body d-flex justify-content-between align-items-center">
                    <div>
                      <div className="opacity-75">Pendientes</div>
                      <div className="h2 fw-bold mb-0 mt-2">{pendientes}</div>
                    </div>
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="48"
                      height="48"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="opacity-75"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M12 6v6l4 2" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="card mt-4">
              <div className="card-body">
                <h5 className="mb-3">Actividad Reciente</h5>

                {recentActivity.length === 0 ? (
                  <div className="text-muted">Sin actividad aún</div>
                ) : (
                  <div className="list-group list-group-flush">
                    {recentActivity.map((item: ActivityItem) => (
                      <div key={item.id} className="list-group-item px-0">
                        <div className="d-flex align-items-center justify-content-between">
                          <div className="d-flex align-items-center gap-3">
                            <div className="rounded-circle bg-light d-flex align-items-center justify-content-center" style={{width: 42, height: 42}}>
                              {item.type === 'client'
                                ? <i className="bi bi-person fs-5 text-secondary" />
                                : <i className="bi bi-clipboard-check fs-5 text-secondary" />}
                            </div>
                            <div>
                              <div className="fw-semibold">{item.name}</div>
                              <div className="text-muted small">
                                {item.subtitle} el <span className="fw-semibold">{item.date_str}</span>
                              </div>
                            </div>
                          </div>

                          <div>
                            {item.status === 'completed'   && <span className="badge rounded-pill bg-dark">Completado</span>}
                            {item.status === 'in_progress'  && <span className="badge rounded-pill bg-secondary">Pendiente</span>}
                            {item.status === 'registered'   && <span className="badge rounded-pill bg-light text-dark border">Registrado</span>}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        );
      })()}
    </>
  );
}

// layout persistente
Dashboard.layout = (page: React.ReactNode) => (
  <DashboardLayout>{page}</DashboardLayout>
);
