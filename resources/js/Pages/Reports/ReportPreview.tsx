// resources/js/Pages/Reports/ReportPreview.tsx
import React, { forwardRef, useMemo } from 'react';
import { marked } from 'marked';

/* ===== tipos ===== */
type Recommendation = { title?: string; why?: string; impact?: string; effort?: string };
type NextStep       = { step?: string; action?: string; owner?: string; eta_days?: number };

export type Analysis = {
  id: number;
  status: string;
  score?: number | null;
  risk_level?: string | null;
  summary?: string | null;
  recommendations?: Recommendation[];
  next_steps?: NextStep[];
  report_markdown?: string | null;
  updated_at?: string | null;
};

export type Company = {
  name: string;
  rut?: string;
  address?: string;
  phone?: string;
  manager?: string;
  email?: string;
  logo_url?: string;
};

type Props = {
  analysis: Analysis;
  company?: Company;
  site?: { logo_url?: string };
  /** Si lo envías, se muestra un botón “Cerrar” arriba-derecha dentro del contenido */
  onClose?: () => void;
};

/* ===== helpers / UI ===== */
function riskColor(level: string | null | undefined) {
  const l = (level ?? '').toLowerCase();
  if (l === 'alto')  return '#dc3545';
  if (l === 'medio') return '#fd7e14';
  if (l === 'bajo')  return '#198754';
  return '#6c757d';
}

function riskBadge(level?: string | null) {
  if (!level) return <span className="badge bg-secondary">—</span>;
  const l = level.toLowerCase();
  const v = l === 'alto' ? 'danger' : l === 'medio' ? 'warning' : 'success';
  return <span className={`badge bg-${v}`}>{level}</span>;
}

/** Aguja en semicírculo basada en RIESGO (no en score). */
function RiskGauge({ score, level }: { score?: number | null; level?: string | null }) {
  let risk: number;
  if (level) {
    const l = level.toLowerCase();
    risk = l === 'alto' ? 85 : l === 'medio' ? 50 : 15;
  } else {
    const s = Math.max(0, Math.min(100, Number(score ?? 0)));
    risk = 100 - s;
  }
  risk = Math.max(0, Math.min(100, risk));
  const angle = -90 + (180 * risk) / 100;
  const color = riskColor(level ?? (risk >= 67 ? 'Alto' : risk >= 34 ? 'Medio' : 'Bajo'));

  return (
    <div className="risk-gauge text-center">
      <svg viewBox="-110 -110 220 140" width="100%" height="160" aria-label="Indicador de riesgo">
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="3.5" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <path d="M -100 0 A 100 100 0 0 1 100 0" fill="none" stroke="#e9ecef" strokeWidth="16" />
        <path d="M -100 0 A 100 100 0 0 1 -33.3 -94.3" fill="none" stroke="#198754" strokeWidth="16" />
        <path d="M -33.3 -94.3 A 100 100 0 0 1 33.3 -94.3" fill="none" stroke="#fd7e14" strokeWidth="16" />
        <path d="M 33.3 -94.3 A 100 100 0 0 1 100 0" fill="none" stroke="#dc3545" strokeWidth="16" />
        <g transform={`rotate(${angle})`}>
          <polygon points="0,-78 6,-64 -6,-64" fill={color} filter="url(#glow)" />
          <line x1="0" y1="-64" x2="0" y2="-10" stroke={color} strokeWidth="4" filter="url(#glow)" />
          <circle cx="0" cy="0" r="8" fill={color} />
        </g>
      </svg>
      <div className="fw-bold fs-3 mt-2">{isNaN(Number(score)) ? '—' : score}</div>
      <div className="text-muted small">Puntaje / 100</div>
      {riskBadge(level)}
    </div>
  );
}

