import { expect, test, type Page } from "@playwright/test"

async function choose(page: Page, label: string, option: string) {
  await page.locator(".v-field").filter({ hasText: label }).click()
  await page.getByRole("option", { name: option, exact: true }).click()
}

test.beforeEach(async ({ request }) => {
  const response = await request.post("/api/reset")
  expect(response.ok()).toBeTruthy()
})

test("submits, triages, and resolves a ticket", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByTestId("metric-total")).toHaveText("24")
  await expect(page.getByTestId("metric-open")).toHaveText("18")
  await expect(page.getByTestId("metric-resolved")).toHaveText("6")
  await expect(page.getByTestId("metric-average")).toHaveText("50 h")

  await page.getByRole("link", { name: "New request" }).click()
  await page.getByLabel("Title").fill("Playwright export failure")
  await page.getByLabel("Description").fill("The export button does nothing in this workflow.")
  await choose(page, "Category", "Bug")
  await choose(page, "Priority", "High")
  await page.getByLabel("Reporter").fill("Playwright")
  await page.getByRole("button", { name: "Submit feedback" }).click()

  await expect(page).toHaveURL(/\/tickets\/HD-025$/)
  await page.getByRole("link", { name: "Feedback" }).click()
  await page.getByRole("textbox", { name: "Search by ID or title" }).fill("HD-025")
  await page.getByRole("link", { name: "Open HD-025" }).click()
  await expect(page.getByTestId("ticket-status")).toHaveText("Submitted")

  await choose(page, "Assignee", "Alex")
  await page.getByRole("button", { name: "Move to In Review" }).click()
  await expect(page.getByTestId("ticket-status")).toHaveText("In Review")

  await page.getByRole("button", { name: "Move to In Progress" }).click()
  await expect(page.getByTestId("ticket-status")).toHaveText("In Progress")

  await page.getByRole("button", { name: "Resolve" }).click()
  await page.getByLabel("Resolution comment").fill("Corrected the export path.")
  await page.getByRole("button", { name: "Confirm resolve" }).click()
  await expect(page.getByTestId("ticket-status")).toHaveText("Resolved")
  await expect(page.getByText("Corrected the export path.")).toBeVisible()
  await expect(page.getByText("Status changed from In Progress to Resolved")).toBeVisible()

  await page.getByRole("link", { name: "Dashboard" }).click()
  await expect(page.getByTestId("metric-total")).toHaveText("25")
  await expect(page.getByTestId("metric-open")).toHaveText("18")
  await expect(page.getByTestId("metric-resolved")).toHaveText("7")
})

test("rejects feedback submitted without a title", async ({ page }) => {
  await page.goto("/feedback/new")
  await page.getByLabel("Description").fill("This request has no title.")
  await page.getByRole("button", { name: "Submit feedback" }).click()
  await expect(page.getByTestId("form-error")).toHaveText("Title is required")
  await expect(page).toHaveURL(/\/feedback\/new$/)

  await page.goto("/")
  await expect(page.getByTestId("metric-total")).toHaveText("24")
})
