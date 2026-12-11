import { expect, test } from "@playwright/test";

test("una ruta privada sin sesión redirige al login conservando el destino", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=%2Fdashboard/);
  await expect(page.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
});

test("el perfil también está protegido", async ({ page }) => {
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login/);
});

test("las páginas de registro y recuperación son públicas", async ({ page }) => {
  await page.goto("/register");
  await expect(page.getByRole("heading", { name: "Crear cuenta" })).toBeVisible();
  await page.goto("/forgot-password");
  await expect(page.getByRole("heading", { name: "Recuperar contraseña" })).toBeVisible();
});

test("el registro valida una contraseña débil sin llamar al backend", async ({ page }) => {
  await page.goto("/register");
  await page.getByLabel("Nombre").fill("Ana");
  await page.getByLabel("Correo").fill("ana@test.dev");
  await page.getByLabel(/Contraseña/).fill("corta");
  await page.getByRole("button", { name: "Registrarme" }).click();
  await expect(page.locator("form").getByRole("alert")).toContainText("al menos 8 caracteres");
});
