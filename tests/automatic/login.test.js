import { Selector, ClientFunction } from 'testcafe';

const base = 'http://127.0.0.1:8000';

// Helper para obtener URL actual
const getLocation = ClientFunction(() => document.location.href);

fixture('PB-001 — Registro e Inicio de Sesión')
    .page(base);

// ================================
// 1) NAVEGACION LANDING A LOGIN
// ================================
test('PB001-01 — Navegación Landing → Login', async t => {

    const btnIngresar = Selector('.btn-primary-outline').withText('Ingresar');

    await t
        .click(btnIngresar)
        .expect(getLocation()).contains('/login');
});

// ================================
// 2) LOGIN EXITOSO
// ================================
test('PB001-02 — Login exitoso como admin', async t => {
    await t.navigateTo(`${base}/login`);

    await t
        .typeText('input[type="email"]', 'andres@ciberpyme.cl')
        .typeText('input[type="password"]', 'Password2.')
        .click('.login-btn')
        .expect(getLocation()).contains('/dashboard', { timeout: 5000 });
});

// ================================
// 3) LOGIN INVÁLIDO
// ================================
test('PB001-03 — Login inválido', async t => {
    await t.navigateTo(`${base}/login`);

    await t
        .typeText('input[type="email"]', 'noexiste@correo.com')
        .typeText('input[type="password"]', '12345678')
        .click('.login-btn');

    const errorMsg = Selector('.invalid-msg');

    await t.expect(errorMsg.exists).ok();
});


test('PB001-04 — Error por correo duplicado al crear cliente', async t => {

    // Login admin
    await t.navigateTo(`${base}/login`);

    await t
        .typeText('input[type="email"]', 'andres@ciberpyme.cl')

        .click('.login-btn')
        .expect(getLocation()).contains('/dashboard');

    // Ir al formulario
    await t.navigateTo(`${base}/admin/clients/create`);

    // Selectores estables por label
    const nameInput     = Selector('label').withText('Nombre Empresa').parent().find('input');
    const addressInput  = Selector('label').withText('Dirección').parent().find('input');
    const phoneInput    = Selector('label').withText('Teléfono').parent().find('input');
    const managerInput  = Selector('label').withText('Responsable').parent().find('input');
    const emailInput    = Selector('label').withText('Email').parent().find('input');

    // Password fields
    const pwdInput = Selector('label')
        .withText('Contraseña')
        .sibling('.input-group')
        .find('input');

    const confirmInput = Selector('label')
        .withText('Repetir contraseña')
        .sibling('.input-group')
        .find('input');

    const submitBtn = Selector('button.btn-primary');

    // Orden correcto (evita popup)
    await t
        .typeText(nameInput, 'Empresa X')
        .typeText(addressInput, 'Calle 123')
        .typeText(phoneInput, '99999999')
        .typeText(managerInput, 'Juan Cliente')
        .typeText(emailInput, 'andres@ciberpyme.cl')  // correo duplicado
        .typeText(pwdInput, 'Password2.')
        .typeText(confirmInput, 'Password2.')
        .click(submitBtn);

    const duplicated = Selector('.invalid-feedback')
        .withText(/correo.*registrado/i);

    await t.expect(duplicated.exists).ok();
});

// ================================
// 4) EXPIRACIÓN DE SESIÓN
// ================================     
test('PB001-05 — Tiempo de respuesta < 2s', async t => {
    const start = Date.now();

    await t.navigateTo(`${base}/login`);

    const elapsed = Date.now() - start;

    await t.expect(elapsed).lt(2000);
});


// ================================
// 5) RESPONSIVIDAD
// ================================
test('PB001-06 — Responsividad', async t => {

    await t.navigateTo(`${base}/login`);

    const sizes = [
        { w: 1440, h: 900 }, // desktop
        { w: 768, h: 1024 }, // tablet
        { w: 375, h: 812 },  // mobile
    ];

    for (const s of sizes) {
        await t.resizeWindow(s.w, s.h);
        await t.expect(Selector('.login-card').exists).ok();
    }
});
