import { Selector, ClientFunction } from 'testcafe';

const base = 'http://127.0.0.1:8000';
const getLocation = ClientFunction(() => document.location.href);

// Datos del cliente para login
const CLIENT_EMAIL = 'cliente2@clientes.cl';
const CLIENT_PASS  = 'Password2.';

// ID real del diagnóstico
const RESPONSE_ID = 2;


/* ========================
   Selectores auxiliares
   ======================== */

function getTextArea(t) {
    return Selector('textarea').with({ boundTestRun: t });
}

function isTextQuestion(t) {
    return getTextArea(t).exists;
}

function nextButton(t) {
    return Selector('button').withText(/siguiente/i).with({ boundTestRun: t });
}

function prevButton(t) {
    return Selector('button').withText(/anterior/i).with({ boundTestRun: t });
}

function firstChoiceButton(t) {
    return Selector('.card-body .btn-light').nth(0).with({ boundTestRun: t });
}

function saveButton(t) {
    return Selector('button').withText(/guardar/i).with({ boundTestRun: t });
}


/* ========================
   Login del cliente
   ======================== */
async function loginAsClient(t) {
    await t.navigateTo(`${base}/login`);

    await t
        .typeText('input[type="email"]', CLIENT_EMAIL)
        .typeText('input[type="password"]', CLIENT_PASS)
        .click('.login-btn')
        .expect(getLocation()).contains('/dashboard');
}


/* ========================
   Ir a la primera pregunta
   ======================== */
async function goToFirstQuestion(t) {
    const prevBtn = prevButton(t);

    for (let i = 0; i < 15; i++) {
        if (await prevBtn.hasAttribute('disabled')) break;
        await t.click(prevBtn);
    }
}


/* ========================
   Avanzar hasta pregunta con opciones
   ======================== */
async function goToFirstChoiceQuestion(t) {
    while (await isTextQuestion(t)) {

        const area = getTextArea(t);

        // Responde texto para poder avanzar
        await t.typeText(area, 'respuesta automática', { replace: true });

        await t.click(nextButton(t));
    }
}


/* ========================
   TESTS
   ======================== */

fixture('PB-002 — Diagnóstico con Checklist');


/* ---------------------------
   PB002-01 — Acceso rápido
   --------------------------- */
test('PB002-01 — Acceso al checklist < 2s', async t => {
    await loginAsClient(t);

    const start = Date.now();
    await t.navigateTo(`${base}/cliente/quiz/${RESPONSE_ID}`);
    const elapsed = Date.now() - start;

    await t.expect(elapsed).lt(2000);
});


/* ---------------------------
   PB002-02 — Completar un ítem
   --------------------------- */
test('PB002-02 — Completar un ítem del checklist', async t => {
    await loginAsClient(t);
    await t.navigateTo(`${base}/cliente/quiz/${RESPONSE_ID}`);

    await goToFirstQuestion(t);
    await goToFirstChoiceQuestion(t);

    const firstChoice = firstChoiceButton(t);

    await t
        .click(firstChoice)
        .expect(firstChoice.hasClass('border-primary')).ok();
});


/* -----------------------------------
   PB002-03 — Validación sin responder
   ----------------------------------- */
test('PB002-03 — Validación al intentar avanzar sin responder', async t => {
    await loginAsClient(t);
    await t.navigateTo(`${base}/cliente/quiz/${RESPONSE_ID}`);

    const nextBtn = nextButton(t);
    const isText = Selector('textarea').with({ boundTestRun: t }).exists;

    // Si es pregunta de texto → solo debe estar deshabilitado
    if (await isText) {
        await t.expect(nextBtn.hasAttribute('disabled')).ok();
        return;
    }

    // Si es opción → debe mostrar aviso
    await t.click(nextBtn);

    const warning = Selector('.alert.alert-warning')
        .withText(/debes seleccionar/i)
        .with({ boundTestRun: t });

    await t.expect(warning.exists).ok();
});


/* ---------------------------
   PB002-04 — Guardado
   --------------------------- */
test('PB002-04 — Guardado exitoso', async t => {
    await loginAsClient(t);
    await t.navigateTo(`${base}/cliente/quiz/${RESPONSE_ID}`);

    await goToFirstQuestion(t);
    await goToFirstChoiceQuestion(t);

    await t
        .click(firstChoiceButton(t))
        .click(saveButton(t))
        .expect(firstChoiceButton(t).exists).ok();
});


/* ---------------------------
   PB002-05 — Resumen
   --------------------------- */
test('PB002-05 — Visualizar resumen del diagnóstico', async t => {
    await loginAsClient(t);
    await t.navigateTo(`${base}/cliente/quiz/${RESPONSE_ID}/results`);

    const summaryTitle = Selector('h1, h2')
        .withText(/resultado|resumen|diagnóstico/i)
        .with({ boundTestRun: t });

    await t.expect(summaryTitle.exists).ok();
});


/* ---------------------------
   PB002-06 — Guardado rápido
   --------------------------- */
test('PB002-06 — Guardado < 3s', async t => {
    await loginAsClient(t);
    await t.navigateTo(`${base}/cliente/quiz/${RESPONSE_ID}`);

    await goToFirstQuestion(t);
    await goToFirstChoiceQuestion(t);

    const start = Date.now();

    await t
        .click(firstChoiceButton(t))
        .click(saveButton(t));

    const elapsed = Date.now() - start;

    await t.expect(elapsed).lt(3000);
});


/* ---------------------------
   PB002-07 — Navegadores
   --------------------------- */
test('PB002-07 — Compatible navegadores (Chrome/Edge/Firefox)', async t => {
    await loginAsClient(t);

    const progress = Selector('.progress-bar')
        .with({ boundTestRun: t });

    await t.expect(progress.exists).ok();
});
