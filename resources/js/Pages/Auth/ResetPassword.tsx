
import { Head, Link, useForm } from '@inertiajs/react';
import SecureTips from '@/Components/SecureTips';


type Props = {
  token: string;
  email?: string;
};

export default function ResetPassword({ token, email = '' }: Props) {
  const { data, setData, post, processing, errors } = useForm({
    token,
    email,
    password: '',
    password_confirmation: '',
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    post('/reset-password'); // ruta que crearemos en web.php
  };

  return (
    <>
      <Head title="Restablecer contraseña" />

      <div className="login-split">
        <div className="login-left">
          <div className="login-card">
            <div className="logo-wrap">
              <img src="/images/logo.png" alt="Logo" className="login-logo" />
            </div>

            <h1 className="login-title">Restablecer contraseña</h1>

            <form onSubmit={submit} className="login-form">
              {/* token oculto */}
              <input type="hidden" value={data.token} />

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

              <label className="form-label mt-3">Nueva contraseña</label>
              <input
                type="password"
                className="form-control"
                value={data.password}
                onChange={(e) => setData('password', e.target.value)}
                required
              />

              <label className="form-label mt-3">Confirmar contraseña</label>
              <input
                type="password"
                className="form-control"
                value={data.password_confirmation}
                onChange={(e) =>
                  setData('password_confirmation', e.target.value)
                }
                required
              />
              {errors.password && (
                <div className="invalid-msg">{errors.password}</div>
              )}

              <button
                type="submit"
                className="btn btn-primary login-btn"
                disabled={processing}
              >
                {processing ? 'Guardando…' : 'GUARDAR CONTRASEÑA'}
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
