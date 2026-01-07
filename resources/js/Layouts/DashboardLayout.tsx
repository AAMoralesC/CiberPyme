import React, { PropsWithChildren, useEffect, useMemo, useState, useRef } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';

export default function DashboardLayout({ children }: PropsWithChildren) {
  const { auth }: any = usePage().props;
  const [openPwd, setOpenPwd] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [userOpen, setUserOpen] = useState(false);

  // cerrar dropdown si hago click afuera
  const userRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (!userRef.current) return;
      if (!userRef.current.contains(e.target as Node)) setUserOpen(false);
    };
    document.addEventListener('click', onDocClick);
    return () => document.removeEventListener('click', onDocClick);
  }, []);

  const role = (auth?.user?.role ?? '').toString().toLowerCase();
  const isAdmin = role === 'administrador' || role === 'admin';

  // ruta actual para ‘activo’
  const { url } = usePage();
  const active = (path: string) => url.startsWith(path);

  // helpers para evitar doble activo entre /admin/clients y /admin/clients/create
  const activeClientsCreate = active('/admin/clients/create');
  const activeClientsList   = active('/admin/clients') && !activeClientsCreate;

  const displayName = auth?.user?.name ?? '';
  const displayEmail = auth?.user?.email ?? '';
  const avatarLetter = displayName?.[0]?.toUpperCase() ?? 'U';

  return (
    <div className={`app-shell ${collapsed ? 'is-collapsed' : ''}`}>
      {/* ---------- L E F T   S I D E B A R ---------- */}
      <aside className="app-aside border-end">
        <div className="aside-head d-flex align-items-center justify-content-between">
          <div className="d-flex align-items-center gap-2">
            <div className="brand">CIBERPYME</div>
          </div>

          {/* toggle del sidebar */}
          <button
            type="button"
            className="btn btn-light btn-sm aside-toggle"
            onClick={() => setCollapsed(s => !s)}
            aria-label={collapsed ? 'Mostrar menú' : 'Ocultar menú'}
            title={collapsed ? 'Mostrar menú' : 'Ocultar menú'}
          >
            <i className="bi bi-list" />
          </button>
        </div>

        <nav className="aside-nav">
          <Link
            href="/dashboard"
            className={`aside-link ${active('/dashboard') ? 'active' : ''}`}
          >
            <i className="bi bi-graph-up" />
            <span>Resumen</span>
          </Link>

          {isAdmin && (
            <>
              <div className="aside-group">CLIENTES</div>

              <Link
                href="/admin/clients/create"
                className={`aside-link ${activeClientsCreate ? 'active' : ''}`}
              >
                <i className="bi bi-person-plus" />
                <span>Nuevo Cliente</span>
              </Link>

              <Link
                href="/admin/clients"
                className={`aside-link ${activeClientsList ? 'active' : ''}`}
              >
                <i className="bi bi-people" />
                <span>Clientes</span>
              </Link>

              <div className="aside-group">CUESTIONARIOS</div>

              <Link
                href="/admin/questionnaires"
                className={`aside-link ${active('/admin/questionnaires') ? 'active' : ''}`}
              >
                <i className="bi bi-question-circle" />
                <span>Cuestionarios</span>
              </Link>

              <Link
                href="/admin/results"
                className={`aside-link ${active('/admin/results') ? 'active' : ''}`}
              >
                <i className="bi bi-activity" />
                <span>Resultados</span>
              </Link>

              <div className="aside-group">REPORTES</div>
              <Link
                href="/admin/reports"
                className={`aside-link ${active('/reports') ? 'active' : ''}`}
              >
                <i className="bi bi-file-earmark-text" />
                <span>Reportes</span>
              </Link>
            </>
          )}
        </nav>
      </aside>

      {/* ---------- M A I N ---------- */}
      <div className="app-main">
        {/* TOPBAR */}
        <header className="app-topbar border-bottom">
          <div className="flex-grow-1" />

          {/* User dropdown */}
          <div className="user-wrap" ref={userRef}>
            <button
              className="user-btn"
              onClick={() => setUserOpen(o => !o)}
              aria-expanded={userOpen}
            >
              <div className="avatar">{avatarLetter}</div>
              <div className="uinfo">
                <div className="uname">{displayName}</div>
                <div className="uemail">{displayEmail}</div>
              </div>
              <i className={`bi ms-2 ${userOpen ? 'bi-caret-up-fill' : 'bi-caret-down-fill'}`} />
            </button>

            {userOpen && (
              <div className="user-menu shadow-sm">
                <button className="dropdown-item" onClick={() => setOpenPwd(true)}>
                  <i className="bi bi-shield-lock me-2" />
                  Cambiar contraseña
                </button>

                <Link as="button" method="post" href="/logout" className="dropdown-item text-danger">
                  <i className="bi bi-box-arrow-right me-2" />
                  Cerrar sesión
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* CONTENIDO */}
        <main className="app-content">
          {children}
        </main>
      </div>

      {/* MODAL CAMBIO DE CONTRASEÑA */}
      <ChangePasswordModal open={openPwd} onClose={() => setOpenPwd(false)} />
    </div>
  );
}

