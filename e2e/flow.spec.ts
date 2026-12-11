import { expect, test } from "@playwright/test";

/**
 * Recorrido completo contra un entorno real (Supabase + Vercel o local con .env.local).
 * Requiere una cuenta de prueba ya verificada:
 *   E2E_EMAIL=... E2E_PASSWORD=... E2E_BASE_URL=https://supa-doc.vercel.app npx playwright test e2e/flow.spec.ts
 * Sin esas variables, el test se omite.
 */
const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

// PDF mínimo válido
const PDF = Buffer.from(
  "%PDF-1.1\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n" +
    "3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF",
);

test.describe("recorrido completo", () => {
  test.skip(!email || !password, "Define E2E_EMAIL y E2E_PASSWORD para ejecutar este recorrido");

  test("subir, listar, compartir con enlace, revocar y eliminar", async ({ page, browser }) => {
    const title = `E2E ${Date.now()}`;

    // Login
    await page.goto("/login");
    await page.getByLabel("Correo").fill(email!);
    await page.getByLabel("Contraseña").fill(password!);
    await page.getByRole("button", { name: "Entrar" }).click();
    await expect(page).toHaveURL(/\/dashboard/);

    // Subir un documento con expiración
    await page.goto("/documents/new");
    await page.getByLabel("Título").fill(title);
    await page.getByLabel("Tipo de documento").selectOption("receta");
    const in20Days = new Date(Date.now() + 20 * 86400000).toISOString().slice(0, 10);
    await page.getByLabel(/Fecha de expiración/).fill(in20Days);
    await page.getByLabel(/Archivo/).setInputFiles({ name: "e2e.pdf", mimeType: "application/pdf", buffer: PDF });
    await page.getByRole("button", { name: "Subir documento" }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 30_000 });

    // Aparece en el listado con estado "Por vencer" y se encuentra por búsqueda
    await page.getByPlaceholder("Buscar por título o etiqueta").fill(title);
    await page.getByRole("button", { name: "Filtrar" }).click();
    const row = page.getByRole("row", { name: new RegExp(title) });
    await expect(row).toContainText("Por vencer");
    await row.getByRole("link", { name: title }).click();

    // Crear un enlace público de 1 día
    await page.getByLabel(/Vigencia \(días, máx\. 30\)/).fill("1");
    await page.getByRole("button", { name: "Crear enlace público" }).click();
    const urlBox = page.locator("input[readonly]").first();
    await expect(urlBox).toHaveValue(/\/s\/[A-Za-z0-9_-]{43}$/);
    const publicUrl = await urlBox.inputValue();

    // Abrirlo sin sesión
    const anon = await browser.newContext();
    const anonPage = await anon.newPage();
    await anonPage.goto(publicUrl);
    await expect(anonPage.getByRole("heading", { name: title })).toBeVisible();

    // Revocar y comprobar que ya no está disponible
    await page.getByRole("button", { name: "Revocar" }).first().click();
    await anonPage.goto(publicUrl);
    await expect(anonPage.getByRole("heading", { name: "Enlace no disponible" })).toBeVisible();
    await anon.close();

    // Eliminar el documento
    await page.getByRole("button", { name: "Eliminar" }).click();
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  });
});
