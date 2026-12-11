import { expect, test } from "@playwright/test";

test("la landing muestra el título principal", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});
