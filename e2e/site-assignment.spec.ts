import { expect, test } from "@playwright/test";

test("le pilote central compare des sites sans action de transfert", async ({
  page,
}) => {
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  await page.getByLabel("Tester le profil").click();
  await page.getByRole("option", { name: /Pilote central/i }).click();
  await expect(
    page.getByRole("link", { name: "Scénarios centraux" }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Simulation par site", exact: true })
    .click();
  for (const [name, index] of [
    ["Parc", 0],
    ["Priorité de l’étude", 0],
    ["Spécialité 1", 0],
    ["Spécialité 2", 1],
  ] as const) {
    await page.getByRole("combobox", { name: new RegExp(`^${name}`) }).click();
    await page.getByRole("option").nth(index).click();
  }
  await page.getByLabel(/^Charge estimée/).fill("40");
  await page.getByLabel(/^Pourcentage 1/).fill("80");
  await page.getByLabel(/^Pourcentage 2/).fill("20");
  await page
    .getByLabel(/^Date souhaitée/)
    .fill(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Comparer les sites" }).click();
  await expect(page.getByText("Après ajout du besoin").first()).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Appliquer|Transférer|Enregistrer/i }),
  ).toHaveCount(0);
  await page
    .getByRole("link", { name: "Plan de charges", exact: true })
    .click();
  await expect(
    page.getByRole("heading", {
      name: "Dépassements capacitaires par site, spécialité et mois",
    }),
  ).toBeVisible();
});
