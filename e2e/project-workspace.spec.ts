import { expect, test } from "@playwright/test";

test("le RP prépare sa grille hebdomadaire et retrouve ses études", async ({
  page,
}) => {
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  await page.getByLabel("Tester le profil").click();
  await page
    .getByRole("option", { name: "Responsable de projet", exact: true })
    .click();
  await expect(page.getByRole("tab", { name: "Mon pointage" })).toHaveAttribute(
    "aria-selected",
    "true",
  );
  await page.getByRole("button", { name: "Semaine précédente" }).click();
  await page.getByRole("tab", { name: "Mes études" }).click();
  await page
    .getByRole("button", { name: /^Pointer / })
    .first()
    .click();
  const table = page.getByRole("table", { name: "Pointage hebdomadaire" });
  await expect(table).toBeVisible();
  await expect(table.getByRole("columnheader")).toHaveCount(7);
  await table.locator("input:not([disabled])").first().fill("0,25");
  await expect(page.getByRole("status")).toContainText(
    "Modifications non enregistrées",
  );
  await expect(
    table.getByRole("row", { name: /Total journalier/ }),
  ).toBeVisible();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Annuler les modifications" }).click();
  await page.getByRole("tab", { name: "Mon activité" }).click();
  await expect(page.getByLabel("Mois consulté")).toBeVisible();
  await expect(
    page.getByRole("table", { name: "Historique des pointages" }),
  ).toBeVisible();
});
