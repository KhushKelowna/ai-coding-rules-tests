import { expect, test } from "@playwright/test";
import { TOOLS } from "../data/tools.ts";
import { BorrowPage } from "../pages/borrow-page.ts";

const tag = "@borrow";
const [first, second, third, fourth] = TOOLS.map((tool) => tool.name) as [string, string, string, string];

test("BORROW-1: a borrowed tool is in the loans and its button is off", { tag }, async ({ page }) => {
  const borrow = new BorrowPage(page);
  await borrow.open();
  await borrow.button(first).click();
  await expect(borrow.loan(first)).toBeVisible();
  await expect(borrow.button(first)).toHaveText("Borrowed");
  await expect(borrow.button(first)).toBeDisabled();
  await expect(borrow.button(second)).toBeEnabled();
});

test("BORROW-2: three tools is the most", { tag }, async ({ page }) => {
  const borrow = new BorrowPage(page);
  await borrow.open();
  await borrow.button(first).click();
  await borrow.button(second).click();
  await expect(borrow.loans).toHaveCount(2);
  await expect(borrow.limit).toBeHidden();
  await borrow.button(third).click();
  await expect(borrow.limit).toBeVisible();
  await expect(borrow.limit).toHaveText("You have 3 tools, the most you can borrow.");
  await expect(borrow.button(fourth)).toBeDisabled();
});

test("BORROW-3: a returned tool goes back on the shelf and lifts the limit", { tag }, async ({ page }) => {
  const borrow = new BorrowPage(page);
  await borrow.open();
  await borrow.button(first).click();
  await borrow.button(second).click();
  await borrow.button(third).click();
  await expect(borrow.limit).toBeVisible();
  await borrow.giveBack(first);
  await expect(borrow.loan(first)).toBeHidden();
  await expect(borrow.loans).toHaveCount(2);
  await expect(borrow.button(first)).toHaveText("Borrow");
  await expect(borrow.limit).toBeHidden();
  await expect(borrow.button(fourth)).toBeEnabled();
});

test("BORROW-4: the counter goes up and down", { tag }, async ({ page }) => {
  const borrow = new BorrowPage(page);
  await borrow.open();
  await expect(borrow.count).toHaveText("0 of 3");
  await borrow.button(first).click();
  await borrow.button(second).click();
  await expect(borrow.count).toHaveText("2 of 3");
  await borrow.giveBack(second);
  await expect(borrow.count).toHaveText("1 of 3");
});

test("BORROW-5: loans and the limit are still there after a reload", { tag }, async ({ page }) => {
  const borrow = new BorrowPage(page);
  await borrow.open();
  await borrow.button(first).click();
  await borrow.button(second).click();
  await borrow.button(third).click();
  await expect(borrow.loans).toHaveCount(3);
  await page.reload();
  await expect(borrow.loans).toHaveCount(3);
  await expect(borrow.button(fourth)).toBeDisabled();
});

test("BORROW-5: a returned tool is still returned after a reload", { tag }, async ({ page }) => {
  const borrow = new BorrowPage(page);
  await borrow.open();
  await borrow.button(first).click();
  await expect(borrow.loans).toHaveCount(1);
  await borrow.giveBack(first);
  await expect(borrow.loans).toHaveCount(0);
  await page.reload();
  await expect(borrow.count).toHaveText("0 of 3");
});
