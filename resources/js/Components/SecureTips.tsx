// resources/js/Components/SecureTips.tsx
import React from 'react';

export default function SecureTips() {
  const tips = [
    { icon: 'bi-laptop',       title: 'Instala un antivirus',           sub: 'y mantenlo actualizado.' },
    { icon: 'bi-shield-check', title: 'No compartas tu información',    sub: 'de acceso con nadie.' },
    { icon: 'bi-door-closed',  title: 'Recuerda cerrar sesión',         sub: 'al terminar de usar el sistema.' },
    { icon: 'bi-wifi',         title: 'Conéctate desde una red segura', sub: 'y verifica la URL correcta.' },
  ];

  const [i, setI] = React.useState(0);

  const next = React.useCallback(
    () => setI((v) => (v + 1) % tips.length),
    [tips.length]
  );

  const prev = React.useCallback(
    () => setI((v) => (v - 1 + tips.length) % tips.length),
    [tips.length]
  );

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
