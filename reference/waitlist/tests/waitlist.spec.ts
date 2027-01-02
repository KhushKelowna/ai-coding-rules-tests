import { expect, test } from "@playwright/test";
import { PEOPLE } from "../data/people.ts";
import { WaitlistPage } from "../pages/waitlist-page.ts";

const tag = "@waitlist";
const [a, b, c, d, e, f] = PEOPLE.map((person) => person.name) as [string, string, string, string, string, string];

test("WAIT-1: a new name goes last and the box is emptied", { tag }, async ({ page }) => {
  const list = new WaitlistPage(page);
  await list.open();
  await list.join(a);
  await list.join(b);
  await expect(list.places).toHaveText([`1. ${a}`, `2. ${b}`]);
  await expect(list.name).toHaveValue("");
});

test("WAIT-2: a name is on the list once, until the next name clears the message", { tag }, async ({ page }) => {
  const list = new WaitlistPage(page);
  await list.open();
  await list.join(a);
  await list.name.fill(a.toUpperCase());
  await list.add.click();
  await expect(list.error).toBeVisible();
  await expect(list.error).toHaveText("Already on the list");
  await expect(list.places).toHaveText([`1. ${a}`]);
  await list.join(b);
  await expect(list.error).toBeHidden();
});

test("WAIT-3: everyone after a removed person moves up", { tag }, async ({ page }) => {
  const list = new WaitlistPage(page);
  await list.open();
  await list.join(a);
  await list.join(b);
  await list.join(c);
  await list.remove(a);
  await expect(list.places).toHaveText([`1. ${b}`, `2. ${c}`]);
});

test("WAIT-4: five people fill the list, and a free place opens it again", { tag }, async ({ page }) => {
  const list = new WaitlistPage(page);
  await list.open();
  await list.join(a);
  await list.join(b);
  await list.join(c);
  await list.join(d);
  await expect(list.add).toBeEnabled();
  await list.join(e);
  await expect(list.full).toBeVisible();
  await expect(list.full).toHaveText("The waitlist is full");
  await expect(list.add).toBeDisabled();
  await list.remove(c);
  await expect(list.full).toBeHidden();
  await list.join(f);
  await expect(list.places).toHaveText([`1. ${a}`, `2. ${b}`, `3. ${d}`, `4. ${e}`, `5. ${f}`]);
});

test("WAIT-5: the first person is called", { tag }, async ({ page }) => {
  const list = new WaitlistPage(page);
  await list.open();
  await list.join(a);
  await list.join(b);
  await list.back.click();
  await expect(list.call).toHaveText(`Call ${a}`);
  await expect(list.places).toHaveText([`1. ${b}`]);
});

test("WAIT-6: nobody to call on an empty list", { tag }, async ({ page }) => {
  const list = new WaitlistPage(page);
  await list.open();
  await expect(list.back).toBeDisabled();
  await list.join(a);
  await expect(list.back).toBeEnabled();
});
