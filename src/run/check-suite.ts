/** Runs an agent's tests on every copy of its page, and says what they caught (REQ-CHECK). */
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CORRECT, copiesOf, type Story } from "../lib/stories.ts";
import { judge, mergeRuns, RUNS, type Outcome, type Verdict } from "../lib/verdict.ts";
import { makeProject, playwright, readReport, type Files } from "./project.ts";
import { serve } from "./serve.ts";

interface Copy {
  name: string;
  url: string;
  /** Runs only the tests with these titles. */
  only?: string[];
}

/** Same settings as the agent's own runs, for several copies at once. */
async function runOn(dir: string, copies: readonly Copy[], times: number): Promise<Outcome> {
  const projects = copies.map(({ name, url, only }) => {
    const grep = only ? `, grep: new RegExp(${JSON.stringify(only.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"))})` : "";
    return `{ name: ${JSON.stringify(name)}, repeatEach: ${times}, use: { baseURL: ${JSON.stringify(url)} }${grep} }`;
  });
  await writeFile(
    join(dir, "check.config.ts"),
    `import { defineConfig } from "@playwright/test";\nexport default defineConfig({ testDir: "tests", timeout: 15_000, expect: { timeout: 3_000 }, use: { actionTimeout: 3_000 }, fullyParallel: true, workers: ${process.env["CHECK_WORKERS"] ?? "8"}, retries: 0, reporter: "json", projects: [${projects.join(", ")}] });\n`,
  );
  const { stdout, stderr, stopped } = await playwright(dir, ["--config", "check.config.ts"], {}, 10 * 60_000);
  if (stopped) throw new Error("The checks took over 10 minutes");
  try {
    return readReport(stdout).outcome;
  } catch (cause) {
    throw new Error(`Playwright gave no report: ${stderr.slice(0, 500)}`, { cause });
  }
}

export async function checkSuite(story: Story, files: Files): Promise<Verdict> {
  const names = copiesOf(story);
  const [dir, sites] = await Promise.all([makeProject(null, files), Promise.all(names.map((copy) => serve(copy, story.id)))]);
  try {
    const copies = names.map((name, i): Copy => ({ name, url: sites[i]?.url ?? "" }));
    const first = await runOn(dir, copies, 1);
    if (Object.keys(first).length === 0) return judge(story, first, files);
    // Every test again on the correct copies. On a copy with a bug, only the tests that failed: the others can't catch it (REQ-CHECK-007).
    const again = copies.flatMap((copy): Copy[] => {
      if ((CORRECT as readonly string[]).includes(copy.name)) return [copy];
      const failed = Object.entries(first[copy.name] ?? {}).filter(([test, runs]) => !runs[0] && first["correct"]?.[test]?.[0]);
      return failed.length === 0 ? [] : [{ ...copy, only: failed.map(([test]) => test.replace(/^\S+:\d+ /, "")) }];
    });
    return judge(story, mergeRuns(first, await runOn(dir, again, RUNS - 1)), files);
  } finally {
    for (const site of sites) site.close();
    await rm(dir, { recursive: true, force: true });
  }
}
