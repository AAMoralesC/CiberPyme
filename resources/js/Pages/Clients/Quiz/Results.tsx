import { Head, Link } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

type Selected = { id?:number; label?:string | null; value?:string | null };
type Q = { id:number; text:string; type:string; selected: Selected | null };
type Section = { id:number; title:string; questions: Q[] };

type Props = {
  response: { id:number; status:string; completed_at?:string | null };
  questionnaire: { id:number; title:string };
  sections: Section[];
};

export default function Results({ response, questionnaire, sections }: Props) {
  const backUrl = '/dashboard';
  const runUrl  = `/cliente/quiz/${response.id}`;

  return (
    <>
      <Head title={`Resultados · ${questionnaire.title}`} />
      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h2 className="mb-0">Resultados: {questionnaire.title}</h2>
          <div className="d-flex gap-2">
            
            <Link href={backUrl} className="btn btn-outline-secondary btn-sm">Volver</Link>
            {/* Si quieres permitir rehacer cuando el admin lo habilite: */}
            {/* <Link href={runUrl} className="btn btn-outline-primary">Revisar</Link> */}
          </div>
        </div>

        <div className="mb-3 text-muted small">
          Estado: <span className={`badge ${response.status === 'completed' ? 'text-bg-success' : 'text-bg-secondary'}`}>
            {response.status === 'completed' ? 'Completado' : 'En progreso'}
          </span>
          {response.completed_at && <> · Completado el {response.completed_at}</>}
        </div>

        {sections.map((s, si) => (
          <div key={s.id} className="card mb-3">
            <div className="card-header bg-body-tertiary">
              <strong>{si + 1}. {s.title}</strong>
            </div>
            <div className="card-body">
              {s.questions.map((q, qi) => (
                <div key={q.id} className="mb-3">
                  <div className="fw-semibold mb-1">{si + 1}.{qi + 1} {q.text}</div>

                  {q.type === 'text' ? (
                    <div className="p-3 border rounded bg-light">
                      {q.selected?.label ? q.selected.label : <span className="text-muted">Sin respuesta</span>}
                    </div>
                  ) : (
                    <div>
                      {q.selected?.label ? (
                        <span className="badge text-bg-primary">{q.selected.label}</span>
                      ) : (
                        <span className="text-muted">Sin respuesta</span>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ))}

        {/* Lugar para un botón de PDF a futuro */}
        {/* <button className="btn btn-outline-secondary">Descargar PDF</button> */}
      </div>
    </>
  );
}

// Mantener layout del cliente
// @ts-ignore
Results.layout = (page:any) => <DashboardLayout>{page}</DashboardLayout>;
