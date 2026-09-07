import { expect, test } from "@playwright/test";

test("le pilote central télécharge son export métier", async ({ page }) => {
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page.getByLabel("Tester le profil").click();
  await page.getByRole("option", { name: /Pilote central/i }).click();
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Exporter tout mon périmètre" }).click(),
  ]);
  expect(download.suggestedFilename()).toBe("export.zip");
  expect(await download.failure()).toBeNull();
});
