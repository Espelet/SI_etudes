import { expect, test } from "@playwright/test";

test("le pilote central consulte les parts du portefeuille et leurs études", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  await page.getByRole("combobox", { name: "Tester le profil" }).click();
  await page
    .getByRole("option", { name: "Pilote central", exact: true })
    .click();
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  await page.getByRole("tab", { name: "Indicateur", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "État du portefeuille" }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: /Ouvert.*%/ })).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Fiabilité des prévisions" }),
  ).toBeVisible();
  await page
    .getByText("Détail — Charge et capacité par site, spécialité et mois", {
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("table", {
      name: "Charge et capacité par site, spécialité et mois",
    }),
  ).toBeVisible();
  await page.getByRole("button", { name: /En cours.*%/ }).click();
  const dialog = page.getByRole("dialog", { name: "En cours", exact: true });
  await expect(
    dialog.getByRole("table", { name: "Portefeuille d’études" }),
  ).toBeVisible();
  await dialog.getByRole("button", { name: "Revenir à la liste" }).click();
  await page
    .getByRole("button", { name: "Filtrer Nature", exact: true })
    .click();
  const choices = page.getByRole("checkbox");
  await choices.nth(0).check();
  const filtered = page.waitForResponse((r) => {
    if (!r.url().includes("/central/load-plan?")) return false;
    const value = new URL(r.url()).searchParams.get("selection");
    return value !== null && JSON.parse(value).nature?.length === 2;
  });
  await choices.nth(1).check();
  expect((await filtered).status()).toBe(200);
  await expect(choices.nth(0)).toBeChecked();
  await expect(choices.nth(1)).toBeChecked();
  await page.getByRole("button", { name: "Tous", exact: true }).click();
  await page.getByRole("button", { name: "Fermer le filtre" }).click();
  await page.getByRole("tab", { name: "Plan de charges", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Carte de chaleur mensuelle" }),
  ).toBeVisible();
});
