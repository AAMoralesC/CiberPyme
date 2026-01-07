import { Head, Link, useForm } from '@inertiajs/react';
import { useEffect, useMemo, useRef } from 'react';

export default function Challenge() {
  const { data, setData, post, processing, errors } = useForm<{ code: string }>({ code: '' });

  // Arreglo de refs tipado correctamente
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  const code = (data.code ?? '').padEnd(6, '');            // siempre 6 chars para pintar
  const valid = useMemo(() => /^\d{6}$/.test(data.code), [data.code]);

  const focusIndex = (idx: number) => {
    const el = inputs.current[idx];
    if (el) el.focus();
  };

  // Callback ref tipado para cada input
  const setInputRef = (i: number) => (el: HTMLInputElement | null) => {
    inputs.current[i] = el;
  };

  const handleChange = (i: number, v: string) => {
    const only = v.replace(/\D/g, '').slice(0, 1);
    const arr = code.split('');
    arr[i] = only;
    const newCode = arr.join('');
    setData('code', newCode);
    if (only && i < 5) focusIndex(i + 1);
  };

  const handleKeyDown = (i: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (code[i]) {
        const arr = code.split('');
        arr[i] = '';
        setData('code', arr.join(''));
      } else if (i > 0) {
        focusIndex(i - 1);
      }
    }
    if (e.key === 'ArrowLeft' && i > 0) focusIndex(i - 1);
    if (e.key === 'ArrowRight' && i < 5) focusIndex(i + 1);
  };

  // Reemplaza replaceAll por regex (compat ES2018+)
  const handlePaste: React.ClipboardEventHandler<HTMLInputElement> = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const padded = pasted.padEnd(6, ''); // completa a 6 si vino menos
    setData('code', padded);
    focusIndex(Math.min(pasted.length, 6) - 1);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    post('/mfa/challenge');
  };

  useEffect(() => {
    focusIndex(0);
  }, []);

  return (
    <div className="min-vh-100 d-flex flex-column bg-light">
      <Head title="Verificación de 2FA" />

      {/* Top bar (logout a la derecha) */}
      <div className="container py-3 d-flex justify-content-end">
        <Link as="button" method="post" href="/logout" className="btn btn-outline-danger btn-sm">
          Cerrar sesión
        </Link>
      </div>

      {/* Centro */}
      <div className="container flex-grow-1 d-flex align-items-center justify-content-center">
        <div className="card shadow-lg border-0" style={{ maxWidth: 640, width: '100%' }}>
          <div className="card-body p-4 p-md-5 text-center">
            <h3 className="mb-2">Autenticación de dos pasos</h3>
            <p className="text-muted mb-4">
              Ingresa el código de 6 dígitos generado por tu aplicación de autenticación.
            </p>

            <form onSubmit={submit} className="mx-auto" style={{ maxWidth: 460 }}>
              <div className="d-flex justify-content-center gap-2 mb-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <input
                    key={i}
                    ref={setInputRef(i)}                           // ✅ ref tipado
                    className="form-control text-center"
                    style={{ width: 56, height: 56, fontSize: 24 }}
                    value={code[i] || ''}
                    maxLength={1}
                    onChange={(e) => handleChange(i, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(i, e)}
                    onPaste={handlePaste}
                    inputMode="numeric"
                    pattern="\d*"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                  />
                ))}
              </div>

              {errors.code && <div className="text-danger small mb-2">{errors.code}</div>}

              <div className="d-flex justify-content-center gap-3">
                <button
                  type="submit"
                  className="btn btn-primary px-4"
                  disabled={processing || !valid}
                  title={!valid ? 'Ingresa 6 dígitos' : 'Verificar'}
                >
                  {processing ? 'Verificando…' : 'Verificar'}
                </button>
                <Link className="btn btn-link" href="/logout" method="post" as="button">
                  Cancelar
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div className="py-3" />
    </div>
  );
}
