import { Head, Link } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import AnalyzeButton from '@/Components/AnalyzeButton';
import { useMemo, useState } from 'react';

type Row = {
  response_id: number;
  responsable: string;
  empresa: string;
  updated_at: string | null;
  status: 'completed' | 'in_progress' | string | null;
  ai_status?: 'queued' | 'running' | 'succeeded' | 'failed' | string | null;
};

type Props = {
  rows: {
    data: Row[];
    links: { url: string | null; label: string; active: boolean }[];
  };
};

const StatusBadge = ({ s }: { s: Row['status'] }) => {
  if (s === 'completed') return <span className="badge bg-success">Completado</span>;
  if (s === 'in_progress') return <span className="badge bg-warning text-dark">En progreso</span>;
  return <span className="badge bg-secondary">Pendiente</span>;
};

export default function ResultsIndex({ rows }: Props) {
  // Estado local de IA por fila (para reaccionar cuando termine el análisis sin recargar)
  const initialMap = useMemo(() => {
    const map: Record<number, Row['ai_status']> = {};
    rows.data.forEach(r => { map[r.response_id] = r.ai_status ?? null; });
    return map;
  }, [rows.data]);

  const [aiMap, setAiMap] = useState<Record<number, Row['ai_status']>>(initialMap);

  const onAiStatusChange = (id: number, s: any) => {
    setAiMap(prev => ({ ...prev, [id]: s }));
  };

  const showUrl = (qrId: number) => {
    try { // @ts-ignore (Ziggy)
      return route('results.analysis.show', qrId);
    } catch {
      return `/admin/results/${qrId}/analysis`;
    }
  };

  return (
    <>
      <Head title="Resultados" />
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="mb-0">Resultados</h3>
        <Link href="/dashboard" className="btn btn-outline-secondary btn-sm">Volver</Link>
      </div>

      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0 align-middle">
              <thead className="table-light">
                <tr>
                  <th style={{ minWidth: 220 }}>Responsable</th>
                  <th style={{ minWidth: 180 }}>Empresa</th>
                  <th className="text-nowrap">Última modificación</th>
                  <th className="text-center">Estado</th>
                  <th className="text-start" style={{ width: 380 }}>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {rows.data.length === 0 && (
                  <tr><td colSpan={5} className="text-center py-4">Sin resultados aún</td></tr>
                )}

                {rows.data.map(r => {
                  const isCompleted  = r.status === 'completed';
                  const aiStatus     = aiMap[r.response_id] ?? r.ai_status ?? null;
                  const aiSucceeded  = aiStatus === 'succeeded';
                  const aiBusy       = aiStatus === 'queued' || aiStatus === 'running';

                  return (
                    <tr key={r.response_id}>
                      <td className="text-truncate" style={{ maxWidth: 260 }} title={r.responsable}>
                        {r.responsable || '—'}
                      </td>

                      <td className="text-truncate" style={{ maxWidth: 220 }} title={r.empresa}>
                        {r.empresa || '—'}
                      </td>

                      <td className="text-nowrap">
                        {r.updated_at ?? '—'}
                      </td>

                      <td className="text-center">
                        <StatusBadge s={r.status} />
                      </td>

                      <td className="text-start">
                        {/* Desktop: botones en línea | Mobile: apilados */}
                        <div className="d-flex flex-wrap gap-2">
                          {/* Analizar IA:
                              - Se habilita solo si cuestionario está completado
                              - Deshabilitado si cuestionario está en queued/running
                              - Oculto si succeeded (ya hay informe)
                          */}
                          {isCompleted && !aiSucceeded ? (
                            <div className="flex-grow-1 flex-md-grow-0">
                              <AnalyzeButton
                                qrId={r.response_id}
                                initialStatus={(aiStatus as any) ?? 'idle'}
                                onStatusChange={(s) => onAiStatusChange(r.response_id, s)}
                              />
                            </div>
                          ) : (
                            <button
                              className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                              style={{ minWidth: 160, opacity: aiSucceeded ? 0.4 : 0.65 }}
                              disabled
                              title={aiSucceeded ? 'Análisis ya disponible' : isCompleted ? (aiBusy ? 'Analizando…' : 'Completa el cuestionario') : 'Completa el cuestionario'}
                            >
                              <i className="bi bi-play-circle me-2" />
                              Analizar IA
                            </button>
                          )}

                          {/* Ver Resultados:
                              - Habilitado solo cuando ai_status === 'succeeded'
                          */}
                          {aiSucceeded ? (
                            <Link
                              href={showUrl(r.response_id)}
                              className="btn btn-outline-secondary btn-sm rounded-pill d-inline-flex align-items-center justify-content-center px-3"
                              style={{ minWidth: 160 }}
                            >
                              <i className="bi bi-eye me-2" />
                              Ver Resultados
                            </Link>
                          ) : (
                            <button
                              className="btn btn-outline-secondary btn-sm rounded-pill px-3"
                              style={{ minWidth: 160 }}
                              disabled
                              title={isCompleted ? (aiBusy ? 'Esperando a que termine el análisis' : 'Ejecuta “Analizar IA” para habilitar') : 'Completa primero el cuestionario'}
                            >
                              <i className="bi bi-eye me-2" />
                              Ver Resultados
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* paginación */}
          <div className="card-footer d-flex gap-2 flex-wrap">
            {rows.links.map((l, i) => (
              <Link
                key={i}
                href={l.url ?? '#'}
                className={`btn btn-sm ${l.active ? 'btn-primary' : 'btn-outline-secondary'}`}
                dangerouslySetInnerHTML={{ __html: l.label }}
              />
            ))}
          </div>
        </div>
      </div>
    </>
  );
}

ResultsIndex.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>;
