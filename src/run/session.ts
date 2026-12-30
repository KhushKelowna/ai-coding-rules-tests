/** Runs one agent session and checks what it left behind. */
import { spawn } from "node:child_process";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { BRIEF, request, SERVER_NAME } from "../lib/brief.ts";
import { claudeArgs, leaks, loadedFiles, planUse, readClaudeStream, type ClaudeOutcome, type PlanUse } from "../lib/claude-run.ts";
import type { Job, Session } from "../lib/session.ts";
import { storyOf } from "../lib/stories.ts";
import { checkSuite } from "./check-suite.ts";
import { changedFiles, makeProject } from "./project.ts";

const at = (path: string) => fileURLToPath(new URL(`../../${path}`, import.meta.url));

function claude(args: string[], prompt: string, cwd: string, timeoutMs: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const env = { ...process.env, CLAUDE_CODE_DISABLE_MODEL_ACCESS_FALLBACK: "1", CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1", MCP_TOOL_TIMEOUT: "300000" };
    const child = spawn(process.env["CLAUDE_BIN"] ?? "claude", args, { cwd, env, stdio: ["pipe", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => child.kill("SIGTERM"), timeoutMs);
    child.stdout.on("data", (chunk: Buffer) => {
      stdout += chunk.toString();
      // Stops at once, so nothing is billed beyond the plan.
      if (planUse(chunk.toString()).paid) child.kill("SIGTERM");
    });
    child.stderr.on("data", (chunk: Buffer) => (stderr += chunk.toString()));
    child.on("error", reject);
    child.on("close", () => {
      clearTimeout(timer);
      if (stderr.trim()) console.error(stderr.trim().slice(0, 500));
      resolve(stdout);
    });
    child.stdin.end(prompt);
  });
}

export type Ran = { use: PlanUse } & ({ session: Session } | { interrupted: string });

export async function runSession(job: Job, rules: string | null, version: string, timeoutMs = 30 * 60_000): Promise<Ran> {
  const story = storyOf(job.story);
  const startedAt = new Date().toISOString();
  const [dir, logs] = await Promise.all([makeProject(rules), mkdtemp(join(tmpdir(), "run-"))]);
  try {
    const paths = { mcp: join(logs, "mcp.json"), loaded: join(logs, "loaded.jsonl"), runs: join(logs, "runs.log") };
    const server = { type: "stdio", command: at("node_modules/.bin/tsx"), args: [at("src/run/mcp-server.ts")], env: { PROJECT_DIR: dir, RUN_LOG: paths.runs } };
    await writeFile(paths.mcp, JSON.stringify({ mcpServers: { [SERVER_NAME]: server } }));
    const stdout = await claude(claudeArgs({ model: job.model, mcpConfigPath: paths.mcp, loadedLog: paths.loaded }), request(story), dir, timeoutMs);
    const use = planUse(stdout);
    if (use.paid) return { use, interrupted: "paid extra usage had started" };

    let outcome: ClaudeOutcome = { models: [job.model], summary: "", turns: 0, durationMs: 0, tokens: { input: 0, cached: 0, output: 0 }, listPriceUsd: 0 };
    try {
      outcome = readClaudeStream(stdout);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      // Out of the agent's hands, so it is run again (REQ-RUN-004).
      if (/^Claude returned an error/.test(message)) return { use, interrupted: message };
      throw cause;
    }
    if (outcome.models.some((m) => m !== job.model)) throw new Error(`${job.model} was asked for, but ${outcome.models.join(" and ")} took part`);
    const leaked = leaks(stdout, story.bugs.map((b) => b.what));
    if (leaked.length > 0) throw new Error(`The agent was shown ${leaked.join(", ")}`);
    const read = async (path: string) => readFile(path, "utf8").catch(() => "");
    const loaded = loadedFiles(await read(paths.loaded));
    const expected = rules === null ? [] : [join(await realpath(dir), "CLAUDE.md")];
    if (JSON.stringify(loaded) !== JSON.stringify(expected)) throw new Error(`Claude Code loaded ${JSON.stringify(loaded)}, not ${JSON.stringify(expected)}`);

    const files = await changedFiles(dir);
    const verdict = await checkSuite(story, files);
    const { models: _models, ...numbers } = outcome;
    return { use, session: { ...job, startedAt, brief: BRIEF, claudeCode: version, ...numbers, testRuns: (await read(paths.runs)).split("\n").filter(Boolean).length, files, verdict } };
  } finally {
    await Promise.all([dir, logs].map((d) => rm(d, { recursive: true, force: true })));
  }
}