/** Conclusión desde markdown (si existe). */
function extractConclusion(md?: string | null): string | null {
  if (!md) return null;
  const text = md.replace(/\r\n/g, '\n');
  const m = text.match(/(?:^|\n)#{1,6}\s*conclusión[^\n]*\n([\s\S]*?)(?:\n#{1,6}\s|\s*$)/i);
  if (m && m[1]) return m[1].trim();
  const parts = text.split(/\n{2,}/).map(s => s.trim()).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : null;
}

function formatGeneratedAt(raw?: string | null): string {
  if (!raw) return '—';

  let s = String(raw).trim().replace(/\//g, '-');
  const m = s.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?$/);
  let d: Date | null = null;

  if (m) {
    const [, ymd, hh, mm, ss] = m;
    d = new Date(`${ymd}T${hh}:${mm}:${ss ?? '00'}`); // ISO-like
  } else {
    const tryNative = new Date(s);
    d = isNaN(tryNative.getTime()) ? null : tryNative;
  }

  if (!d) return raw;

  try {
    return d.toLocaleString('es-CL', { dateStyle: 'medium', timeStyle: 'short', hour12: false });
  } catch {
    const pad = (n: number) => String(n).padStart(2, '0');
    const yyyy = d.getFullYear();
    const mm   = pad(d.getMonth() + 1);
    const dd   = pad(d.getDate());
    const hh   = pad(d.getHours());
    const mi   = pad(d.getMinutes());
    return `${dd}-${mm}-${yyyy} ${hh}:${mi}`;
  }
}


/* ===== componente ===== */
const ReportPreview = forwardRef<HTMLDivElement, Props>(({ analysis, company, site, onClose }, ref) => {
  const { score, risk_level, summary, recommendations, next_steps, report_markdown, updated_at } = analysis;

  const logoSitio    = site?.logo_url || '/images/logo.png';
  const logoEmpresa  = company?.logo_url || '/images/company-placeholder.svg';
  const conclusion   = extractConclusion(report_markdown);

  const generatedAt = React.useMemo(
  () => formatGeneratedAt(analysis.updated_at ?? new Date().toISOString()),
  [analysis.updated_at]
);

  return (
    <div ref={ref} className="report-scope position-relative">


      <div className="container py-3">
        {/* encabezado */}
        <div
          className="rounded-3 p-3 mb-4 text-white"
          style={{ background: 'linear-gradient(90deg,#0d6efd 0%,#0aa2c0 100%)', position: 'relative' }}
        >
          <div className="d-flex align-items-center gap-3">
            <img src={logoSitio} alt="Logo sitio" className="site-logo" style={{ height: 40 }} />
            <h4 className="mb-0 fw-bold">Informe de Evaluación de Seguridad</h4>
          </div>
        <div className="rounded-2  p-3 mb-2 text-white" style={{ background: 'linear-gradient(90deg,#0d6efd 0%,#0aa2c0 100%)', position: 'relative' }}>
          <div className="position-absolute top-50  translate-middle-y me-3 small fw-semibold">
            Informe generado: {generatedAt}
          </div>
        </div>


        </div>
        {/* empresa */}
        <div className="card shadow-sm mb-4">
          <div className="card-body d-flex flex-wrap justify-content-between align-items-center">
            <div className="d-flex align-items-center gap-3">
              <img src={logoEmpresa} alt="Logo empresa" className="company-logo rounded border bg-white p-2"
                   style={{ width: 96, height: 96, objectFit: 'contain' }} />
              <div>
                <h5 className="mb-1">Nombre empresa: {company?.name ?? 'Empresa'}</h5>
                {company?.address && <div className="text-muted small">Dirección: {company.address}</div>}
                {company?.phone &&   <div className="text-muted small">Teléfono: {company.phone}</div>}
                {company?.manager && <div className="text-muted small">Encargado/a: {company.manager}</div>}
                {company?.email &&   <div className="text-muted small">Email: {company.email}</div>}
              </div>
            </div>
          </div>
        </div>

        {/* riesgo */}
        <div className="card shadow-sm mb-3">
          <div className="card-header fw-semibold">Indicador de Riesgo</div>
          <div className="card-body risk-wide">
            <RiskGauge score={score} level={risk_level} />
          </div>
        </div>

        {/* resumen */}
        <div className="card shadow-sm mb-4">
          <div className="card-header fw-semibold">Resumen del Análisis</div>
          <div className="card-body">
            {summary ? <p className="mb-0">{summary}</p> : <p className="text-muted mb-0">Sin resumen.</p>}
          </div>
        </div>

        {/* recomendaciones */}
        {Array.isArray(recommendations) && recommendations.length > 0 && (
          <div className="card shadow-sm mb-4">
            <div className="card-header fw-semibold">Recomendaciones Prioritarias</div>
            <div className="card-body">
              <div className="row g-3">
                {recommendations.map((r, i) => (
                  <div className="col-12 col-md-6" key={i}>
                    <div className="recommend-card p-3 h-100 rounded shadow-sm">
                      <h6 className="fw-semibold text-primary mb-1">{r.title || 'Sin título'}</h6>
                      {r.why && <p className="mb-2 small text-muted">{r.why}</p>}
                      <div className="small text-muted">
                        <strong>Impacto:</strong> {r.impact || '—'} · <strong>Esfuerzo:</strong> {r.effort || '—'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* pasos */}
        {Array.isArray(next_steps) && next_steps.length > 0 && (
          <div className="card shadow-sm mb-4">
            <div className="card-header fw-semibold">Pasos a Seguir</div>
            <div className="card-body">
              <ol className="list-unstyled mt-3">
                {next_steps.map((s, i) => (
                  <li key={i} className="step-item shadow-sm">
                    <strong>{i + 1}.</strong> {s.step || s.action || 'Sin descripción'}{' '}
                    <small>({s.owner || '—'}, {s.eta_days ? `${s.eta_days} días` : '—'})</small>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}

        {/* conclusión */}
        {conclusion && (
          <div className="card shadow-sm mb-2">
            <div className="card-header fw-semibold">Conclusión</div>
            <div className="card-body">
              <div className="conclusion-box" dangerouslySetInnerHTML={{ __html: marked.parse(conclusion) }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
});

export default ReportPreview;
