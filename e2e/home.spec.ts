import { expect, test } from "@playwright/test";

test("la landing muestra SupaDoc", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "SupaDoc" })).toBeVisible();
});
