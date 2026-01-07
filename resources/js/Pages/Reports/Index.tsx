// resources/js/Pages/Reports/Index.tsx
import { Head, Link, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import ReportPreview, { Analysis, Company } from './ReportPreview';
import html2pdf from 'html2pdf.js';
import React, { useRef, useState } from 'react';
import Swal from 'sweetalert2';

type Row = {
  id: number;
  name: string;
  manager?: string | null;
  email?: string | null;
  phone?: string | null;
  logo_url?: string | null;
  score?: number | null;
  risk_level?: string | null;
  updated_at?: string | null;
};

type Props = {
  rows: {
    data: Row[];
    links: { url: string | null; label: string; active: boolean }[];
  };
};

export default function ReportsIndex({ rows }: Props) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [company, setCompany]   = useState<Company | null>(null);
  const [sending, setSending] = useState<number | null>(null);

  const sendEmail = async (id: number) => {
    setSending(id);
    try {
      await router.post(`/admin/reports/${id}/email`, {}, {
        onSuccess: () => Swal.fire('Enviado', 'Informe enviado al correo del cliente', 'success'),
        onError: () => Swal.fire('Error', 'No se pudo enviar el correo', 'error'),
        onFinish: () => setSending(null),
      });
    } catch {
      Swal.fire('Error', 'Error inesperado al enviar el correo', 'error');
      setSending(null);
    }
  };

  const previewRef = useRef<HTMLDivElement>(null);

  const fetchLatestAnalysis = async (clientId: number) => {
    setLoading(true);
    try {
      const res = await fetch(`/admin/reports/${clientId}/latest`);
      if (!res.ok) throw new Error('No se pudo obtener el análisis');
      const json = await res.json(); // { analysis, company }
      setAnalysis(json.analysis);
      setCompany(json.company);
      setOpen(true);
    } catch (e) {
      console.error(e);
      alert('No se pudo cargar el análisis.');
    } finally {
      setLoading(false);
    }
  };

  const handlePdf = async () => {
    if (!previewRef.current || !company) return;
    const opt = {
      margin: [8, 8],
      filename: `Informe-${company.name}.pdf`,
      image: { type: 'jpeg', quality: 0.98 },
      html2canvas: { scale: 2, useCORS: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' },
      pagebreak: { mode: ['avoid-all', 'css', 'legacy'] },
    } as any;

    await html2pdf().set(opt).from(previewRef.current).save();
  };

  const pdfUrl = (id: number) => `/admin/reports/${id}/pdf`;     // si quieres dejar el backend también
  const emailUrl = (id: number) => `/admin/reports/${id}/email`; // deja tu POST existente

  return (
    <>
      <Head title="Reportes" />

      {/* barra superior como Resultados */}
      <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
        <h3 className="mb-0">Reportes</h3>
        <Link href="/dashboard" className="btn btn-outline-secondary btn-sm">Volver</Link>
      </div>

      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0 align-middle">
              <thead className="table-light">
                <tr>
                  <th style={{ width: 56 }}></th>
                  <th>Cliente</th>
                  <th>Encargado</th>
                  <th>Contacto</th>
                  <th className="text-center">Puntaje</th>
                  <th className="text-center">Riesgo</th>
                  <th className="text-nowrap">Último análisis</th>
                  <th className="text-start" style={{ width: 380 }}>Acciones</th>
                </tr>
              </thead>

              <tbody>
                {rows.data.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-4">No hay clientes listos para reportes</td></tr>
                )}

                {rows.data.map(c => (
                  <tr key={c.id}>
                    <td>
                      {c.logo_url
                        ? <img src={c.logo_url} alt="" style={{ width: 40, height: 40, objectFit: 'contain' }} className="rounded border" />
                        : <div style={{ width: 40, height: 40 }} className="rounded border bg-light" />
                      }
                    </td>

                    <td>
                      <div className="fw-semibold">{c.name}</div>
                      <div className="text-muted small">ID: {c.id}</div>
                    </td>

                    <td className="text-nowrap">{c.manager || '—'}</td>

                    <td className="small">
                      {c.email || '—'}
                      
                    </td>

                    <td className="text-center fw-semibold">{c.score ?? '—'}</td>

                    <td className="text-center">
                      {c.risk_level ? (
                        <span className={`badge rounded-pill ${
                          c.risk_level.toLowerCase()==='alto' ? 'bg-danger'
                          : c.risk_level.toLowerCase()==='medio' ? 'bg-warning text-dark'
                          : 'bg-success'}`}>{c.risk_level}</span>
                      ) : <span className="badge bg-secondary rounded-pill">—</span>}
                    </td>

                    <td className="text-nowrap">{c.updated_at || '—'}</td>

                    <td className="text-start">
                      <div className="d-flex flex-wrap gap-2">
                        {/* PDF -> abre modal de previsualización y descarga via html2pdf */}
                        <button
                          type="button"
                          className="btn btn-outline-secondary btn-sm rounded-pill d-inline-flex align-items-center justify-content-center px-3"
                          style={{ minWidth: 140 }}
                          title="Generar o descargar PDF"
                          onClick={() => fetchLatestAnalysis(c.id)}
                          disabled={loading}
                        >
                          <i className="bi bi-file-earmark-pdf me-2" />
                          PDF
                        </button>

                     
                        <button
                        className="btn btn-outline-secondary btn-sm rounded-pill d-inline-flex align-items-center justify-content-center px-3"
                        onClick={() => sendEmail(c.id)}
                        disabled={sending === c.id}
                      >
                        {sending === c.id ? 'Enviando...' : 'Enviar correo'}
                      </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* paginación */}
          <div className="card-footer d-flex gap-2 flex-wrap">
            {rows.links.map((l, i) => (
              <Link key={i}
                href={l.url ?? '#'}
                className={`btn btn-sm ${l.active ? 'btn-primary' : 'btn-outline-secondary'}`}
                dangerouslySetInnerHTML={{ __html: l.label }}
              />
            ))}
          </div>
        </div>
      </div>

      {/* ============ MODAL PREVIEW ============ */}
      {open && (
        <div className="modal fade show d-block" style={{ backgroundColor: 'rgba(0,0,0,.35)' }}>
          <div className="modal-dialog modal-xl modal-dialog-scrollable">
            <div className="modal-content">
              <div className="modal-header">
                <h5 className="modal-title">Previsualización del Informe</h5>
               
              </div>

              <div className="modal-body">
                {loading && <div className="text-center py-5">Cargando…</div>}
                {!loading && analysis && (
                  <ReportPreview
                    ref={previewRef}
                    analysis={analysis}
                    company={company as Company}
                    site={{ logo_url: '/images/logo.png' }}
                  />
                )}
              </div>

              <div className="modal-footer">
                <button className="btn btn-outline-secondary" onClick={() => setOpen(false)}>Cancelar</button>
                <button className="btn btn-primary" onClick={handlePdf} disabled={loading || !analysis}>
                  Descargar PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

// @ts-ignore
ReportsIndex.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>;
