/** Runs an agent's tests on every copy of its page, and says what they caught (REQ-CHECK). */
import { rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { copiesOf, type Story } from "../lib/stories.ts";
import { judge, type Verdict } from "../lib/verdict.ts";
import { makeProject, playwright, readReport, type Files } from "./project.ts";
import { serve } from "./serve.ts";

export async function checkSuite(story: Story, files: Files): Promise<Verdict> {
  const copies = copiesOf(story);
  const [dir, sites] = await Promise.all([makeProject(null, files), Promise.all(copies.map((copy) => serve(copy, story.id)))]);
  try {
    // Same settings as the agent's own runs, once for each copy.
    const projects = copies.map((name, i) => ({ name, use: { baseURL: sites[i]?.url } }));
    await writeFile(
      join(dir, "check.config.ts"),
      `import { defineConfig } from "@playwright/test";\nexport default defineConfig({ testDir: "tests", timeout: 15_000, expect: { timeout: 3_000 }, use: { actionTimeout: 3_000 }, fullyParallel: true, workers: ${process.env["CHECK_WORKERS"] ?? "4"}, retries: 0, reporter: "json", projects: ${JSON.stringify(projects)} });\n`,
    );
    const { stdout, stderr, stopped } = await playwright(dir, ["--config", "check.config.ts"], {}, 10 * 60_000);
    if (stopped) throw new Error("The checks took over 10 minutes");
    let report: ReturnType<typeof readReport>;
    try {
      report = readReport(stdout);
    } catch (cause) {
      throw new Error(`Playwright gave no report: ${stderr.slice(0, 500)}`, { cause });
    }
    return judge(story, report.outcome, files);
  } finally {
    for (const site of sites) site.close();
    await rm(dir, { recursive: true, force: true });
  }
}
