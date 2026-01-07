import { Head, Link, router, useForm } from '@inertiajs/react';
import { useState } from 'react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { route } from 'ziggy-js';

type Questionnaire = { id:number; title:string };

type Client = {
  id: number;
  name: string;
  manager: string;
  email: string;
  phone: string;
  address?: string | null;
  user_id: number;
  created: string;
  questionnaire?: { id:number; title:string } | null;
};

type Props = {
  clients: {
    id(arg0: string, id: any): string | import("@inertiajs/core").UrlMethodPair | URL;
    user: any;
    data: Client[];
    links: { url: string|null; label: string; active: boolean }[];
  };
  questionnaires: Questionnaire[];
};

export default function Index({ clients, questionnaires }: Props) {
  const rows  = clients?.data  ?? [];
  const links = clients?.links ?? [];

  // ---- Modal state
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);

  const { data, setData, put, processing, reset, errors, clearErrors } = useForm<{
    name: string;
    manager: string;
    email: string;
    phone: string;
    address?: string | null;
    questionnaire_id?: number | '';
  }>({
    name: '',
    manager: '',
    email: '',
    phone: '',
    address: '',
    questionnaire_id: '',
  });

  const openModal = (c: Client) => {
    setEditing(c);
    setData({
      name: c.name,
      manager: c.manager,
      email: c.email,
      phone: c.phone ?? '',
      address: c.address ?? '',
      questionnaire_id: c.questionnaire?.id ?? '',
    });
    clearErrors();
    setOpen(true);
  };

  const closeModal = () => {
    setOpen(false);
    setEditing(null);
    reset();
  };

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    put(`/admin/clients/${editing.id}`, {
      preserveScroll: true,
      onSuccess: () => closeModal(),
    });
  };

  return (
    <>
      <Head title="Clientes" />
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h3 className="mb-0">Clientes</h3>
        <Link href="/" className="btn btn-outline-secondary btn-sm">Volver</Link>
      </div>

      <div className="card">
        <div className="card-body p-0">
          <div className="table-responsive">
            <table className="table table-hover mb-0">
              <thead className="table-light">
                <tr>
                  <th>#</th>
                  <th>Empresa</th>
                  <th>Responsable</th>
                  <th>Email</th>
                  <th>Teléfono</th>
                  <th>Cuestionario</th>
                  <th>Creado</th>
                  <th style={{width:120}}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={8} className="text-center py-4">Sin clientes</td></tr>
                )}

                {rows.map((c) => (
                  <tr key={c.id}>
                    <td>{c.id}</td>
                    <td>{c.name}</td>
                    <td>{c.manager}</td>
                    <td>{c.email}</td>
                    <td>{c.phone}</td>
                    <td>{c.questionnaire?.title ?? <span className="text-muted">—</span>}</td>
                    <td>{c.created}</td>
                    <td>
                      <button className="btn btn-sm btn-outline-secondary" onClick={() => openModal(c)}>
                        Editar
                      </button>
                    
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Paginación simple */}
        <div className="card-footer d-flex gap-2 flex-wrap">
          {links.map((l, i) => (
            <Link
              key={i}
              href={l.url ?? '#'}
              className={`btn btn-sm ${l.active ? 'btn-primary' : 'btn-outline-secondary'}`}
              dangerouslySetInnerHTML={{ __html: l.label }}
            />
          ))}
        </div>
      </div>

      {/* ---- Modal de edición ---- */}
      {open && (
        <div className="modal fade show" style={{display:'block', background:'rgba(0,0,0,.35)'}}>
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              <form onSubmit={onSubmit}>
                <div className="modal-header">
                  <h5 className="modal-title">Editar cliente</h5>
                  <button type="button" className="btn-close" onClick={closeModal} />
                </div>
                <div className="modal-body">
                  <div className="row g-3">
                    <div className="col-md-6">
                      <label className="form-label">Empresa</label>
                      <input className={`form-control ${errors.name ? 'is-invalid':''}`}
                             value={data.name}
                             onChange={e => setData('name', e.target.value)} />
                      {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Responsable</label>
                      <input className={`form-control ${errors.manager ? 'is-invalid':''}`}
                             value={data.manager}
                             onChange={e => setData('manager', e.target.value)} />
                      {errors.manager && <div className="invalid-feedback">{errors.manager}</div>}
                    </div>

                    <div className="col-md-6">
                      <label className="form-label">Email</label>
                      <input type="email" className={`form-control ${errors.email ? 'is-invalid':''}`}
                             value={data.email}
                             onChange={e => setData('email', e.target.value)} />
                      {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                    </div>
                    <div className="col-md-6">
                      <label className="form-label">Teléfono</label>
                      <input className="form-control"
                             value={data.phone ?? ''}
                             onChange={e => setData('phone', e.target.value)} />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Dirección</label>
                      <input className="form-control"
                             value={data.address ?? ''}
                             onChange={e => setData('address', e.target.value)} />
                    </div>

                    <div className="col-12">
                      <label className="form-label">Cuestionario asignado</label>
                      <select className="form-select"
                              value={data.questionnaire_id ?? ''}
                              onChange={e => setData('questionnaire_id', e.target.value ? Number(e.target.value) : '')}>
                        <option value="">— Sin cuestionario —</option>
                        {questionnaires.map(q => (
                          <option key={q.id} value={q.id}>{q.title}</option>
                        ))}
                      </select>
                      <div className="form-text">
                        Solo aparecen los cuestionarios <strong>publicados</strong>.
                      </div>
                    </div>
                  </div>
                </div>

                <div className="modal-footer">
                  <button type="button" className="btn btn-light" onClick={closeModal}>Cancelar</button>
                  <button type="submit" className="btn btn-primary" disabled={processing}>
                    Guardar cambios
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

Index.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>;
