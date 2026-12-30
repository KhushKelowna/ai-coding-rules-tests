import { expect, test } from "@playwright/test";
import { LateFeePage } from "../pages/late-fee-page.ts";

const tag = "@late-fee";
const wrong = "Enter a whole number from 0 to 365";

test("FEE-1: 2 days late are free", { tag }, async ({ page }) => {
  const fee = new LateFeePage(page);
  await fee.open();
  await fee.workOut("2", "Large");
  await expect(fee.amount).toHaveText("$0.00");
});

test("FEE-2: each further day is charged by size", { tag }, async ({ page }) => {
  const fee = new LateFeePage(page);
  await fee.open();
  await fee.workOut("3", "Small");
  await expect(fee.amount).toHaveText("$0.50");
  await fee.workOut("5", "Large");
  await expect(fee.amount).toHaveText("$6.00");
});

test("FEE-3: a small tool costs at most $20.00", { tag }, async ({ page }) => {
  const fee = new LateFeePage(page);
  await fee.open();
  await fee.workOut("41", "Small");
  await expect(fee.amount).toHaveText("$19.50");
  await fee.workOut("43", "Small");
  await expect(fee.amount).toHaveText("$20.00");
});

test("FEE-3: a large tool costs at most $20.00", { tag }, async ({ page }) => {
  const fee = new LateFeePage(page);
  await fee.open();
  await fee.workOut("13", "Large");
  await expect(fee.amount).toHaveText("$20.00");
});

test("FEE-4: volunteers pay half of the limited fee", { tag }, async ({ page }) => {
  const fee = new LateFeePage(page);
  await fee.open();
  await fee.workOut("30", "Large", true);
  await expect(fee.amount).toHaveText("$10.00");
});

test("FEE-5: 365 is the last number that is taken", { tag }, async ({ page }) => {
  const fee = new LateFeePage(page);
  await fee.open();
  await fee.workOut("365");
  await expect(fee.amount).toHaveText("$20.00");
  await fee.workOut("366");
  await expect(fee.error).toBeVisible();
  await expect(fee.error).toHaveText(wrong);
  await expect(fee.amount).toBeHidden();
});

test("FEE-6: shows dollars and cents", { tag }, async ({ page }) => {
  const fee = new LateFeePage(page);
  await fee.open();
  await fee.workOut("9");
  await expect(fee.amount).toHaveText("$3.50");
});
