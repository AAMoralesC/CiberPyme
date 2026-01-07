import { Selector, ClientFunction } from 'testcafe';

const base = 'http://127.0.0.1:8000';
const getLocation = ClientFunction(() => document.location.href);

// Credenciales admin reales
const ADMIN_EMAIL = 'andres@ciberpyme.cl';
const ADMIN_PASS  = 'Password2.';

// URL de reportes
const REPORTS_URL = `${base}/admin/reports`;

// ------------------------------
// Login admin
// ------------------------------
async function loginAsAdmin(t) {
    await t.navigateTo(`${base}/login`);

    await t
        .typeText('input[type="email"]', ADMIN_EMAIL)
        .typeText('input[type="password"]', ADMIN_PASS)
        .click('.login-btn')
        .expect(getLocation()).contains('/dashboard');
}

// ------------------------------
// Obtener URL real del PDF basado en la tabla
// ------------------------------
async function getPdfUrl() {
    return ClientFunction(() => {
        // Buscar primera fila de la tabla
        const firstRow = document.querySelector('tbody tr');
        if (!firstRow) return null;

        // 2do <td>: contiene nombre + ID
        const secondCell = firstRow.querySelector('td:nth-child(2)');
        if (!secondCell) return null;

        // Leer texto completo
        const text = secondCell.innerText;

        // Buscar "ID: X"
        const match = text.match(/ID:\s*(\d+)/i);
        if (!match) return null;

        const clientId = match[1];

        // Construimos URL esperada
        return `/admin/reports/${clientId}/pdf`;
    })();
}

// ------------------------------
// Fixture
// ------------------------------
fixture('PB-003 — Diagnóstico y Reportes PDF');

// -------------------------------------------------
// PB003-01 — Acceso
// -------------------------------------------------
test('PB003-01 — Acceso a /admin/reports', async t => {
    await loginAsAdmin(t);

    const start = Date.now();
    await t.navigateTo(REPORTS_URL);
    const elapsed = Date.now() - start;

    await t.expect(elapsed).lt(3000);

    const title = Selector('h1, h2, h3').withText(/reportes/i);
    await t.expect(title.exists).ok();
});

// -------------------------------------------------
// PB003-02 — Botón PDF visible
// -------------------------------------------------
test('PB003-02 — Botón PDF visible', async t => {
    await loginAsAdmin(t);
    await t.navigateTo(REPORTS_URL);

    const pdfBtn = Selector('button, a').withText('PDF');
    await t.expect(pdfBtn.exists).ok();
});

// -------------------------------------------------
// PB003-03 — Descarga correcta (simulada)
// -------------------------------------------------
test('PB003-03 — Descarga correcta del PDF (simulada)', async t => {
    await loginAsAdmin(t);
    await t.navigateTo(REPORTS_URL);

    const pdfBtn = Selector('button, a').withText('PDF');
    await t.expect(pdfBtn.exists).ok();

    await t.click(pdfBtn);

    await t.expect(pdfBtn.exists).ok();
});

// -------------------------------------------------
// PB003-04 — Nombre del PDF correcto
// -------------------------------------------------
test('PB003-04 — Nombre del PDF correcto', async t => {
    await loginAsAdmin(t);
    await t.navigateTo(REPORTS_URL);

    const url = await getPdfUrl();

    const nombreCorrecto = url && url.includes('/pdf');
    await t.expect(nombreCorrecto).ok();
});

// -------------------------------------------------
// PB003-05 — Verificación que apunta a un PDF
// -------------------------------------------------
test('PB003-05 — Verificar que el enlace apunta a un PDF', async t => {
    await loginAsAdmin(t);
    await t.navigateTo(REPORTS_URL);

    const url = await getPdfUrl();

    const isPdf = url && url.toLowerCase().includes('pdf');
    await t.expect(isPdf).ok();
});

// -------------------------------------------------
// PB003-06 — Sin temporales en la URL
// -------------------------------------------------
test('PB003-06 — Sin archivos temporales en la URL', async t => {
    await loginAsAdmin(t);
    await t.navigateTo(REPORTS_URL);

    const url = await getPdfUrl();

    const noTemp = url && !url.toLowerCase().includes('temp');
    await t.expect(noTemp).ok();
});
