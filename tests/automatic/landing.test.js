import { Selector, t } from "testcafe";

fixture`PB-004 — Formulario de Contacto`
    .page`http://127.0.0.1:8000/`;

// Selectores base del modal y formulario
const btnOpenModal = Selector(".btn-primary").withText(/Comenzar Ahora|Crear mi Diagnóstico/i);
const modal = Selector(".ciber-modal");
const inputEmpresa = Selector("input[name='empresa']");
const inputCliente = Selector("input[name='cliente']");
const inputEmail = Selector("input[name='email']");
const inputTelefono = Selector("input[name='telefono']");
const inputMensaje = Selector("textarea[name='mensaje']");
const btnEnviar = modal.find("button.btn-primary").withText("Enviar Solicitud");
const toast = Selector(".toast-success");


// ========== 1) ENVÍO EXITOSO ==========
test("PB-004: Envío exitoso del formulario", async t => {
    await t
        .click(btnOpenModal)
        .expect(modal.visible).ok("El modal de contacto debería mostrarse")

        .typeText(inputEmpresa, "Empresa TestCafe")
        .typeText(inputCliente, "Juan Pérez")
        .typeText(inputEmail, "correo@ejemplo.com")
        .typeText(inputTelefono, "912345678")
        .typeText(inputMensaje, "Quisiera más información.")

        .click(btnEnviar)
        .wait(1500) // Permite que Inertia procese el flash.success

        .expect(toast.exists).ok("Debe aparecer toast de éxito");
});


// ========== 2) CAMPOS INCOMPLETOS ==========
test("PB-004: Validaciones de campos incompletos", async t => {
    await t
        .click(btnOpenModal)
        .expect(modal.visible).ok()

        // Solo llenamos un campo a propósito
        .typeText(inputEmpresa, "Empresa TestCafe")

        .click(btnEnviar);

    // TestCafe no detecta mensajes visuales exactos sin selector,
    // pero sí podemos validar que NO aparece el toast de éxito.
    await t.expect(toast.exists).notOk("No debe haber toast si faltan campos");
});


// ========== 3) CORREO INVÁLIDO ==========
test("PB-004: Validación de correo inválido", async t => {
    await t
        .click(btnOpenModal)
        .typeText(inputEmpresa, "Empresa TestCafe")
        .typeText(inputCliente, "Juan Pérez")
        .typeText(inputEmail, "correo-invalido")
        .typeText(inputTelefono, "912345678")

        .click(btnEnviar)
        .wait(1500);

    await t.expect(toast.exists).notOk("No debe enviarse el formulario con correo inválido");
});


// ========== 4) TOAST DE CONFIRMACIÓN ==========
test("PB-004: Toast aparece y desaparece", async t => {
    await t
        .click(btnOpenModal)
        .typeText(inputEmpresa, "Empresa TestCafe")
        .typeText(inputCliente, "Juan Pérez")
        .typeText(inputEmail, "correo@ejemplo.com")
        .typeText(inputTelefono, "912345678")

        .click(btnEnviar)
        .wait(1000); 

    await t.expect(toast.exists).ok("Toast debería aparecer");

    await t.wait(3000); 
    await t.expect(toast.exists).notOk("Toast debería desaparecer automáticamente");
});


// ========== 5) RESPONSIVIDAD ==========
test("PB-004: Vista móvil (responsiva)", async t => {
    await t.resizeWindow(375, 812); // iPhone X dimensions

    await t
        .click(btnOpenModal)
        .expect(modal.visible).ok();

    // Si el modal aparece correctamente en móvil, la prueba pasa.
});

