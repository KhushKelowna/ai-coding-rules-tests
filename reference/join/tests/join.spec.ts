import { expect, test } from "@playwright/test";
import { PEOPLE } from "../data/people.ts";
import { JoinPage, type Member } from "../pages/join-page.ts";

const tag = "@join";
const member = PEOPLE[0] as Member;

test("JOIN-1: 2 characters are enough for a name", { tag }, async ({ page }) => {
  const join = new JoinPage(page);
  await join.open();
  await join.join({ ...member, name: "Jo" });
  await expect(join.welcome).toHaveText("Welcome, Jo");
});

test("JOIN-1: 41 characters are too many for a name", { tag }, async ({ page }) => {
  const join = new JoinPage(page);
  await join.open();
  await join.join({ ...member, name: "x".repeat(41) });
  await expect(join.nameError).toBeVisible();
  await expect(join.nameError).toHaveText("Enter 2 to 40 characters");
  await join.join({ ...member, name: "x".repeat(40) });
  await expect(join.welcome).toBeVisible();
});

test("JOIN-2: an email needs a dot after the @", { tag }, async ({ page }) => {
  const join = new JoinPage(page);
  await join.open();
  await join.join({ ...member, email: "someone@example" });
  await expect(join.emailError).toBeVisible();
  await expect(join.emailError).toHaveText("Enter an email address");
});

test("JOIN-3: a wrong postal code is refused", { tag }, async ({ page }) => {
  const join = new JoinPage(page);
  await join.open();
  await join.join({ ...member, postalCode: "12345" });
  await expect(join.postalError).toBeVisible();
  await expect(join.postalError).toHaveText("Enter a postal code like V1Y 4N7");
});

test("JOIN-4: the rules have to be accepted", { tag }, async ({ page }) => {
  const join = new JoinPage(page);
  await join.open();
  await join.fill(member);
  await join.submit.click();
  await expect(join.rulesError).toBeVisible();
  await expect(join.rulesError).toHaveText("Accept the rules to join");
  await expect(join.nameError).toBeHidden();
});

test("JOIN-5: every problem is shown at once, and goes when it is fixed", { tag }, async ({ page }) => {
  const join = new JoinPage(page);
  await join.open();
  await join.submit.click();
  await expect(join.nameError).toBeVisible();
  await expect(join.emailError).toBeVisible();
  await expect(join.postalError).toBeVisible();
  await expect(join.rulesError).toBeVisible();
  await join.fill(member);
  await join.submit.click();
  await expect(join.nameError).toBeHidden();
  await expect(join.emailError).toBeHidden();
  await expect(join.postalError).toBeHidden();
  await expect(join.rulesError).toBeVisible();
});

test("JOIN-6: the card has the postal code in capitals with a space", { tag }, async ({ page }) => {
  const join = new JoinPage(page);
  await join.open();
  await join.join({ ...member, postalCode: member.postalCode.replace(" ", "").toLowerCase() });
  await expect(join.welcome).toHaveText(`Welcome, ${member.name}`);
  await expect(join.postal).toHaveText(member.postalCode);
});
