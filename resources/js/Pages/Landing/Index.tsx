import { Head, Link, usePage } from "@inertiajs/react";
import { useEffect, useState } from "react";
import { Shield, Settings, BarChart } from "lucide-react";

export default function Landing() {
    const [showRegisterModal, setShowRegisterModal] = useState(false);

    // === TOAST ===
    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const { props } = usePage();
    const flash: any = props.flash || {};

    useEffect(() => {
        if (flash.success) {
            setToastMessage(flash.success);

            setTimeout(() => {
                setToastMessage(null);
            }, 3000);
        }
    }, [flash]);


    // === ANIMACIONES ===
    useEffect(() => {
        const elements = document.querySelectorAll(".fade-in, .slide-up, .zoom-in");
        const observer = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add("visible");
                    }
                });
            },
            { threshold: 0.2 }
        );

        elements.forEach((el) => observer.observe(el));
    }, []);

    return (
        <>
            {/* === TOAST SUCCESS === */}
            {toastMessage && (
                <div className="toast-success">
                    {toastMessage}
                </div>
            )}

            <Head title="CiberPyme — Evaluación de Ciberseguridad" />

            {/* NAVBAR */}
            <nav className="nav-landing sticky fade-in">
                <div className="nav-brand">
                    <img src="/images/logo.png" alt="CiberPyme" />
                    <span>CiberPyme</span>
                </div>

                <Link href="/login" className="btn-primary-outline">
                    Ingresar
                </Link>
            </nav>

            {/* HERO */}
            <header className="hero parallax fade-in">
                <div className="hero-content">
                    <h1>
                        Evalúa la Ciberseguridad
                        <br />
                        de tu Empresa en Minutos
                    </h1>

                    <p>
                        Identifica riesgos, conoce tu nivel de madurez y obtén
                        recomendaciones claras para fortalecer la seguridad de tu negocio.
                    </p>

                    <button
                        className="btn-primary"
                        onClick={() => setShowRegisterModal(true)}
                    >
                        Comenzar Ahora
                    </button>
                </div>
            </header>

            {/* FEATURES */}
            <section className="features-section slide-up">
                <div className="feature slide-up">
                    <div className="icon">
                        <Settings />
                    </div>
                    <h3>Rápido y Simple</h3>
                    <p>Interfaz moderna y fácil de usar.</p>
                </div>

                <div className="feature slide-up">
                    <div className="icon">
                        <Shield />
                    </div>
                    <h3>Automatizado</h3>
                    <p>Análisis inteligente sin procesos manuales.</p>
                </div>

                <div className="feature slide-up">
                    <div className="icon">
                        <BarChart />
                    </div>
                    <h3>Reportes Profesionales</h3>
                    <p>Informes claros y listos para presentar.</p>
                </div>
            </section>

            {/* HOW SECTION */}
            <section className="how-section zoom-in">
                <h2>¿Cómo Funciona?</h2>

                <div className="how-steps">
                    <div className="how-step fade-in">
                        <div className="step-number">1</div>
                        <h4>Completa el formulario</h4>
                        <p>Ingresa tus datos para que nuestro equipo pueda contactarte.</p>
                    </div>

                    <div className="how-step fade-in">
                        <div className="step-number">2</div>
                        <h4>Realiza el Diagnóstico</h4>
                        <p>Contesta el cuestionario adaptado a tu empresa.</p>
                    </div>

                    <div className="how-step fade-in">
                        <div className="step-number">3</div>
                        <h4>Obtén tu Análisis</h4>
                        <p>Recibe un reporte detallado con recomendaciones impulsadas por IA.</p>
                    </div>
                </div>
            </section>

            {/* CTA FINAL */}
            <section className="cta-final fade-in">
                <h2>¿Listo para mejorar la ciberseguridad de tu empresa?</h2>
                <p>Comienza tu diagnóstico hoy mismo.</p>

                <button
                    className="btn-primary cta-button"
                    onClick={() => setShowRegisterModal(true)}
                >
                    Crear mi Diagnóstico
                </button>
            </section>

            {/* FOOTER */}
            <footer className="footer fade-in">
                © {new Date().getFullYear()} CiberPyme — Todos los derechos reservados
            </footer>

            {/* === MODAL CONTACTO === */}
            {showRegisterModal && (
                <div
                    className="ciber-modal-overlay"
                    onClick={() => setShowRegisterModal(false)}
                >
                    <div
                        className="ciber-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            className="ciber-close-btn"
                            onClick={() => setShowRegisterModal(false)}
                        >
                            ×
                        </button>

                        <h2>Solicitar Contacto</h2>
                        <p className="modal-subtext">
                            Nuestro equipo te contactará para ayudarte a iniciar tu diagnóstico.
                        </p>

                        <form method="POST" action="/contact">
                            <input type="hidden" name="_token" value={document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? ''}
 />

                            <div className="input-group">
                                <label>Nombre de la Empresa</label>
                                <input type="text" name="empresa" required />
                            </div>

                            <div className="input-group">
                                <label>Nombre del Cliente</label>
                                <input type="text" name="cliente" required />
                            </div>

                            <div className="input-group">
                                <label>Correo Electrónico</label>
                                <input type="email" name="email" required />
                            </div>

                            <div className="input-group">
                                <label>Número de Contacto</label>
                                <input type="tel" name="telefono" required />
                            </div>

                            <div className="input-group">
                                <label>Comentario (opcional)</label>
                                <textarea name="mensaje" className="textarea-contacto"></textarea>
                            </div>

                            <button className="btn-primary" type="submit">
                                Enviar Solicitud
                            </button>
                        </form>
                    </div>
                </div>
            )}

        </>
    );
}
