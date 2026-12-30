import { expect, test } from "@playwright/test";
import { TOOLS } from "../data/tools.ts";
import { SearchPage } from "../pages/search-page.ts";

const tag = "@search";
const names = TOOLS.map((tool) => tool.name);
const measuring = TOOLS.filter((tool) => tool.category === "Measuring").map((tool) => tool.name);

test("SEARCH-1: lists every tool in catalogue order", { tag }, async ({ page }) => {
  const search = new SearchPage(page);
  await search.open();
  await expect(search.results).toHaveText(names);
});

test("SEARCH-2: finds text inside a name, whatever the case and the spaces around it", { tag }, async ({ page }) => {
  const search = new SearchPage(page);
  await search.open();
  await search.text.fill("  LEVEL ");
  await expect(search.results).toHaveText(names.filter((name) => name.includes("Level")));
});

test("SEARCH-3: a tool has to match both text and category", { tag }, async ({ page }) => {
  const search = new SearchPage(page);
  await search.open();
  await search.category.selectOption("Measuring");
  await expect(search.results).toHaveText(measuring);
  await search.text.fill("tape");
  await expect(search.results).toHaveText(measuring.filter((name) => name.startsWith("Tape")));
});

test("SEARCH-4: counts one tool and several", { tag }, async ({ page }) => {
  const search = new SearchPage(page);
  await search.open();
  await expect(search.count).toHaveText("12 tools");
  await search.text.fill("jig");
  await expect(search.count).toHaveText("1 tool");
});

test("SEARCH-5: the empty message comes and goes", { tag }, async ({ page }) => {
  const search = new SearchPage(page);
  await search.open();
  await expect(search.empty).toBeHidden();
  await search.text.fill("submarine");
  await expect(search.empty).toBeVisible();
  await expect(search.empty).toHaveText("No tools found");
  await search.text.fill("saw");
  await expect(search.empty).toBeHidden();
});

test("SEARCH-6: clear starts over", { tag }, async ({ page }) => {
  const search = new SearchPage(page);
  await search.open();
  await search.category.selectOption("Garden");
  await search.text.fill("rake");
  await expect(search.results).toHaveCount(1);
  await search.clear.click();
  await expect(search.results).toHaveText(names);
  await expect(search.text).toHaveValue("");
  await expect(search.category).toHaveValue("All");
});
