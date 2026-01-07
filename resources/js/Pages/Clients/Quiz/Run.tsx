// resources/js/Pages/Clients/Quiz/Run.tsx
import { Head, useForm, router, Link } from '@inertiajs/react';
import { useEffect, useMemo, useState } from 'react';
import DashboardLayout from '@/Layouts/DashboardLayout';

type Option   = { id:number; label:string; value:string };
type Question = { id:number; text:string; help?:string; type:string; options:Option[] };
type Section  = { id:number; title:string; description?:string; questions:Question[] };

type Props = {
  response: { id:number; status:string; current_index:number };
  questionnaire: { id:number; title:string; sections:Section[] };
  answers: Record<string, { value?:string; option_id?:number; free_text?:string }>;
  preview?: boolean; // ← modo previsualización (admin)
};

export default function Run({ response, questionnaire, answers, preview = false }: Props) {
  const { data, setData, processing } = useForm<{
    current_index: number,
    answers: Record<string, { value?: string, option_id?: number, free_text?: string }>
  }>({
    current_index: response?.current_index ?? 0,
    answers: answers || {}
  });

  // URLs (no se usan en preview)
  const saveUrl   = `/cliente/quiz/${response?.id}/save`;
  const submitUrl = `/cliente/quiz/${response?.id}/submit`;
  const backUrl   = preview ? `/admin/questionnaires` : `/dashboard`;

  // Guard: evita pantalla en blanco si faltan props
  if (!questionnaire?.sections) {
    return (
      <>
        <Head title="Cuestionario" />
        <div className="container py-4">
          <div className="alert alert-info">No hay contenido para mostrar.</div>
          <Link href={backUrl} className="btn btn-secondary">Volver</Link>
        </div>
      </>
    );
  }

  // Aplana preguntas con referencia a su sección
  const flat = useMemo(() => {
    const items: { index:number; sectionTitle:string; question:Question }[] = [];
    (questionnaire.sections || []).forEach((s) => {
      (s.questions || []).forEach((q) => {
        items.push({ index: items.length, sectionTitle: s.title, question: q });
      });
    });
    return items;
  }, [questionnaire]);

  const total = flat.length;
  const [idx, setIdx] = useState<number>(Math.min(data.current_index ?? 0, Math.max(total - 1, 0)));
  const current = flat[idx];
  const q = current?.question;

  // Helpers de respuestas / payload
  const setAnswer = (qId:number, payload:any) => {
    setData('answers', { ...data.answers, [qId]: { ...(data.answers[qId] || {}), ...payload } });
  };

  const buildPayload = () => {
    const answersArray = Object.entries(data.answers).map(([qid, a]: any) => ({
      question_id: Number(qid),
      value: a?.value ?? null,
      option_id: a?.option_id ?? null,
      free_text: a?.free_text ?? null,
    }));
    return { current_index: idx, answers: answersArray };
  };

  // Autosave (solo si NO es preview)
  useEffect(() => {
    if (preview) return;
    const t = setTimeout(() => {
      router.post(saveUrl, buildPayload(), { preserveScroll: true, preserveState: true });
    }, 1200);
    return () => clearTimeout(t);
  }, [data, idx, preview]);

  // Validación
  const isSingle = (t: string) => t === 'single' || t === 'single_choice';
  const isAnswered = (qq: Question) => {
    const a = data.answers[qq.id];
    if (!a) return false;
    if (qq.type === 'text') return Boolean(a.free_text && a.free_text.trim().length > 0);
    if (qq.type === 'bool') return a.value === '1' || a.value === '0';
    if (qq.type === 'likert' || isSingle(qq.type)) return !!a.option_id;
    if (qq.options?.length) return !!a.option_id; // fallback como single
    return Boolean(a.value ?? a.free_text);
  };

  const answered = q ? isAnswered(q) : false;
  const allAnswered = flat.every(i => isAnswered(i.question));
  const canNext = preview ? true : answered; // en preview permite avanzar
  const progressPct = total > 0 ? Math.round(((idx + 1) / total) * 100) : 0;

  // Navegación
  const next = () => {
    if (!q) return;
    if (!preview && !isAnswered(q)) return; // bloquea solo fuera de preview
    const nextIdx = Math.min(idx + 1, total - 1);
    setIdx(nextIdx);
    setData('current_index', nextIdx);
  };

  const prev = () => {
    const prevIdx = Math.max(idx - 1, 0);
    setIdx(prevIdx);
    setData('current_index', prevIdx);
  };

  const onManualSave = () => {
    if (preview) return;
    router.post(saveUrl, buildPayload(), { preserveScroll: true, preserveState: true });
  };

  const onSubmit = (e:any) => {
    e.preventDefault();
    if (preview) return;
    if (!allAnswered) return;
    router.post(submitUrl, buildPayload());
  };

  // Tarjeta de opción clicable (permite click también en preview, sin postear)
  const ChoiceCard = ({ selected, onClick, children }:{
    selected:boolean, onClick:()=>void, children:any
  }) => (
    <button
      type="button"
      onClick={onClick}
      className={`w-100 text-start btn btn-light border rounded-3 py-3 px-4 mb-3 ${selected ? 'border-2 border-primary shadow-sm' : 'border-1'}`}
      style={{ background: selected ? '#f8f9ff' : undefined, opacity: preview ? .9 : 1 }}
    >
      <div className="d-flex align-items-center gap-3">
        <span
          className="rounded-circle d-inline-block"
          style={{
            width: 18, height: 18, border: '2px solid',
            borderColor: selected ? '#0d6efd' : '#ced4da',
            background: selected ? '#0d6efd' : 'transparent'
          }}
        />
        <div>{children}</div>
      </div>
    </button>
  );

  if (!current) {
    return (
      <>
        <Head title={questionnaire.title} />
        <div className="container py-4">
          <p>No hay preguntas disponibles.</p>
          <Link href={backUrl} className="btn btn-secondary">Volver</Link>
        </div>
      </>
    );
  }

  return (
    <>
      <Head title={questionnaire.title} />
      <div className="container py-3">

        {/* Barra superior */}
        <div className="d-flex justify-content-between align-items-center mb-2">
          <div className="small text-muted">Pregunta {idx + 1} de {total}</div>
          <div className="small text-muted">{progressPct}% completado</div>
        </div>
        <div className="progress mb-4" style={{ height: 6 }}>
          <div className="progress-bar" role="progressbar" style={{ width: `${progressPct}%` }} />
        </div>

        {/* Tarjeta */}
        <div className="card border-0 shadow-sm">
          <div className="card-header bg-dark text-white">
            <div className="small opacity-75 mb-1">{current.sectionTitle}</div>
            <h5 className="mb-0">{q.text}</h5>
          </div>

          <div className="card-body">
            {/* LIKERT / SINGLE / fallback con opciones */}
            {(q.type === 'likert' || isSingle(q.type) || (q.options?.length ?? 0) > 0) && (
              <div className="mt-2">
                {q.options.map((op) => (
                  <ChoiceCard
                    key={op.id}
                    selected={data.answers[q.id]?.option_id === op.id}
                    onClick={() => setAnswer(q.id, { option_id: op.id, value: op.value })}
                  >
                    {op.label}
                  </ChoiceCard>
                ))}
              </div>
            )}

            {/* BOOL */}
            {q.type === 'bool' && (
              <div className="mt-2">
                {[
                  { v: '1', label: 'Sí' },
                  { v: '0', label: 'No' },
                ].map(({ v, label }) => (
                  <ChoiceCard
                    key={v}
                    selected={data.answers[q.id]?.value === v}
                    onClick={() => setAnswer(q.id, { value: v })}
                  >
                    {label}
                  </ChoiceCard>
                ))}
              </div>
            )}

            {/* TEXTO */}
            {q.type === 'text' && (
              <div className="mt-2">
                <textarea
                  className="form-control"
                  rows={4}
                  value={data.answers[q.id]?.free_text || ''}
                  onChange={(e) => setAnswer(q.id, { free_text: e.target.value })}
                  readOnly={preview}
                />
              </div>
            )}

            {/* Ayuda */}
            {q.help && <div className="form-text mt-2">{q.help}</div>}

            {/* Aviso (solo fuera de preview) */}
            {!answered && !preview && (
              <div className="alert alert-warning mt-3 py-2 mb-0">
                Debes seleccionar/ingresar una respuesta para continuar.
              </div>
            )}
          </div>

          <div className="card-footer bg-white">
            <div className="d-flex justify-content-between">
              <div className="d-flex gap-2">
                <Link href={backUrl} className="btn btn-light">Volver</Link>
                <button type="button" className="btn btn-outline-secondary" onClick={prev} disabled={idx === 0}>
                  ← Anterior
                </button>
              </div>

              {/* Controles derechos */}
              {preview ? (
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-primary" onClick={next} disabled={idx >= total - 1 || !canNext}>
                    Siguiente →
                  </button>
                </div>
              ) : (
                <div className="d-flex gap-2">
                  <button type="button" className="btn btn-outline-secondary" onClick={onManualSave} disabled={processing}>
                    Guardar
                  </button>
                  {idx < total - 1 ? (
                    <button type="button" className="btn btn-primary" onClick={next} disabled={!canNext}>
                      Siguiente →
                    </button>
                  ) : (
                    <button type="button" className="btn btn-success" onClick={onSubmit} disabled={!allAnswered}>
                      Enviar cuestionario ✓
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

      </div>
    </>
  );
}

// Mantener el layout del dashboard del cliente
// @ts-ignore
Run.layout = (page: any) => <DashboardLayout>{page}</DashboardLayout>;
