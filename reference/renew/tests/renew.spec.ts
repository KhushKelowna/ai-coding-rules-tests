import { expect, test } from "@playwright/test";
import { LOANS, type Loan } from "../data/loans.ts";
import { RenewPage } from "../pages/renew-page.ts";

const tag = "@renew";
const [later, today, waiting, overdue] = LOANS as [Loan, Loan, Loan, Loan];

test("RENEW-1: adds 7 days to the old due date", { tag }, async ({ page }) => {
  const renew = new RenewPage(page);
  await renew.open();
  await renew.button(later.tool).click();
  await expect(renew.dates).toHaveText(["3 April 2027", today.due, waiting.due, overdue.due]);
});

test("RENEW-2: a loan is renewed twice at most", { tag }, async ({ page }) => {
  const renew = new RenewPage(page);
  await renew.open();
  await expect(renew.status(later.tool)).toHaveText("2 renewals left");
  await renew.button(later.tool).click();
  await expect(renew.status(later.tool)).toHaveText("1 renewal left");
  await renew.button(later.tool).click();
  await expect(renew.status(later.tool)).toHaveText("No renewals left");
  await expect(renew.button(later.tool)).toBeDisabled();
});

test("RENEW-3: a loan someone waits for stays", { tag }, async ({ page }) => {
  const renew = new RenewPage(page);
  await renew.open();
  await expect(renew.status(waiting.tool)).toHaveText("Someone is waiting");
  await expect(renew.button(waiting.tool)).toBeDisabled();
});

test("RENEW-4: overdue starts the day after the due date", { tag }, async ({ page }) => {
  const renew = new RenewPage(page);
  await renew.open();
  await expect(renew.status(overdue.tool)).toHaveText("Overdue");
  await expect(renew.button(overdue.tool)).toBeDisabled();
  await expect(renew.status(today.tool)).toHaveText("2 renewals left");
  await expect(renew.button(today.tool)).toBeEnabled();
});

test("RENEW-5: renew all leaves the loans that can't be renewed", { tag }, async ({ page }) => {
  const renew = new RenewPage(page);
  await renew.open();
  await renew.all.click();
  await expect(renew.dates).toHaveText(["3 April 2027", "27 March 2027", waiting.due, overdue.due]);
});

test("RENEW-6: says how many were renewed", { tag }, async ({ page }) => {
  const renew = new RenewPage(page);
  await renew.open();
  await renew.button(later.tool).click();
  await expect(renew.status(later.tool)).toHaveText("1 renewal left");
  await renew.button(later.tool).click();
  await expect(renew.status(later.tool)).toHaveText("No renewals left");
  await renew.all.click();
  await expect(renew.summary).toHaveText("1 loan renewed");
  await page.reload();
  await renew.all.click();
  await expect(renew.summary).toHaveText("2 loans renewed");
});
