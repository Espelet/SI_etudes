import { expect, test } from "@playwright/test";

test("le pilote central ne voit pas les documents ni leur historique", async ({
  page,
}) => {
  await page.goto("/administration");
  const identity = page.waitForRequest((r) =>
    r.url().endsWith("/api/v1/users/me"),
  );
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  const headers = {
    Authorization: (await identity).headers()["authorization"],
  };
  await expect(
    page.getByRole("heading", { name: "Utilisateurs", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Documents", exact: true }),
  ).toHaveCount(0);
  await page.goto("/administration/documents");
  await expect(page.getByText("Accès documentaire non autorisé")).toBeVisible();
  const audit = await page.request.get(
    "/api/v1/audit-logs?resource=study-documents",
    { headers },
  );
  expect(audit.status()).toBe(403);
});

test("l’admin teste le circuit documentaire en changeant de profil", async ({
  page,
}) => {
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  let studyLabel = "";
  async function role(name: string) {
    await page.getByLabel("Tester le profil").click();
    await page.getByRole("option", { name, exact: true }).click();
    await page.getByRole("link", { name: "Documents", exact: true }).click();
    await page.getByLabel("Étude", { exact: true }).click();
    if (!studyLabel)
      studyLabel = (await page.getByRole("option").nth(1).textContent())!;
    await page.getByRole("option", { name: studyLabel, exact: true }).click();
  }
  await role("Responsable de projet");
  await page
    .getByRole("button", { name: "Réserver un numéro documentaire" })
    .click();
  await page.getByLabel("Type documentaire").click();
  await page
    .getByRole("option", { name: "Gamme opératoire", exact: true })
    .click();
  await page.getByLabel("Titre du document").fill("Gamme de recette");
  await page.getByLabel("Objet et périmètre").fill("Contrôle fictif");
  await page.getByRole("button", { name: "Confirmer", exact: true }).click();
  await page
    .getByRole("button", { name: "Soumettre à validation", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Confirmer la décision" }).click();
  await expect(
    page.getByText(/Attente du chef de section/).last(),
  ).toBeVisible();
  await role("Chef de section");
  await page
    .getByRole("button", { name: "Valider", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Confirmer la décision" }).click();
  await expect(page.getByText(/Attente du pilote local/).last()).toBeVisible();
  await role("Pilote local");
  await expect(
    page.getByRole("button", { name: "Réserver un numéro documentaire" }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Valider", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Confirmer la décision" }).click();
  await expect(
    page.getByText("État : VALIDE", { exact: true }).last(),
  ).toBeVisible();
  await role("Responsable de projet");
  await page
    .getByRole("button", { name: "Diffuser", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "Confirmer la décision" }).click();
  await expect(
    page.getByText("État : DIFFUSE", { exact: true }).last(),
  ).toBeVisible();
  await page.locator("summary").last().click();
  const downloaded = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Télécharger PDF v1", exact: true })
    .last()
    .click();
  expect((await downloaded).suggestedFilename()).toMatch(/DOC-\d+-v1\.pdf$/);
});

test("l’admin emprunte le profil pilote central sans administration ni documents", async ({
  page,
}) => {
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page.getByLabel("Tester le profil").click();
  await page
    .getByRole("option", { name: "Pilote central", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Pilotage central", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Utilisateurs", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("link", { name: "Documents", exact: true }),
  ).toHaveCount(0);
  // The central plan now belongs to the Pilotage tabs, not the ADMIN work menu.
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  await page.getByRole("tab", { name: "Plan de charges", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Carte de chaleur mensuelle" }),
  ).toBeVisible();
});
