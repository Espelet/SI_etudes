import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";

async function select(page: Page, label: string, option: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: option, exact: true }).click();
}

test("le pilote central administre les utilisateurs, les parcs et consulte la trace", async ({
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
  await page
    .getByRole("combobox", { name: "Compétences", exact: true })
    .click();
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
    page.getByRole("combobox", { name: "Section", exact: true }),
  ).toHaveText(section);
  await expect(
    page.getByRole("combobox", { name: "Compétences", exact: true }),
  ).toHaveText(skill);
  await select(page, "Profil", "Chef de section");
  await page.getByLabel("Compte actif").uncheck();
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
});
