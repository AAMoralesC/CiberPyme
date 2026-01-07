import { Selector, ClientFunction } from 'testcafe';

fixture('PB-001 — Expiración de Sesión')
  .page('http://127.0.0.1:8000/login');

//EXPIRACIÓN DE SESIÓN TRAS INACTIVIDAD SIMULADA
test('Expiración de sesión tras inactividad simulada', async t => {
    const emailInput = Selector('input[name="email"]');
    const passInput  = Selector('input[name="password"]');
    const submitBtn  = Selector('button[type="submit"]');

    await t
        .typeText(emailInput, 'admin@ejemplo.com') // AJUSTAR
        .typeText(passInput, 'password-admin')     // AJUSTAR
        .click(submitBtn);

    // Simular paso del tiempo en localStorage (Laravel usa cookie)
    const expireSession = ClientFunction(() => {
        document.cookie.split(";").forEach(cookie => {
            if (cookie.trim().startsWith("laravel_session")) {
                const expired = cookie.split("=")[0] + "=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;";
                document.cookie = expired;
            }
        });
    });

    await expireSession();

    await t.navigateTo('http://127.0.0.1:8000/dashboard');

    const loginPage = Selector('form'); // Ajustar
    await t.expect(loginPage.exists).ok('El sistema no redirigió al login después de expirar sesión');
});
