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

test("le Client dépose sans site puis le central oriente la même étude", async ({
  page,
}) => {
  test.setTimeout(60000);
  const title = `Réparation Client ${Date.now()}`;
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Utilisateurs", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  await select(page, "Tester le profil", "Client");
  await expect(
    page.getByRole("heading", { name: /Portefeuille d’études/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Créer une étude" }).click();
  const dialog = page.locator("form");
  await dialog.getByLabel("Intitulé", { exact: false }).fill(title);
  await select(page, "Nature de l’étude", "ETO");
  await dialog
    .getByLabel("Description")
    .fill("Réparer le composant automobile.");
  await select(page, "Parc", "Parc synthétique");
  const priority = dialog.getByRole("combobox", {
    name: "Priorité de l’étude",
  });
  const priorityValue = await priority
    .locator("option")
    .filter({ hasText: /^P[0-9]/ })
    .first()
    .getAttribute("value");
  await priority.selectOption(priorityValue!);
  await dialog.getByLabel("Code budgétaire").fill("CLIENT-TEST");
  await dialog.getByLabel("Bénéficiaire").fill("Atelier fictif");
  await dialog.getByLabel("Contact technique").fill("Camille Client");
  await dialog.getByLabel("Date de fin souhaitée").fill("2028-12-01");
  await expect(dialog.getByLabel("Site")).toHaveCount(0);
  await dialog.getByRole("button", { name: "Créer l’étude" }).click();

  await expect(page.getByText(title, { exact: true })).toBeVisible();
  await expect(
    page.getByText("Non communiquée", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Fermer la fiche", exact: true })
    .click();
  await select(page, "Tester le profil", "Pilote central");
  await expect(page.getByRole("link", { name: "Demandes Client" })).toHaveCount(
    0,
  );
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  await expect(page).toHaveURL(/\/administration\/pilotage$/);
  await page.getByRole("button", { name: new RegExp(title) }).click();
  await page
    .getByRole("button", { name: "Valider l’étude", exact: true })
    .click();
  await select(page, "Site destinataire", "Site de démonstration");
  await expect(
    page.getByRole("button", { name: "Confirmer la validation" }),
  ).toBeVisible();
  await select(page, "Nature de l’étude", "ETO");
  await page.getByRole("button", { name: "Confirmer la validation" }).click();
  await expect(
    page.getByText("Statut : À planifier", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Fermer la fiche", exact: true })
    .click();
  await select(page, "Tester le profil", "Client");
  await expect(
    page.getByRole("button", { name: new RegExp(title) }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: "Demandes Client" })).toHaveCount(
    0,
  );
});
