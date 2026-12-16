import { expect, test } from "@playwright/test"

test("the home page shows the logo, linking home, and the exercises", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("link", { name: "laugga practice" })).toHaveAttribute("href", "/")
  await expect(page.locator(".item").first()).toBeVisible()
})
