import { expect, test } from "@playwright/test";

test("le pilote central compare des sites sans action de transfert", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  // Préparer deux spécialités sans dépendre de l’ordre des autres tests.
  const suffix = Date.now().toString();
  await page.getByRole("link", { name: "Référentiels et parcs" }).click();
  await page.getByRole("combobox", { name: /^Référentiel/ }).click();
  await page.getByRole("option", { name: "Compétences", exact: true }).click();
  const skills = [
    `Mécanique simulation ${suffix}`,
    `Électronique simulation ${suffix}`,
  ];
  for (const [index, label] of skills.entries()) {
    await page.getByRole("button", { name: "Créer", exact: true }).click();
    await page
      .getByLabel("Code", { exact: true })
      .fill(`SIM_${suffix}_${index}`);
    await page.getByLabel("Libellé", { exact: true }).fill(label);
    await page
      .getByRole("button", { name: "Enregistrer", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(
      page.getByRole("cell", { name: label, exact: true }),
    ).toBeVisible();
  }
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
    if (name.startsWith("Spécialité")) {
      await page
        .getByRole("option", { name: skills[index], exact: true })
        .click();
    } else {
      await page.getByRole("option").nth(index).click();
    }
  }
  await page.getByLabel(/^Charge estimée/).fill("40");
  await page.getByLabel(/^Pourcentage 1/).fill("80");
  await page.getByLabel(/^Pourcentage 2/).fill("20");
  await page
    .getByLabel(/^Date souhaitée/)
    .fill(new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10));
  await page.getByRole("button", { name: "Comparer les sites" }).click();
  await expect(
    page.getByRole("heading", { name: "Comparaison des sites", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Appliquer|Transférer|Enregistrer/i }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "Trajectoires mensuelles" }).click();
  const trajectory = page.getByRole("figure").first();
  await expect(trajectory).toBeVisible();
  await trajectory
    .getByRole("link", { name: "Consulter les valeurs du graphique" })
    .click();
  await expect(trajectory.getByRole("region")).toBeFocused();
  await expect(trajectory.getByRole("table")).toBeVisible();
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  await page.getByRole("tab", { name: "Plan de charges", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Plan de charges", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Filtrer Échéance des études" }),
  ).toBeVisible();
});
