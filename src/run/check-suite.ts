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

/**
 * Browsers at once. A busy machine makes good tests fail, so a verdict comes from runs with a processor to spare for each browser
 * on CI's 4 processors. The first round on the copies with a bug may be crowded: only what fails there is run again.
 */
const QUIET = 2;
const CROWDED = 4;

/** Same settings as the agent's own runs, for several copies at once. */
async function runOn(dir: string, copies: readonly Copy[], times: number, workers: number): Promise<Outcome> {
  const projects = copies.map(({ name, url, only }) => {
    const grep = only ? `, grep: new RegExp(${JSON.stringify(only.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|"))})` : "";
    return `{ name: ${JSON.stringify(name)}, repeatEach: ${times}, use: { baseURL: ${JSON.stringify(url)} }${grep} }`;
  });
  await writeFile(
    join(dir, "check.config.ts"),
    `import { defineConfig } from "@playwright/test";\nexport default defineConfig({ testDir: "tests", timeout: 15_000, expect: { timeout: 3_000 }, use: { actionTimeout: 3_000 }, fullyParallel: true, workers: ${workers}, retries: 0, reporter: "json", projects: [${projects.join(", ")}] });\n`,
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
    const isCorrect = (copy: Copy) => (CORRECT as readonly string[]).includes(copy.name);
    const correct = await runOn(dir, copies.filter(isCorrect), RUNS, QUIET);
    const good = Object.entries(correct["correct"] ?? {}).filter(([, runs]) => runs.every(Boolean)).map(([test]) => test);
    if (good.length === 0) return judge(story, correct, files);
    const titles = (tests: readonly string[]) => tests.map((test) => test.replace(/^\S+:\d+ /, ""));
    const bugs = copies.filter((copy) => !isCorrect(copy));
    const first = await runOn(dir, bugs.map((copy) => ({ ...copy, only: titles(good) })), 1, CROWDED);
    // Tests that pass on a copy with a bug can't catch it, so only those that failed run again (REQ-CHECK-007).
    const again = bugs.flatMap((copy): Copy[] => {
      const failed = good.filter((test) => first[copy.name]?.[test]?.[0] === false);
      return failed.length === 0 ? [] : [{ ...copy, only: titles(failed) }];
    });
    const rest = again.length === 0 ? {} : await runOn(dir, again, RUNS - 1, QUIET);
    return judge(story, { ...correct, ...mergeRuns(first, rest) }, files);
  } finally {
    for (const site of sites) site.close();
    await rm(dir, { recursive: true, force: true });
  }
}
