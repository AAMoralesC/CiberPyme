import React from 'react';
import { Head } from '@inertiajs/react';
import { marked } from 'marked';

export default function AnalysisShow({ analysis }: any) {
  return (
    <>
      <Head title="Informe de Análisis IA" />
      <div className="container py-3">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3>Informe de Análisis IA</h3>
          <span className="badge bg-secondary text-uppercase">{analysis.status}</span>
        </div>

        <div className="mb-3">
          <strong>Puntaje:</strong> {analysis.score ?? '--'} / 100 &nbsp;&nbsp;
          <strong>Riesgo:</strong> {analysis.risk_level ?? '--'}
          <div className="text-muted small">Actualizado: {analysis.updated_at}</div>
        </div>

        {analysis.summary && (
          <div className="alert alert-info"><strong>Resumen: </strong>{analysis.summary}</div>
        )}

        <h5 className="mt-4">Recomendaciones</h5>
        <ul>
          {(analysis.recommendations ?? []).map((r:any, i:number) => (
            <li key={i}>
              <strong>{r.title}</strong> — impacto {r.impact}, esfuerzo {r.effort}.
              {r.why && <span> <em>{r.why}</em></span>}
            </li>
          ))}
        </ul>

        <h5 className="mt-4">Pasos siguientes</h5>
        <ol>
          {(analysis.next_steps ?? []).map((s:any, i:number) => (
            <li key={i}>{s.step} <small className="text-muted">({s.owner}, {s.eta_days} días)</small></li>
          ))}
        </ol>

        <hr className="my-4" />

        <h5>Informe completo</h5>
        <div
          className="markdown-body"
          dangerouslySetInnerHTML={{ __html: marked.parse(analysis.report_markdown || '') }}
        />
      </div>
    </>
  );
}

