import { expect, test, type Page } from "@playwright/test";

async function profile(page: Page, name: string) {
  await page.getByRole("combobox", { name: "Tester le profil" }).click();
  await page.getByRole("option", { name, exact: true }).click();
}

test("les contrats DSFR relient les champs, les tableaux, les onglets et le focus des modales", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.goto("/administration");
  await page.getByRole("button", { name: "Se connecter", exact: true }).click();
  await page
    .getByRole("button", { name: "Préparer les données de test" })
    .click();
  await expect(page.getByText(/Données de démonstration prêtes/)).toBeVisible();
  await page
    .getByRole("button", { name: "Créer un utilisateur", exact: true })
    .click();
  const active = page.getByRole("checkbox", { name: "Compte actif" });
  await expect(active).toBeChecked();
  await active.focus();
  await page.keyboard.press("Space");
  await expect(active).not.toBeChecked();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Annuler", exact: true }).click();
  const users = page.getByRole("table", { name: "Utilisateurs", exact: true });
  await expect(users.locator("caption")).toHaveText("Utilisateurs");
  await page.getByRole("link", { name: "Historique", exact: true }).click();
  const opener = page
    .getByRole("button", { name: "Consulter", exact: true })
    .first();
  await opener.click();
  const modal = page.getByRole("dialog", { name: "Détail de la modification" });
  await expect(modal).toHaveClass(/fr-modal--opened/);
  await expect(
    modal.getByRole("button", { name: "Fermer", exact: true }),
  ).toBeVisible();
  await expect
    .poll(() =>
      modal.evaluate((element) => element.contains(document.activeElement)),
    )
    .toBe(true);
  // A single interactive control: Tab and Shift+Tab must remain inside the modal.
  for (const key of ["Tab", "Tab", "Shift+Tab"]) {
    await page.keyboard.press(key);
    await expect
      .poll(() =>
        modal.evaluate((element) => element.contains(document.activeElement)),
      )
      .toBe(true);
  }
  await page.screenshot({
    path: "/tmp/si-dsfr-artifacts/contrat-modale.png",
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  await expect(modal).toHaveCount(0);
  await expect(opener).toBeFocused();

  await profile(page, "Client");
  await page
    .getByRole("button", { name: "Créer une étude", exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Nature de l’étude" }),
  ).toHaveClass(/fr-select/);
  await expect(page.getByRole("textbox", { name: "Intitulé" })).toHaveClass(
    /fr-input/,
  );
  await expect(
    page.getByRole("textbox", { name: "Description" }),
  ).toHaveJSProperty("tagName", "TEXTAREA");
  await expect(
    page.getByRole("textbox", { name: "Intitulé" }),
  ).toHaveAccessibleDescription("Champ obligatoire.");
  await expect(
    page.getByRole("button", { name: "Créer l’étude", exact: true }),
  ).toHaveClass(/fr-btn/);

  await profile(page, "Pilote central");
  await page.getByRole("link", { name: "Pilotage", exact: true }).click();
  const first = page.getByRole("tab", { name: "Portefeuilles d’études" });
  const second = page.getByRole("tab", {
    name: "Plan de charges",
    exact: true,
  });
  await first.focus();
  await page.keyboard.press("ArrowRight");
  await expect(second).toBeFocused();
  await expect(first).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  const panel = page.getByRole("tabpanel", {
    name: "Plan de charges",
    exact: true,
  });
  await expect(panel).toBeVisible();
  await expect(second).toHaveAttribute(
    "aria-controls",
    (await panel.getAttribute("id"))!,
  );
  const now = new Date();
  const month = (offset: number) => {
    const date = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
  };
  await panel.getByLabel("Premier mois", { exact: true }).fill(month(1));
  await panel.getByLabel("Dernier mois", { exact: true }).fill(month(2));
  await panel.getByRole("button", { name: "Afficher ces mois" }).click();
  await first.click();
  await expect(
    page
      .getByRole("table", { name: "Portefeuille d’études" })
      .locator("caption"),
  ).toBeVisible();
  const filter = page.getByRole("button", {
    name: "Filtrer Statut",
    exact: true,
  });
  await filter.click();
  const filterPanel = page.getByRole("dialog", {
    name: "Filtre Statut",
    exact: true,
  });
  await expect(
    page.getByRole("button", {
      name: "Filtrer Statut",
      exact: true,
      includeHidden: true,
    }),
  ).toHaveAttribute("aria-controls", (await filterPanel.getAttribute("id"))!);
  await page.keyboard.press("Escape");
  await expect(filter).toBeFocused();
  await second.click();
  await expect(
    panel.getByText(`Fenêtre affichée : ${month(1)} → ${month(2)}`),
  ).toBeVisible();
  await profile(page, "Super Client");
  const portfolio = page.getByRole("tab", { name: "Portefeuille d’études" });
  await portfolio.focus();
  await page.keyboard.press("End");
  const calendar = page.getByRole("tab", { name: "Échéancier mensuel" });
  await expect(calendar).toBeFocused();
  await expect(portfolio).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("tabpanel", { name: "Échéancier mensuel" }),
  ).toBeVisible();
  await expect(
    page
      .getByRole("table", { name: "Échéancier des clients" })
      .locator("caption"),
  ).toBeVisible();
});
