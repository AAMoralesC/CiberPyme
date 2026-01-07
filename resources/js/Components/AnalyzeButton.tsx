// resources/js/Components/AnalyzeButton.tsx
import { useState, useEffect } from 'react';
import axios from '@/http';

type Status = 'idle'|'queued'|'running'|'succeeded'|'failed';

type Props = {
  qrId: number;
  apiBase?: string;
  initialStatus?: Status | null | string;           // <-- NUEVO
  onStatusChange?: (s: Status) => void;             // <-- NUEVO
};

export default function AnalyzeButton({
  qrId,
  apiBase = '/admin/results',
  initialStatus = 'idle',
  onStatusChange,
}: Props) {
  const [status, setStatus] = useState<Status>(
    (['queued','running','succeeded','failed'].includes(String(initialStatus)) ? initialStatus : 'idle') as Status
  );
  const [loading, setLoading] = useState(false);

  const csrf = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content;

  const setAndNotify = (s: Status) => {
    setStatus(s);
    onStatusChange?.(s);
  };

  const check = async () => {
    const { data } = await axios.get(`${apiBase}/${qrId}/analysis/status`);
    if (data.exists && data.status) setAndNotify(data.status);
    return data.status as Status;
  };

  useEffect(() => { check(); /* al montar */ }, []);
  useEffect(() => {
    if (status === 'queued' || status === 'running') {
      const t = setInterval(check, 2500);
      return () => clearInterval(t);
    }
  }, [status]);

  const start = async () => {
    setLoading(true);
    try {
      const { data } = await axios.post(
        `${apiBase}/${qrId}/analyze`,
        {},
        { headers: { 'X-CSRF-TOKEN': csrf ?? '' } }
      );
      setAndNotify(data.status);
    } catch {
      setAndNotify('failed');
    } finally {
      setLoading(false);
    }
  };

  const disabled = loading || status === 'queued' || status === 'running' || status === 'succeeded';

  return (
    <button
      onClick={start}
      className="btn btn-outline-secondary btn-sm rounded-pill d-inline-flex align-items-center justify-content-center px-3"
      disabled={disabled}
      style={{ minWidth: 160 }}
      title={
        status === 'succeeded'
          ? 'Análisis ya disponible'
          : (loading || status==='queued' || status==='running')
            ? 'Analizando…'
            : 'Ejecutar análisis IA'
      }
    >
      {(loading || status==='queued' || status==='running') ? (
        <>
          <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true" />
          <span>Analizando…</span>
        </>
      ) : (
        <>
          <i className="bi bi-play-circle me-2" />
          <span>Analizar IA</span>
        </>
      )}
    </button>
  );
}