/* ------------------ Modal de contraseña ------------------ */

function ChangePasswordModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, setData, put, processing, errors, reset, clearErrors } = useForm<{
    password: string;
    password_confirmation: string;
  }>({ password: '', password_confirmation: '' });

  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);

  const req = useMemo(() => ({
    length: data.password.length >= 8,
    upper: /[A-Z]/.test(data.password),
    number: /\d/.test(data.password),
    special: /[^A-Za-z0-9]/.test(data.password),
  }), [data.password]);

  const score = Object.values(req).filter(Boolean).length;
  const strengthLabel = ['Débil', 'Débil', 'Media', 'Fuerte', 'Muy fuerte'][score];
  const strengthPct = (score / 4) * 100;
  const valid = score === 4 && data.password === data.password_confirmation;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    put('/me/password');
  };

  useEffect(() => {
    if (!open) {
      reset();
      clearErrors();
      setShow1(false);
      setShow2(false);
    }
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div className="modal fade show" style={{ display: 'block' }} aria-modal="true" role="dialog">
        <div className="modal-dialog modal-dialog-centered">
          <div className="modal-content">
            <form onSubmit={submit}>
              <div className="modal-header">
                <h5 className="modal-title">Cambiar contraseña</h5>
                <button type="button" className="btn-close" onClick={onClose} />
              </div>

              <div className="modal-body">
                <label className="form-label">Nueva contraseña</label>
                <div className="input-group mb-2">
                  <input
                    type={show1 ? 'text' : 'password'}
                    className="form-control"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    autoFocus
                  />
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShow1(v => !v)}>
                    <i className="bi bi-eye" />
                  </button>
                </div>

                <div className="progress mb-1" style={{ height: 6 }}>
                  <div
                    className={`progress-bar ${score <= 1 ? 'bg-danger' : score === 2 ? 'bg-warning' : 'bg-success'}`}
                    style={{ width: `${strengthPct}%` }}
                  />
                </div>
                <div className="small text-muted mb-2">Fuerza: {strengthLabel}</div>

                <ul className="small list-unstyled ms-1 mb-3">
                  <li className={req.length ? 'text-success' : ''}>○ Mínimo 8 caracteres</li>
                  <li className={req.upper ? 'text-success' : ''}>○ Al menos 1 mayúscula</li>
                  <li className={req.number ? 'text-success' : ''}>○ Al menos 1 número</li>
                  <li className={req.special ? 'text-success' : ''}>○ Al menos 1 carácter especial</li>
                </ul>

                <label className="form-label">Repite la contraseña</label>
                <div className="input-group">
                  <input
                    type={show2 ? 'text' : 'password'}
                    className="form-control"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                  />
                  <button type="button" className="btn btn-outline-secondary" onClick={() => setShow2(v => !v)}>
                    <i className="bi bi-eye" />
                  </button>
                </div>
                {errors.password && <div className="text-danger small mt-2">{errors.password}</div>}
                {data.password && data.password_confirmation && data.password !== data.password_confirmation && (
                  <div className="text-danger small mt-2">Las contraseñas no coinciden.</div>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-light" onClick={onClose} disabled={processing}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary" disabled={processing || !valid}>
                  {processing ? 'Guardando…' : 'Guardar y cerrar sesión'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  );
}
