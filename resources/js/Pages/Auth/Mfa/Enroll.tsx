import { Head, useForm, Link } from '@inertiajs/react';
import QRCode from 'react-qr-code';
import { useMemo } from 'react';

type Props = {
  otpauth?: string;
  secret?: string;
  message?: string;
  errors?: Record<string, string>;
};

export default function Enroll({ otpauth, secret, message, errors = {} }: Props) {
  const { data, setData, post, processing } = useForm({ code: '' });

  const valid = useMemo(() => /^\d{6}$/.test(data.code), [data.code]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    post('/mfa/enable');
  };

  return (
    <div className="min-vh-100 d-flex flex-column bg-light">
      <Head title="Activar MFA" />

      {/* Top bar (logout a la derecha) */}
      <div className="container py-3 d-flex justify-content-end">
        <Link
          as="button"
          method="post"
          href="/logout"
          className="btn btn-outline-danger btn-sm"
        >
          Cerrar sesión
        </Link>
      </div>

      {/* Centro absoluto */}
      <div className="container flex-grow-1 d-flex align-items-center justify-content-center">
        <div className="card shadow-lg border-0" style={{ maxWidth: 640, width: '100%' }}>
          <div className="card-body p-4 p-md-5 text-center">
            <h3 className="mb-2">Activar Autenticación en Dos Pasos</h3>
            <p className="text-muted mb-4">
              Escanea este código con tu app (Microsoft/Google Authenticator) y luego ingresa
              el primer código de 6 dígitos para confirmar.
            </p>

            {message && (
              <div className="alert alert-info text-start mx-auto" role="alert" style={{ maxWidth: 520 }}>
                {message}
              </div>
            )}

            {/* QR */}
            <div className="d-flex justify-content-center mb-3">
              {otpauth ? (
                <div className="bg-white p-3 rounded-3">
                  <QRCode value={otpauth} size={200} />
                </div>
              ) : (
                <div className="text-danger small">No se pudo generar el código QR.</div>
              )}
            </div>

            {/* Clave manual 
            {secret && (
              <p className="text-muted small mb-4" style={{ letterSpacing: 0.5 }}>
                Si no puedes escanear, usa la clave manual:&nbsp;
                <span className="fw-semibold" style={{ color: '#b22222' }}>{secret}</span>
              </p>
            )}*/}

            {/* Formulario */}
            <form onSubmit={submit} className="mx-auto" style={{ maxWidth: 420 }}>
              <div className="text-start mb-2">
                <label htmlFor="totp" className="form-label">Código de 6 dígitos</label>
              </div>

              <input
                id="totp"
                className="form-control form-control-lg text-center"
                placeholder="••••••"
                maxLength={6}
                value={data.code}
                onChange={(e) => setData('code', e.target.value.replace(/\D/g, ''))}
                inputMode="numeric"
                pattern="\d*"
                autoComplete="one-time-code"
                autoFocus
              />

              {errors.code && <div className="text-danger mt-2 small">{errors.code}</div>}

              <button
                type="submit"
                className="btn btn-primary btn-lg w-100 mt-3"
                disabled={processing || !valid}
                title={!valid ? 'Ingresa 6 dígitos' : 'Confirmar y activar'}
              >
                {processing ? 'Activando…' : 'Confirmar y activar'}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Footer opcional */}
      <div className="py-3" />
    </div>
  );
}
