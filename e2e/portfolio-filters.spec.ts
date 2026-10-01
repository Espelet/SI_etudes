import { expect, test, type Page } from "@playwright/test";
async function select(page: Page, label: string, option: string) {
  const field = page.getByRole("combobox", {
    name: new RegExp(`^${label}(?: |$)`),
  });
  if (await field.evaluate((element) => element.tagName === "SELECT")) {
    await field.selectOption({ label: option });
  } else {
    await field.click();
    await page.getByRole("option", { name: option, exact: true }).click();
  }
}
test("les critères restent liés au portefeuille et la fenêtre mensuelle est indépendante", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  await select(page, "Tester le profil", "Client");
  const table = page.getByRole("table", { name: "Portefeuille d’études" });
  await expect(table).toBeVisible();
  await expect(
    table.getByRole("columnheader", { name: /Alertes/ }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Filtrer Priorité", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Filtrer Statut", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Filtrer Échéance", exact: true })
    .click();
  await select(page, "Date à filtrer", "Date souhaitée");
  await select(page, "Condition temporelle", "Une année");
  await page.getByLabel("Année", { exact: true }).fill("1999");
  await page.getByRole("button", { name: "Appliquer", exact: true }).click();
  await page.getByRole("button", { name: "Fermer le filtre" }).click();
  await expect(
    table.getByText("Aucune étude ne correspond aux filtres."),
  ).toBeVisible();
  await page
    .getByRole("button", {
      name: "Réinitialiser les filtres et le tri du tableau",
    })
    .click();
  await expect(
    table.getByText("Aucune étude ne correspond aux filtres."),
  ).toHaveCount(0);
  await select(page, "Tester le profil", "Pilote central");
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  await expect(page).toHaveURL(/\/administration\/pilotage$/);
  await page.getByRole("tab", { name: "Plan de charges", exact: true }).click();
  await page
    .getByRole("button", { name: "Filtrer Échéance des études" })
    .click();
  await select(page, "Date à filtrer", "Date souhaitée");
  await select(page, "Condition temporelle", "Une année");
  await page.getByLabel("Année", { exact: true }).fill("2000");
  const response = page.waitForResponse(
    (r) =>
      r.url().includes("/central/load-plan?") &&
      r.url().includes("due_after=2000-01-01"),
  );
  await page.getByRole("button", { name: "Appliquer", exact: true }).click();
  expect((await response).status()).toBe(200);
  await page.getByRole("button", { name: "Fermer le filtre" }).click();
  const now = new Date();
  const month = (n: number) => {
    const d = new Date(now.getFullYear(), now.getMonth() + n, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  await page.getByLabel("Premier mois", { exact: true }).fill(month(1));
  await page.getByLabel("Dernier mois", { exact: true }).fill(month(2));
  await page.getByRole("button", { name: "Afficher ces mois" }).click();
  await expect(page.getByLabel("Premier mois", { exact: true })).toHaveValue(
    month(1),
  );
  await expect(page.getByLabel("Dernier mois", { exact: true })).toHaveValue(
    month(2),
  );
  await expect(
    page.getByText("Échéance (souhaitée) : Une année 2000", { exact: true }),
  ).toBeVisible();
});
