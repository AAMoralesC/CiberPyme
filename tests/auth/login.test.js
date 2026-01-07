import { Selector } from 'testcafe';

fixture('PB-001 — Inicio de Sesión')
  .page('http://127.0.0.1:8000/login');

//LOGIN EXITOSO
test('Inicio de sesión exitoso', async t => {
    await t
        .typeText(emailInput, 'admin@ejemplo.com') // AJUSTAR
        .typeText(passInput, 'password-admin')     // AJUSTAR
        .click(loginBtn)
        .expect(userMenu.exists)
        .ok('El usuario no logró ingresar con credenciales correctas');
});



//LOGIN FALLIDO - CREDENCIALES INCORRECTAS
test('Credenciales incorrectas muestran error', async t => {
    await t
        .typeText(emailInput, 'mal@correo.cl')
        .typeText(passInput, 'incorrecta')
        .click(loginBtn)
        .expect(errorMsg.exists)
        .ok('No apareció mensaje de error para credenciales inválidas');
});

