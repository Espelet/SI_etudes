import { expect, test, type Page } from "@playwright/test";

async function profile(page: Page, name: string) {
  await page.getByRole("combobox", { name: "Tester le profil" }).click();
  await page.getByRole("option", { name, exact: true }).click();
}

test("le DSFR est local et commun aux espaces, avec navigation mobile au clavier", async ({
  page,
}) => {
  test.setTimeout(90000);
  const failures: string[] = [];
  const externalAssets: string[] = [];
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("request", (request) => {
    if (
      ["font", "image", "stylesheet", "script"].includes(
        request.resourceType(),
      ) &&
      !new URL(request.url()).hostname.match(
        /^(localhost|127\.0\.0\.1|identity-test)$/,
      )
    )
      externalAssets.push(request.url());
  });
  await page.goto("/");
  await expect(page.getByRole("banner")).toHaveClass("fr-header");
  await expect(page.getByRole("contentinfo")).toHaveClass("fr-footer");
  await expect(page.getByRole("main")).toHaveCount(1);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Aller au contenu" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check("16px Marianne"))).toBe(
    true,
  );
  await page.screenshot({
    path: "/tmp/si-dsfr-artifacts/accueil.png",
    fullPage: true,
  });
  await page.getByRole("link", { name: "Accéder à mon espace" }).click();
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await expect(
    page.getByRole("navigation", { name: "Administration", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Utilisateurs", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  const administration = page.getByRole("navigation", {
    name: "Administration",
    exact: true,
  });
  expect(
    await administration.locator(":scope > ul > li").count(),
  ).toBeLessThanOrEqual(8);
  const organization = administration.getByRole("button", {
    name: "Organisation du travail",
  });
  await organization.focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(
    administration.getByRole("link", { name: "Plan de charges" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(organization).toBeFocused();
  await expect(organization).toHaveAttribute("aria-expanded", "false");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Navigation de l’espace" }).click();
  await organization.click();
  await administration
    .getByRole("link", { name: "Équipe et capacités" })
    .click();
  await expect(administration).toBeHidden();
  await page.setViewportSize({ width: 1280, height: 900 });
  await profile(page, "Client");
  await page
    .getByRole("button", { name: "Créer une étude", exact: true })
    .click();
  await expect(
    page.getByRole("region", { name: "Après la création de l’étude" }),
  ).toBeVisible();
  await expect(page.getByLabel("Intitulé", { exact: false })).toBeVisible();
  await expect(page.getByRole("combobox", { name: /^Parc/ })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Créer une étude", exact: true }),
  ).toHaveAttribute("aria-current", "page");
  await page.screenshot({
    path: "/tmp/si-dsfr-artifacts/creation-client.png",
    fullPage: true,
  });
  await profile(page, "Pilote central");
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  await expect(
    page.getByRole("table", { name: "Portefeuille d’études" }),
  ).toBeVisible();
  await page.screenshot({
    path: "/tmp/si-dsfr-artifacts/portefeuille.png",
    fullPage: true,
  });
  await page.getByRole("tab", { name: "Plan de charges", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Filtrer Échéance des études" }),
  ).toBeVisible();
  await page.screenshot({
    path: "/tmp/si-dsfr-artifacts/plan.png",
    fullPage: true,
  });
  const cell = page
    .getByRole("table", { name: "Carte de chaleur mensuelle" })
    .getByRole("button")
    .first();
  await cell.focus();
  await page.context().setOffline(true);
  await cell.click();
  const chart = page.getByRole("img", { name: /Histogramme mensuel/ });
  await expect(chart).toBeVisible();
  const monthButtons = page
    .getByRole("group", { name: "Choisir le mois du graphique" })
    .getByRole("button");
  if ((await monthButtons.count()) > 1) {
    await page.locator(".si-chart-month-hit").nth(1).click();
    await expect(monthButtons.nth(1)).toHaveAttribute("aria-pressed", "true");
    await monthButtons.first().focus();
    await page.keyboard.press("Enter");
    await expect(monthButtons.first()).toHaveAttribute("aria-pressed", "true");
  }

  await page
    .getByRole("link", { name: "Consulter les valeurs du graphique" })
    .click();
  await expect(page.locator(".si-chart-alternative")).toBeFocused();
  await expect(chart).toHaveAttribute(
    "aria-describedby",
    (await page.locator(".si-chart-alternative").getAttribute("id"))!,
  );
  await page.screenshot({
    path: "/tmp/si-dsfr-artifacts/graphique-dsfr.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "Fermer le graphique" }).click();
  await expect(cell).toBeFocused();
  await page.context().setOffline(false);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(
    page.getByRole("navigation", { name: "Pilotage central", exact: true }),
  ).toBeHidden();
  await page.getByRole("button", { name: "Navigation de l’espace" }).click();
  await expect(
    page.getByRole("navigation", { name: "Pilotage central", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("link", { name: "Créer une étude", exact: true })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Pilotage central", exact: true }),
  ).toBeHidden();
  await expect(page.getByLabel("Intitulé", { exact: false })).toBeVisible();
  await page.screenshot({
    path: "/tmp/si-dsfr-artifacts/mobile.png",
    fullPage: true,
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth + 1,
    ),
  ).toBe(true);
  expect(externalAssets).toEqual([]);
  expect(failures).toEqual([]);
});
