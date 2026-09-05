import { expect, test } from "@playwright/test";

test("le navigateur communique avec le backend et PostgreSQL", async ({
  page,
}) => {
  const healthResponse = page.waitForResponse((response) =>
    response.url().endsWith("/api/v1/health"),
  );
  await page.goto("/");
  expect((await healthResponse).status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "SI Études", exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("alert")).toHaveText(
    "Connexion au service établie.",
  );
});
