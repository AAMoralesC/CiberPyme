import { Head, Link, useForm, usePage } from '@inertiajs/react';
import React, { FormEvent, useMemo, useState } from 'react';
import DashboardLayout from '@/Layouts/DashboardLayout';

type Q = { id: number; title: string };
type Props = { questionnaires: Q[] };

const UPPER_RE = /[A-Z]/;
const NUMBER_RE = /\d/;
const SPECIAL_RE = /[^A-Za-z0-9]/;
const MIN_LEN = 8;

export default function CreateClient() {
  const { questionnaires } = usePage<Props>().props;

  const { data, setData, post, processing, errors, reset } = useForm({
    name: '',
    logo: null as File | null,
    address: '',
    phone: '',
    manager: '',
    email: '',
    password: '',
    questionnaire_id: '' as string | number | '',
  });

  const [preview, setPreview] = useState<string | null>(null);
  const [confirm, setConfirm] = useState('');           // 👈 repetir contraseña
  const [showPwd, setShowPwd] = useState(false);        // 👈 mostrar/ocultar
  const [showConfirm, setShowConfirm] = useState(false);

  const onLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setData('logo', file);
    setPreview(file ? URL.createObjectURL(file) : null);
  };

  // --- reglas de robustez (solo FRONT) ---
  const rules = useMemo(() => {
    const pwd = data.password || '';
    return {
      length: pwd.length >= MIN_LEN,
      upper: UPPER_RE.test(pwd),
      number: NUMBER_RE.test(pwd),
      special: SPECIAL_RE.test(pwd),
    };
  }, [data.password]);

  const score = useMemo(() => {
    return [rules.length, rules.upper, rules.number, rules.special].filter(Boolean).length;
  }, [rules]);

  const strength = useMemo(() => {
    // 0-1 Pobre, 2 Media, 3 Buena, 4 Excelente
    const width = (score / 4) * 100;
    const color =
      score <= 1 ? 'bg-danger' : score === 2 ? 'bg-warning' : 'bg-success';
    const label =
      score <= 1 ? 'Débil' : score === 2 ? 'Media' : score === 3 ? 'Fuerte' : 'Excelente';
    return { width, color, label };
  }, [score]);

  // confirmación
  const match = data.password.length > 0 && data.password === confirm;

  // permitir submit solo si todo válido
  const canSubmit = score === 4 && match && !processing;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return; // evita envío si no cumple
    post('/admin/clients', { forceFormData: true, onSuccess: () => reset('password') });
  };

  // helper UI para mostrar regla
  const Rule = ({ ok, text }: { ok: boolean; text: string }) => (
    <div className={`small d-flex align-items-center ${ok ? 'text-success' : 'text-muted'}`}>
      <i className={`bi ${ok ? 'bi-check-circle-fill' : 'bi-circle'} me-1`}></i>
      {text}
    </div>
  );

  return (
    <>
      <Head title="Nuevo Cliente" />
      <div className="container py-4">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h1 className="h4 m-0">Crear Cliente</h1>
          <Link href="/" className="btn btn-outline-secondary btn-sm">Volver</Link>
        </div>

        <div className="card shadow-sm">
          <div className="card-body">
            <form onSubmit={submit} noValidate>
              <div className="row g-3">
                {/* nombre */}
                <div className="col-md-6">
                  <label className="form-label">Nombre Empresa*</label>
                  <input
                    className={`form-control ${errors.name ? 'is-invalid' : ''}`}
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                  />
                  {errors.name && <div className="invalid-feedback">{errors.name}</div>}
                </div>

                {/* logo */}
                <div className="col-md-6">
                  <label className="form-label">Logo</label>
                  <input
                    type="file"
                    accept="image/*"
                    className={`form-control ${errors.logo ? 'is-invalid' : ''}`}
                    onChange={onLogoChange}
                  />
                  {errors.logo && <div className="invalid-feedback">{errors.logo}</div>}
                  {preview && (
                    <img src={preview} alt="preview" className="mt-2 rounded border" height={64} />
                  )}
                </div>

                {/* dirección */}
                <div className="col-md-6">
                  <label className="form-label">Dirección *</label>
                  <input
                    className={`form-control ${errors.address ? 'is-invalid' : ''}`}
                    value={data.address}
                    onChange={(e) => setData('address', e.target.value)}
                  />
                  {errors.address && <div className="invalid-feedback">{errors.address}</div>}
                </div>

                {/* teléfono */}
                <div className="col-md-6">
                  <label className="form-label">Teléfono *</label>
                  <input
                    className={`form-control ${errors.phone ? 'is-invalid' : ''}`}
                    value={data.phone}
                    onChange={(e) => setData('phone', e.target.value)}
                  />
                  {errors.phone && <div className="invalid-feedback">{errors.phone}</div>}
                </div>

                {/* responsable */}
                <div className="col-md-6">
                  <label className="form-label">Responsable *</label>
                  <input
                    className={`form-control ${errors.manager ? 'is-invalid' : ''}`}
                    value={data.manager}
                    onChange={(e) => setData('manager', e.target.value)}
                  />
                  {errors.manager && <div className="invalid-feedback">{errors.manager}</div>}
                </div>

                {/* email */}
                <div className="col-md-6">
                  <label className="form-label">Email *</label>
                  <input
                    type="email"
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                  />
                  {errors.email && <div className="invalid-feedback">{errors.email}</div>}
                </div>

                {/* contraseña + medidor */}
                <div className="col-md-6">
                  <label className="form-label">Contraseña *</label>
                  <div className="input-group">
                    <input
                      type={showPwd ? 'text' : 'password'}
                      className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                      value={data.password}
                      onChange={(e) => setData('password', e.target.value)}
                      aria-describedby="pwdHelp"
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowPwd((v) => !v)}
                      title={showPwd ? 'Ocultar' : 'Mostrar'}
                    >
                      <i className={`bi ${showPwd ? 'bi-eye-slash' : 'bi-eye'}`} />
                    </button>
                  </div>
                  {errors.password && <div className="invalid-feedback d-block">{errors.password}</div>}

                  {/* Barra de fuerza */}
                  <div className="progress mt-2" style={{ height: 6 }}>
                    <div
                      className={`progress-bar ${strength.color}`}
                      role="progressbar"
                      style={{ width: `${strength.width}%` }}
                      aria-valuenow={strength.width}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    />
                  </div>
                  <div className="small mt-1 text-muted">Fuerza: {strength.label}</div>

                  {/* Reglas */}
                  <div className="mt-2">
                    <Rule ok={rules.length} text={`Mínimo ${MIN_LEN} caracteres`} />
                    <Rule ok={rules.upper} text="Al menos 1 mayúscula" />
                    <Rule ok={rules.number} text="Al menos 1 número" />
                    <Rule ok={rules.special} text="Al menos 1 carácter especial" />
                  </div>
                </div>

                {/* repetir contraseña */}
                <div className="col-md-6">
                  <label className="form-label">Repetir contraseña *</label>
                  <div className="input-group">
                    <input
                      type={showConfirm ? 'text' : 'password'}
                      className={`form-control ${confirm && !match ? 'is-invalid' : ''}`}
                      value={confirm}
                      onChange={(e) => setConfirm(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-outline-secondary"
                      onClick={() => setShowConfirm((v) => !v)}
                      title={showConfirm ? 'Ocultar' : 'Mostrar'}
                    >
                      <i className={`bi ${showConfirm ? 'bi-eye-slash' : 'bi-eye'}`} />
                    </button>
                  </div>
                  {confirm && !match && (
                    <div className="invalid-feedback d-block">Las contraseñas no coinciden.</div>
                  )}
                </div>
              </div>

              {/* seleccionar cuestionario */}
              <div className="row mt-3">
                <div className="col-md-6">
                  <label className="form-label">Asignar cuestionario</label>
                  <select
                    className="form-select"
                    value={data.questionnaire_id}
                    onChange={(e) => setData('questionnaire_id', e.target.value)}
                  >
                    <option value="">— Selecciona un cuestionario (opcional) —</option>
                    {questionnaires.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.title}
                      </option>
                    ))}
                  </select>
                  {errors.questionnaire_id && (
                    <div className="text-danger small">{errors.questionnaire_id}</div>
                  )}
                  <div className="form-text">Solo se muestran los cuestionarios publicados.</div>
                </div>
              </div>

              <div className="d-flex gap-2 mt-4">
                <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
                  {processing ? 'Guardando…' : 'Guardar'}
                </button>
                <Link href="/" className="btn btn-outline-secondary">
                  Cancelar
                </Link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </>
  );
}

CreateClient.layout = (page: React.ReactNode) => <DashboardLayout>{page}</DashboardLayout>;
