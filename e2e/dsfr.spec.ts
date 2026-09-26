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
  await profile(page, "Client");
  await page
    .getByRole("button", { name: "Créer une étude", exact: true })
    .click();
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
