import { Selector } from 'testcafe';

fixture('PB-001 — Registro de Usuarios')
  .page('http://127.0.0.1:8000/register'); // AJUSTA ESTA RUTA

  //REGISTRO EXITOSO
test('Registro exitoso con datos válidos', async t => {
    const nameInput = Selector('input[name="name"]');
    const emailInput = Selector('input[name="email"]');
    const passInput  = Selector('input[name="password"]');
    const passConf   = Selector('input[name="password_confirmation"]');
    const submitBtn  = Selector('button[type="submit"]');

    const dashboardElement = Selector('#dashboard'); // AJUSTAR a algo que aparezca tras registrarse

    // Datos aleatorios para evitar duplicados
    const randomEmail = `cliente${Math.floor(Math.random() * 99999)}@test.com`;

    await t
        .typeText(nameInput, 'Cliente Nuevo')
        .typeText(emailInput, randomEmail)
        .typeText(passInput, 'ClaveSegura123')
        .typeText(passConf, 'ClaveSegura123')
        .click(submitBtn)
        .expect(dashboardElement.exists).ok('No se redirigió correctamente después del registro');
});

//REGISTRO FALLIDO - EMAIL YA REGISTRADO
test('Correo duplicado muestra mensaje de error', async t => {
    const emailDuplicado = 'admin@ejemplo.com'; // AJUSTAR a un correo existente en tu BD

    const nameInput = Selector('input[name="name"]');
    const emailInput = Selector('input[name="email"]');
    const passInput  = Selector('input[name="password"]');
    const passConf   = Selector('input[name="password_confirmation"]');
    const submitBtn  = Selector('button[type="submit"]');

    const errorAlert = Selector('.alert-danger, .text-red-600'); // Ajusta según tu UI

    await t
        .typeText(nameInput, 'Repetido')
        .typeText(emailInput, emailDuplicado)
        .typeText(passInput, 'ClaveSegura123')
        .typeText(passConf, 'ClaveSegura123')
        .click(submitBtn)
        .expect(errorAlert.innerText)
        .contains('El correo ya está registrado');
});
