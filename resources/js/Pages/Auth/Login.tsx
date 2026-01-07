import { Head, Link, useForm } from '@inertiajs/react';
import React, { useState } from 'react';

export default function Login() {
  const { data, setData, post, processing, errors } = useForm({
    email: '',
    password: '',
    remember: false,
  });

  const [show, setShow] = useState(false);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/login');
  };

  return (
    <>
      <Head title="Acceder" />

      <div className="login-split">
        {/* Lado izquierdo (formulario) */}
        <div className="login-left">
          <div className="login-card">
            <div className="logo-wrap">
              <img src="/images/logo.png" alt="Logo" className="login-logo" />
            </div>
            <h1 className="login-title">Bienvenido a CiberPyme</h1>
            <p className="login-sub">Restringido solo personal autorizado</p>

            <form onSubmit={submit} className="login-form">
              <label className="form-label">Correo</label>
              <input
                type="email"
                className="form-control"
                placeholder=" "
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                autoFocus
              />
              {errors.email && <div className="invalid-msg">{errors.email}</div>}

              <label className="form-label mt-3">Contraseña</label>
              <div className="input-pass">
                <i className="bi bi-lock"></i>
                <input
                  type={show ? 'text' : 'password'}
                  className="form-control"
                  placeholder=" "
                  value={data.password}
                  onChange={(e) => setData('password', e.target.value)}
                />
                <button
                  type="button"
                  className="btn-eye"
                  onClick={() => setShow((s) => !s)}
                  aria-label={show ? 'Ocultar' : 'Mostrar'}
                >
                  {show ? 'Ocultar' : 'Mostrar'}
                </button>
              </div>
              {errors.password && <div className="invalid-msg">{errors.password}</div>}

              <button className="btn btn-primary login-btn" disabled={processing}>
                {processing ? 'Ingresando…' : 'INGRESAR'}
              </button>
            </form>

            <div className="login-help">
              <div>¿Necesitas ayuda?</div>
              <div className="help-grid">
                <div>
                  <div className="help-caption">Teléfono</div>
                  <div className="help-value">222 222 22 2</div>
                </div>
                <div>
                  <div className="help-caption">Email</div>
                  <div className="help-value">ayuda@ciberpyme.cl</div>
                </div>
              </div>
              <span className="help-divider" />
            </div>

            <div className="login-footer">© 2025 CiberPyme</div>
          </div>
        </div>

        {/* Lado derecho (tips de seguridad) */}
        <div className="login-right">
          <SecureTips />
        </div>
      </div>
    </>
  );
}


function SecureTips() {
  const tips = [
    { icon: 'bi-laptop',        title: 'Instala un antivirus',              sub: 'y mantenlo actualizado.' },
    { icon: 'bi-shield-check',  title: 'No compartas tu información',       sub: 'de acceso con nadie.' },
    { icon: 'bi-door-closed',   title: 'Recuerda cerrar sesión',            sub: 'al terminar de usar el sistema.' },
    { icon: 'bi-wifi',          title: 'Conéctate desde una red segura',    sub: 'y verifica la URL correcta.' },
  ];

  const [i, setI] = React.useState(0);
  const next = React.useCallback(() => setI((v) => (v + 1) % tips.length), [tips.length]);
  const prev = React.useCallback(() => setI((v) => (v - 1 + tips.length) % tips.length), [tips.length]);

  // auto-avance cada 4.5s
  React.useEffect(() => {
    const t = setInterval(next, 4500);
    return () => clearInterval(t);
  }, [next]);

  return (
    <div className="secure-card">
      <h3 className="secure-title">Siempre seguro</h3>

      <div className="secure-viewport">
        {tips.map((t, idx) => (
          <div
            key={idx}
            className={`secure-slide ${idx === i ? 'is-active' : 'is-out'}`}
            aria-hidden={idx !== i}
          >
            <div className="secure-pill">
              <div className="secure-icon">
                <i className={`bi ${t.icon}`}></i>
              </div>
              <div className="secure-text">
                <div className="secure-tip">{t.title}</div>
                <div className="secure-sub">{t.sub}</div>
              </div>
              
            </div>
          </div>
        ))}
      </div>

      <div className="secure-bottom">
        <button className="secure-nav" onClick={prev} aria-label="Anterior">
          <i className="bi bi-chevron-left"></i>
        </button>
        <div className="secure-dots">
          {tips.map((_, idx) => (
            <button
              key={idx}
              className={`secure-dot ${idx === i ? 'active' : ''}`}
              onClick={() => setI(idx)}
              aria-label={`Ir al tip ${idx + 1}`}
            />
          ))}
        </div>
        <button className="secure-nav" onClick={next} aria-label="Siguiente">
          <i className="bi bi-chevron-right"></i>
        </button>
      </div>
    </div>
  );
}
