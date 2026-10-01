import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function select(page: Page, label: string, option: string) {
  await page
    .getByRole("combobox", { name: new RegExp(`^${label}(?: |$)`) })
    .click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("l’administrateur gère les utilisateurs, les parcs et consulte la trace", async ({
  page,
}) => {
  const suffix = Date.now().toString();
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Utilisateurs", exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Référentiels et parcs" }).click();

  async function createReference(
    resource: string,
    code: string,
    label: string,
    parent?: [string, string],
    priority?: "P0" | "P1" | "P2",
  ) {
    await select(page, "Référentiel", resource);
    await page.getByRole("button", { name: "Créer", exact: true }).click();
    await page.getByLabel("Code", { exact: true }).fill(`${code}_${suffix}`);
    await page.getByLabel("Libellé", { exact: true }).fill(label);
    if (parent) await select(page, ...parent);
    if (priority !== undefined) await select(page, "Priorité", priority);
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("cell", { name: label, exact: true }),
    ).toBeVisible();
  }
  const site = `Site ${suffix}`,
    section = `Section ${suffix}`,
    skill = `Compétence ${suffix}`;
  await createReference("Sites", "SITE", site);
  await createReference("Sections", "SECTION", section, ["Site", site]);
  await createReference("Compétences", "COMP", skill);
  const park = `Parc ${suffix}`;
  await createReference("Parcs", "PARC", park, undefined, "P1");
  await page
    .getByRole("button", { name: `Modifier ${park}`, exact: true })
    .click();
  await select(page, "Priorité", "P0");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("row").filter({ hasText: park })).toContainText(
    "P0",
  );

  await page.getByRole("link", { name: "Utilisateurs", exact: true }).click();
  await page
    .getByRole("button", { name: "Créer un utilisateur", exact: true })
    .click();
  await page.getByLabel("Nom complet").fill(`Responsable ${suffix}`);
  await page
    .getByLabel("Adresse électronique", { exact: true })
    .fill(`rp-${suffix}@example.test`);
  await page
    .getByLabel("Identifiant de connexion", { exact: true })
    .fill(`rp-${suffix}`);
  await select(page, "Profil", "Responsable de projet");
  await select(page, "Site", site);
  await select(page, "Section", section);
  await page.getByRole("combobox", { name: /^Compétences(?: |$)/ }).click();
  await page.getByRole("option", { name: skill, exact: true }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("row").filter({ hasText: `Responsable ${suffix}` }),
  ).toContainText("Responsable de projet");
  await page
    .getByRole("button", {
      name: `Modifier Responsable ${suffix}`,
      exact: true,
    })
    .click();
  await expect(
    page.getByRole("combobox", { name: /^Section(?: |$)/ }),
  ).toHaveText(section);
  await expect(
    page.getByRole("combobox", { name: /^Compétences(?: |$)/ }),
  ).toHaveText(skill);
  await select(page, "Profil", "Pilote local");
  await page.getByRole("checkbox", { name: "Compte actif" }).focus();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("checkbox", { name: "Compte actif" }),
  ).not.toBeChecked();
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("row").filter({ hasText: `Responsable ${suffix}` }),
  ).toContainText("Désactivé");
  await page.getByRole("link", { name: "Historique", exact: true }).click();
  await select(page, "Filtrer par objet", "Parcs");
  const row = page
    .getByRole("row")
    .filter({ hasText: park })
    .filter({ hasText: "Modification" });
  await row.getByRole("button", { name: "Consulter" }).click();
  await expect(page.getByRole("dialog")).toContainText("Priorité");
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Organisation du travail" }).click();
  await page.getByRole("link", { name: "Plan de charges" }).click();
  await expect(
    page.getByRole("heading", { name: "Plan de charges", exact: true }),
  ).toBeVisible();
  await expect(page.getByLabel("Début de consultation")).toHaveCount(0);
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  await page.getByLabel("Début de consultation").fill("2200-01-01");
  await page.getByLabel("Fin de consultation").fill("2200-01-31");
  // La période de consultation ne filtre plus l’échéance des études :
  // le portefeuille conserve ses propres filtres de colonnes.
  await expect(page.getByLabel("Début de consultation")).toHaveValue(
    "2200-01-01",
  );
  await expect(page.getByLabel("Fin de consultation")).toHaveValue(
    "2200-01-31",
  );
  await expect(
    page.getByRole("table", { name: "Portefeuille d’études" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Organisation du travail" }).click();
  await page.getByRole("link", { name: "Équipe et capacités" }).click();
  await page
    .getByLabel("Rechercher une personne")
    .fill(`Responsable ${suffix}`);
  await page
    .getByLabel(new RegExp(`^Plafond journalier de Responsable ${suffix}`))
    .fill("8");
  const profileSaved = page.waitForResponse(
    (response) =>
      response.url().includes("/planning/team/") &&
      response.request().method() === "PUT",
  );
  await page
    .getByRole("button", { name: "Enregistrer le profil capacitaire" })
    .click();
  expect((await profileSaved).status()).toBe(200);
  await page
    .getByLabel(new RegExp(`^Mois de Responsable ${suffix}`))
    .fill("2027-02");
  await page.getByLabel(/^Disponibilité mensuelle/).fill("50");
  const monthSaved = page.waitForResponse(
    (response) =>
      response.url().includes("/months/2027-02-01") &&
      response.request().method() === "PUT",
  );
  await page.getByRole("button", { name: "Enregistrer le mois" }).click();
  expect((await monthSaved).status()).toBe(200);
  await page.reload();
  await page
    .getByLabel("Rechercher une personne")
    .fill(`Responsable ${suffix}`);
  await expect(
    page.getByLabel(new RegExp(`^Plafond journalier de Responsable ${suffix}`)),
  ).toHaveValue("8.00");
  await page
    .getByLabel(new RegExp(`^Mois de Responsable ${suffix}`))
    .fill("2027-02");
  await expect(page.getByLabel(/^Disponibilité mensuelle/)).toHaveValue(
    "50.00",
  );
});
