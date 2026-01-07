import { Head, useForm, usePage, router, Link } from '@inertiajs/react';
import React, { useMemo } from 'react';
import DashboardLayout from '@/Layouts/DashboardLayout';

type Option = { id:number; label:string; value:number|null; position:number };
type Question = { id:number; text:string; type:string; position:number; options:Option[] };
type Section = { id:number; title:string; description?:string|null; position:number; questions:Question[] };
type Q = { id:number; title:string; sections:Section[]; is_published?: boolean };
type ScaleTpl = { id:number; name:string };

type PageProps = { q: Q; scaleTemplates: ScaleTpl[]; flash?: { success?: string } };

export default function Edit(){
  const { q, scaleTemplates, flash } = usePage<PageProps>().props;

  // crear sección
  const createForm = useForm({ title: '', description: '' });
  const onCreate = (e: React.FormEvent) => {
    e.preventDefault();
    createForm.post(`/admin/questionnaires/${q.id}/sections`, {
      onSuccess: () => createForm.reset()
    });
  };

  // ordenar
  const sections = useMemo(() => [...q.sections].sort((a,b)=>a.position-b.position), [q.sections]);

  const move = (id:number, dir: 'up'|'down') => {
    const idx = sections.findIndex(s=>s.id===id);
    if (idx === -1) return;
    const arr = [...sections];
    const j = dir === 'up' ? idx-1 : idx+1;
    if (j < 0 || j >= arr.length) return;
    [arr[idx], arr[j]] = [arr[j], arr[idx]];
    const order = arr.map(s => s.id);
    router.post(`/admin/questionnaires/${q.id}/sections/reorder`, { order }, { preserveScroll:true });
  };

  const updateSection = (s: Section, patch: Partial<Section>) => {
    router.put(`/admin/sections/${s.id}`, patch, { preserveScroll:true });
  };

  const removeSection = (s: Section) => {
    if (!confirm(`¿Eliminar la sección "${s.title}"?`)) return;
    router.delete(`/admin/sections/${s.id}`, { preserveScroll:true });
  };

    const publish = () => {
    router.post(`/admin/questionnaires/${q.id}/publish`, {}, {
      preserveScroll: true,
    });
  };

  const unpublish = () => {
    router.post(`/admin/questionnaires/${q.id}/unpublish`, {}, {
      preserveScroll: true,
    });
  };
  return (
    <>
      <Head title={`Editar: ${q.title}`} />
        <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">{q.title}</h3>

        <div className="d-flex gap-2">
          {/* Estado visual */}
          <span className={`badge ${q.is_published ? 'text-bg-success' : 'text-bg-secondary'}`}>
            {q.is_published ? 'Publicado' : 'Borrador'}
          </span>

          {/* Toggle publicar/despublicar */}
          {q.is_published ? (
            <button onClick={unpublish} className="btn btn-outline-warning btn-sm">
              Despublicar
            </button>
          ) : (
            <button onClick={publish} className="btn btn-success btn-sm">
              Publicar
            </button>
          )}

          <Link href="/admin/questionnaires" className="btn btn-outline-secondary btn-sm">
            Volver
          </Link>
        </div>
      </div>

      {flash?.success && <div className="alert alert-success py-2">{flash.success}</div>}

      <div className="row g-3">
        <div className="col-lg-8">
          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="fw-semibold mb-3">Secciones</h6>

              {sections.length === 0 && (
                <div className="text-muted mb-2">Aún no hay secciones.</div>
              )}

              <div className="vstack gap-2">
                {sections.map((s, i) => (
                  <div key={s.id} className="p-3 border rounded-3 bg-white">
                    <div className="d-flex align-items-center gap-2">
                      <span className="badge text-bg-light">{i+1}</span>
                      <input
                        className="form-control form-control-sm fw-semibold"
                        defaultValue={s.title}
                        onBlur={(e)=>{
                          const v = e.currentTarget.value.trim();
                          if (v && v !== s.title) updateSection(s, { title: v });
                        }}
                      />
                      <button className="btn btn-sm btn-outline-secondary" onClick={()=>move(s.id,'up')} title="Subir">↑</button>
                      <button className="btn btn-sm btn-outline-secondary" onClick={()=>move(s.id,'down')} title="Bajar">↓</button>
                      <button className="btn btn-sm btn-outline-danger ms-auto" onClick={()=>removeSection(s)}>Eliminar</button>
                    </div>
                    <textarea
                      className="form-control form-control-sm mt-2"
                      placeholder="Descripción (opcional)"
                      defaultValue={s.description ?? ''}
                      onBlur={(e)=>{
                        const v = e.currentTarget.value;
                        if (v !== (s.description ?? '')) updateSection(s, { description: v });
                      }}
                    />
                    <div className="mt-2 small text-muted">
                      {/* Preguntas de la sección */}
                      <div className="mt-3">
                        {s.questions.sort((a,b)=>a.position-b.position).map((qu, qi) => (
                          <div key={qu.id} className="p-2 border rounded-3 mb-2">
                            <div className="d-flex align-items-center gap-2">
                              <span className="badge text-bg-light">{qi+1}</span>

                              <input
                                className="form-control form-control-sm"
                                defaultValue={qu.text}
                                onBlur={(e)=>{
                                  const v = e.currentTarget.value.trim();
                                  if (v && v !== qu.text) {
                                    router.put(`/admin/questions/${qu.id}`, { text: v }, { preserveScroll:true });
                                  }
                                }}
                              />

                              <select
                                defaultValue={qu.type}
                                className="form-select form-select-sm"
                                onChange={(e)=>{
                                  const type = e.target.value;
                                  router.put(`/admin/questions/${qu.id}`, { type }, { preserveScroll:true });
                                }}
                              >
                                <option value="likert">Likert</option>
                                <option value="single_choice">Opción única</option>
                                <option value="multi_choice">Opción múltiple</option>
                                <option value="text">Texto corto</option>
                                <option value="textarea">Texto largo</option>
                              </select>

                              <button className="btn btn-sm btn-outline-secondary" onClick={()=>{
                                // mover arriba
                                const ids = s.questions.sort((a,b)=>a.position-b.position).map(x=>x.id);
                                const idx = ids.indexOf(qu.id);
                                if (idx > 0) {
                                  [ids[idx-1], ids[idx]] = [ids[idx], ids[idx-1]];
                                  router.post(`/admin/sections/${s.id}/questions/reorder`, { order: ids }, { preserveScroll:true });
                                }
                              }}>↑</button>

                              <button className="btn btn-sm btn-outline-secondary" onClick={()=>{
                                // mover abajo
                                const ids = s.questions.sort((a,b)=>a.position-b.position).map(x=>x.id);
                                const idx = ids.indexOf(qu.id);
                                if (idx < ids.length - 1) {
                                  [ids[idx+1], ids[idx]] = [ids[idx], ids[idx+1]];
                                  router.post(`/admin/sections/${s.id}/questions/reorder`, { order: ids }, { preserveScroll:true });
                                }
                              }}>↓</button>

                              <button className="btn btn-sm btn-outline-danger ms-auto" onClick={()=>{
                                if (confirm('¿Eliminar pregunta?')) {
                                  router.delete(`/admin/questions/${qu.id}`, { preserveScroll:true });
                                }
                              }}>Eliminar</button>
                            </div>

                            {/* Opciones según tipo */}
                            {(qu.type === 'single_choice' || qu.type === 'multi_choice' || qu.type === 'likert') && (
                              <div className="mt-2">
                                {/* Para likert: selector de plantilla */}
                                {qu.type === 'likert' && (
                                  <div className="d-flex gap-2 align-items-center mb-2">
                                    <span className="small text-muted">Plantilla:</span>
                                    <select className="form-select form-select-sm" onChange={(e)=>{
                                      const scale_template_id = Number(e.target.value);
                                      if (scale_template_id) {
                                        router.put(`/admin/questions/${qu.id}`, {
                                          type: 'likert',
                                          meta: { scale_template_id }
                                        }, { preserveScroll:true });
                                      }
                                    }}>
                                      <option value="">— Elegir —</option>
                                      {scaleTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                    </select>
                                  </div>
                                )}

                                {/* Opciones */}
                                {(qu.options || []).sort((a,b)=>a.position-b.position).map((op, oi) => (
                                  <div key={op.id} className="d-flex align-items-center gap-2 mb-1">
                                    <span className="badge text-bg-light">{oi+1}</span>
                                    <input
                                      className="form-control form-control-sm"
                                      defaultValue={op.label}
                                      onBlur={(e)=>{
                                        const label = e.currentTarget.value.trim();
                                        if (label && label !== op.label) {
                                          router.put(`/admin/options/${op.id}`, { label, value: op.value }, { preserveScroll:true });
                                        }
                                      }}
                                    />
                                    <input
                                      className="form-control form-control-sm"
                                      placeholder="valor (opcional)"
                                      defaultValue={op.value ?? ''}
                                      onBlur={(e)=>{
                                        const value = e.currentTarget.value === '' ? null : Number(e.currentTarget.value);
                                        if (value !== op.value) {
                                          router.put(`/admin/options/${op.id}`, { label: op.label, value }, { preserveScroll:true });
                                        }
                                      }}
                                      style={{maxWidth: 120}}
                                    />
                                    <button className="btn btn-sm btn-outline-secondary" onClick={()=>{
                                      const ids = (qu.options||[]).sort((a,b)=>a.position-b.position).map(x=>x.id);
                                      const idx = ids.indexOf(op.id);
                                      if (idx > 0) {
                                        [ids[idx-1], ids[idx]] = [ids[idx], ids[idx-1]];
                                        router.post(`/admin/questions/${qu.id}/options/reorder`, { order: ids }, { preserveScroll:true });
                                      }
                                    }}>↑</button>
                                    <button className="btn btn-sm btn-outline-secondary" onClick={()=>{
                                      const ids = (qu.options||[]).sort((a,b)=>a.position-b.position).map(x=>x.id);
                                      const idx = ids.indexOf(op.id);
                                      if (idx < ids.length - 1) {
                                        [ids[idx+1], ids[idx]] = [ids[idx], ids[idx+1]];
                                        router.post(`/admin/questions/${qu.id}/options/reorder`, { order: ids }, { preserveScroll:true });
                                      }
                                    }}>↓</button>
                                    <button className="btn btn-sm btn-outline-danger" onClick={()=>{
                                      if (confirm('¿Eliminar opción?')) {
                                        router.delete(`/admin/options/${op.id}`, { preserveScroll:true });
                                      }
                                    }}>Eliminar</button>
                                  </div>
                                ))}

                                {/* Agregar opción (para single/multi) */}
                                {(qu.type === 'single_choice' || qu.type === 'multi_choice') && (
                                  <button
                                    className="btn btn-sm btn-outline-primary mt-2"
                                    onClick={()=>{
                                      const label = prompt('Texto de la opción:');
                                      if (label) {
                                        router.post(`/admin/questions/${qu.id}/options`, { label }, { preserveScroll:true });
                                      }
                                    }}
                                  >
                                    + Opción
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        ))}

                        {/* Crear nueva pregunta */}
                        <div className="mt-2">
                          <form className="d-flex gap-2 align-items-center" onSubmit={(e)=>{
                            e.preventDefault();
                            const form = e.currentTarget as HTMLFormElement;
                            const fd = new FormData(form);
                            const text = String(fd.get('text') || '').trim();
                            const type = String(fd.get('type') || 'text');
                            const scale_template_id = Number(fd.get('scale_template_id') || 0);

                            const payload:any = { text, type };
                            if (type === 'likert' && scale_template_id) {
                              payload.meta = { scale_template_id };
                            }

                            if (text) {
                              router.post(`/admin/sections/${s.id}/questions`, payload, { preserveScroll:true });
                              form.reset();
                            }
                          }}>
                            <input name="text" className="form-control" placeholder="Nueva pregunta…" required />
                            <select name="type" className="form-select" defaultValue="text">
                              <option value="text">Texto corto</option>
                              <option value="textarea">Texto largo</option>
                              <option value="single_choice">Opción única</option>
                              <option value="multi_choice">Opción múltiple</option>
                              <option value="likert">Likert (con plantilla)</option>
                            </select>
                            {/* selector de plantilla visible siempre, se utiliza solo si type=likert */}
                            <select name="scale_template_id" className="form-select" defaultValue="">
                              <option value="">— Plantilla —</option>
                              {scaleTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                            </select>
                            <button className="btn btn-primary">Agregar</button>
                          </form>
                        </div>
                      </div>

                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Columna derecha */}
        <div className="col-lg-4">
          <div className="card border-0 shadow-sm mb-3">
            <div className="card-body">
              <h6 className="fw-semibold mb-2">Nueva sección</h6>
              <form onSubmit={onCreate} className="vstack gap-2">
                <input
                  className="form-control"
                  placeholder="Título de sección"
                  value={createForm.data.title}
                  onChange={e=>createForm.setData('title', e.target.value)}
                  required
                />
                <textarea
                  className="form-control"
                  placeholder="Descripción (opcional)"
                  value={createForm.data.description}
                  onChange={e=>createForm.setData('description', e.target.value)}
                />
                <button className="btn btn-primary" disabled={createForm.processing}>
                  {createForm.processing ? 'Creando…' : 'Crear sección'}
                </button>
                {createForm.errors.title && <div className="text-danger small">{createForm.errors.title}</div>}
              </form>
            </div>
          </div>

          <div className="card border-0 shadow-sm">
            <div className="card-body">
              <h6 className="fw-semibold mb-2">Plantillas de escala</h6>
              <ul className="list-unstyled mb-0">
                {scaleTemplates.map(t => <li key={t.id}>• {t.name}</li>)}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

Edit.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>;
