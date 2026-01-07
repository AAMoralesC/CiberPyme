import { Head, Link, useForm } from '@inertiajs/react';
import SecureTips from '@/Components/SecureTips';

export default function ForgotPassword() {
  const { data, setData, post, processing, errors } = useForm({
    email: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/forgot-password');
  };

  return (
    <>
      <Head title="Recuperar contraseña" />

      <div className="login-split">
        <div className="login-left">
          <div className="login-card">
            <div className="logo-wrap">
              <img src="/images/logo.png" alt="Logo" className="login-logo" />
            </div>

            <h1 className="login-title">¿Olvidaste tu contraseña?</h1>
            <p className="login-sub">
              Ingresa tu correo y te enviaremos un enlace para restablecerla.
            </p>

            <form onSubmit={submit} className="login-form">
              <label className="form-label">Correo</label>
              <input
                type="email"
                className="form-control"
                value={data.email}
                onChange={(e) => setData('email', e.target.value)}
                required
              />
              {errors.email && (
                <div className="invalid-msg">{errors.email}</div>
              )}

              <button
                type="submit"
                className="btn btn-primary login-btn"
                disabled={processing}
              >
                {processing ? 'Enviando…' : 'ENVIAR ENLACE'}
              </button>
            </form>

            <div className="mt-3 text-center">
              <Link href="/login" className="small text-decoration-none">
                Volver al inicio de sesión
              </Link>
            </div>

            <div className="login-footer">© 2025 CiberPyme</div>
          </div>
        </div>

        <div className="login-right">
        <SecureTips />
        </div>

      </div>
    </>
  );
}


