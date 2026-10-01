import { expect, test } from "@playwright/test";

test("le Super Client consulte plusieurs organismes et prépare une revue externe", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  await page.getByRole("combobox", { name: "Tester le profil" }).click();
  await page.getByRole("option", { name: "Super Client", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Suivi transversal des clients" }),
  ).toBeVisible();
  const table = page.getByRole("table", { name: "Portefeuille d’études" });
  await expect(table).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Créer une étude/ }),
  ).toHaveCount(0);
  await expect(
    table.getByRole("button", { name: "Filtrer Organisme", exact: true }),
  ).toBeVisible();
  await expect(
    table.getByRole("button", { name: "Filtrer Charge (h)", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "Synthèse des besoins" }).click();
  await expect(page.getByText(/études actives · 5 organismes/)).toBeVisible();
  await page
    .getByRole("button", { name: /Atelier Mobilité Nord — fictif :/ })
    .click();
  await expect(
    table.getByText("Centre Maintenance Ouest — fictif", { exact: true }),
  ).toHaveCount(0);
  const exported = page.waitForEvent("download");
  await page.getByRole("button", { name: /Exporter la vue CSV/ }).click();
  expect((await exported).suggestedFilename()).toBe("portefeuille-externe.csv");
  await table.getByRole("checkbox").first().check();
  await page.getByRole("button", { name: "Préparer la revue (1)" }).click();
  const review = page.getByRole("main", {
    name: "Revue des études clients",
  });
  await expect(
    review.getByText("1 études sélectionnées", { exact: true }),
  ).toBeVisible();
  await expect(
    review.getByRole("button", { name: "Imprimer / PDF" }),
  ).toBeVisible();
  await expect(review).toHaveCSS("opacity", "1");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(
    page.getByRole("heading", {
      name: "Revue des études clients",
      exact: true,
    }),
  ).toBeFocused();
  const studyOpener = review
    .getByRole("table", { name: "Études de la revue" })
    .locator("tbody .si-study-link")
    .first();
  await studyOpener.click();
  const sheet = page.getByRole("main", { name: "Fiche de revue", exact: true });
  await expect(sheet).toBeVisible();
  await expect(page.getByRole("main")).toHaveCount(1);
  await expect(
    page.getByRole("heading", { name: "Fiche de revue", exact: true }),
  ).toBeFocused();
  await sheet.getByRole("button", { name: "Revenir à la revue" }).click();
  await expect(studyOpener).toBeFocused();
  await expect(
    review.getByText("1 études sélectionnées", { exact: true }),
  ).toBeVisible();

  await page.screenshot({
    path: "/tmp/review-artifacts/revue.png",
    fullPage: true,
    animations: "disabled",
  });
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#super-client-review")).toBeVisible();
  const pdf = await page.pdf({
    preferCSSPageSize: true,
    path: "/tmp/review-artifacts/revue.pdf",
  });
  expect(
    (pdf.toString("latin1").match(/\/Type \/Page\b/g) ?? []).length,
  ).toBeGreaterThanOrEqual(2);
  expect(pdf.length).toBeGreaterThan(1000);
  await page.emulateMedia({ media: "screen" });
  await review.getByRole("button", { name: "Fermer la revue" }).click();
  await page.getByRole("tab", { name: "Échéancier mensuel" }).click();
  await expect(
    page.getByRole("table", { name: "Échéancier des clients" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Sans échéance communiquée/ }).click();
  await expect(table).toBeVisible();
});
