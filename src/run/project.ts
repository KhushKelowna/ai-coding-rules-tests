/** The agent's project folder, and running its tests in it. */
import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readdir, readFile, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";

const root = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
/** Repo path to text. */
export type Files = Record<string, string>;

/** A fresh copy of the project, with the rules in place and any files the agent wrote before. */
export async function makeProject(rules: string | null, files: Files = {}): Promise<string> {
  const dir = await mkdtemp(join(tmpdir(), "tool-library-"));
  await cp(root("project"), dir, { recursive: true });
  await symlink(root("node_modules"), join(dir, "node_modules"));
  if (rules !== null) await writeFile(join(dir, "CLAUDE.md"), rules);
  for (const [path, text] of Object.entries(files)) {
    if (path.startsWith("/") || path.split("/").includes("..")) throw new Error(`Bad path ${path}`);
    await mkdir(dirname(join(dir, path)), { recursive: true });
    await writeFile(join(dir, path), text);
  }
  return dir;
}

async function readAll(dir: string): Promise<Files> {
  const files: Files = {};
  for (const entry of await readdir(dir, { recursive: true, withFileTypes: true })) {
    const path = join(entry.parentPath, entry.name);
    const name = relative(dir, path);
    if (!entry.isFile() || /^(node_modules|test-results|playwright-report|\.claude)(\/|$)/.test(name) || name === "CLAUDE.md" || name.endsWith(".gitkeep")) continue;
    files[name] = await readFile(path, "utf8");
  }
  return files;
}

/** Every file the agent added or changed. */
export async function changedFiles(dir: string): Promise<Files> {
  const [now, before] = await Promise.all([readAll(dir), readAll(root("project"))]);
  return Object.fromEntries(Object.entries(now).filter(([name, text]) => before[name] !== text).sort(([a], [b]) => a.localeCompare(b)));
}

const ReportSchema = z.object({
  suites: z.array(z.unknown()),
  errors: z.array(z.object({ message: z.string().optional() })).default([]),
});
interface Suite {
  title: string;
  file?: string | undefined;
  specs?: { title: string; line: number; tests: { projectName: string; status: string }[] }[] | undefined;
  suites?: Suite[] | undefined;
}
const SuiteSchema: z.ZodType<Suite> = z.lazy(() =>
  z.object({
    title: z.string(),
    file: z.string().optional(),
    specs: z.array(z.object({ title: z.string(), line: z.number(), tests: z.array(z.object({ projectName: z.string(), status: z.string() })) })).optional(),
    suites: z.array(SuiteSchema).optional(),
  }),
);
/** For each copy, each test (file, line and title) and whether it passed. */
export type Outcome = Record<string, Record<string, boolean>>;

export function readReport(json: string): { outcome: Outcome; errors: string[] } {
  const report = ReportSchema.parse(JSON.parse(json));
  const outcome: Outcome = {};
  const walk = (suite: Suite, path: string) => {
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests) {
        if (test.status === "skipped") continue;
        (outcome[test.projectName] ??= {})[`${path}:${spec.line} ${spec.title}`] = test.status === "expected";
      }
    }
    for (const inner of suite.suites ?? []) walk(inner, path);
  };
  for (const suite of report.suites.map((s) => SuiteSchema.parse(s))) walk(suite, suite.file ?? suite.title);
  return { outcome, errors: report.errors.map((e) => e.message ?? "unknown error") };
}

/** The test process gets none of this machine's secrets. */
const cleanEnv = (extra: Record<string, string>) => ({
  ...Object.fromEntries(["PATH", "HOME", "PLAYWRIGHT_BROWSERS_PATH", "LANG"].flatMap((k) => (process.env[k] ? [[k, process.env[k]]] : []))),
  CI: "1",
  FORCE_COLOR: "0",
  ...extra,
});

export function playwright(dir: string, args: string[], env: Record<string, string>, timeoutMs: number): Promise<{ stdout: string; stderr: string; stopped: boolean }> {
  return new Promise((resolve) => {
    execFile(join(dir, "node_modules/.bin/playwright"), ["test", ...args], { cwd: dir, env: cleanEnv(env), timeout: timeoutMs, maxBuffer: 64_000_000 }, (error, stdout, stderr) =>
      resolve({ stdout, stderr, stopped: error?.killed ?? false }));
  });
}
