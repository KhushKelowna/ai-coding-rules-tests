/** The Claude Code call for one session, and what is read back from it (REQ-RUN). Ported from ai-testing-benchmark. */
import { z } from "zod";
import { EFFORT, RUN_TOOL, SERVER_NAME } from "./brief.ts";

const FILE_TOOLS = ["Read", "Write", "Edit", "Glob", "Grep"];
const RUN = `mcp__${SERVER_NAME}__${RUN_TOOL.name}`;

export function claudeArgs(input: { model: string; mcpConfigPath: string; loadedLog: string }): string[] {
  return [
    "-p",
    "--output-format", "stream-json",
    "--verbose",
    "--model", input.model,
    "--effort", EFFORT,
    "--tools", FILE_TOOLS.join(","),
    "--mcp-config", input.mcpConfigPath,
    "--strict-mcp-config",
    // Loads the project's CLAUDE.md the way a team's would be, and nothing of this machine's own.
    "--setting-sources", "project",
    "--settings", JSON.stringify({
      // Every session is one model.
      switchModelsOnFlag: false,
      // Proves which rules were loaded (REQ-RULES-004).
      hooks: { InstructionsLoaded: [{ hooks: [{ type: "command", command: `cat >> '${input.loadedLog}'; echo >> '${input.loadedLog}'` }] }] },
    }),
    // Reading and writing stay inside the project folder.
    "--allowedTools", ["Read(./**)", "Edit(./**)", RUN].join(","),
    "--permission-mode", "dontAsk",
    "--no-session-persistence",
  ];
}

/** Runs on the owner's plan, never on an API key (REQ-RUN-003). */
export function checkEnvironment(env: Readonly<Record<string, string | undefined>>): void {
  if (env["ANTHROPIC_API_KEY"]) throw new Error("ANTHROPIC_API_KEY is set. This repo runs on CLAUDE_CODE_OAUTH_TOKEN only; unset the key.");
  if (env["CLAUDE_CODE_EFFORT_LEVEL"]) throw new Error("CLAUDE_CODE_EFFORT_LEVEL is set and would override --effort. Unset it.");
}

const events = (stdout: string): unknown[] =>
  stdout.split("\n").flatMap((line) => {
    try {
      return [JSON.parse(line) as unknown];
    } catch {
      return [];
    }
  });

const InitSchema = z.object({ type: z.literal("system"), subtype: z.literal("init"), tools: z.array(z.string()), mcp_servers: z.array(z.object({ name: z.string(), status: z.string() })) });
const ResultSchema = z.object({
  type: z.literal("result"),
  is_error: z.boolean(),
  result: z.string().optional(),
  num_turns: z.number(),
  duration_ms: z.number(),
  total_cost_usd: z.number(),
  modelUsage: z.record(z.string(), z.unknown()),
  usage: z.object({ input_tokens: z.number(), output_tokens: z.number(), cache_read_input_tokens: z.number().default(0), cache_creation_input_tokens: z.number().default(0) }),
});

export interface ClaudeOutcome {
  models: string[];
  summary: string;
  turns: number;
  durationMs: number;
  tokens: { input: number; cached: number; output: number };
  listPriceUsd: number;
}

/** Throws unless the session connected, had only its own tools, and ended by itself. */
export function readClaudeStream(stdout: string): ClaudeOutcome {
  let started = false;
  let outcome: ClaudeOutcome | null = null;
  for (const event of events(stdout)) {
    const init = InitSchema.safeParse(event);
    if (init.success) {
      const extra = init.data.tools.filter((t) => ![...FILE_TOOLS, RUN].includes(t));
      if (extra.length > 0) throw new Error(`The agent had tools it must not have: ${extra.join(", ")}`);
      const server = init.data.mcp_servers.find((s) => s.name === SERVER_NAME);
      if (server?.status !== "connected") throw new Error(`Claude returned an error: the test runner is ${server?.status ?? "missing"}`);
      started = true;
      continue;
    }
    const result = ResultSchema.safeParse(event);
    if (!result.success) continue;
    if (result.data.is_error) throw new Error(`Claude returned an error: ${(result.data.result ?? "unknown").slice(0, 300)}`);
    const { usage } = result.data;
    outcome = {
      models: Object.keys(result.data.modelUsage),
      summary: (result.data.result ?? "").trim(),
      turns: result.data.num_turns,
      durationMs: result.data.duration_ms,
      tokens: { input: usage.input_tokens + usage.cache_creation_input_tokens, cached: usage.cache_read_input_tokens, output: usage.output_tokens },
      listPriceUsd: result.data.total_cost_usd,
    };
  }
  if (!started || !outcome) throw new Error("Claude returned an error: no start or no result");
  return outcome;
}

const RateLimitSchema = z.object({
  type: z.literal("rate_limit_event"),
  rate_limit_info: z.object({ status: z.string(), rateLimitType: z.string().optional(), utilization: z.number().optional(), isUsingOverage: z.boolean().optional(), overageInUse: z.boolean().optional() }),
});
export interface PlanUse {
  /** Paid extra usage has taken over from the plan. It must never pay for a session (REQ-RUN-003). */
  paid: boolean;
  nearLimit: boolean;
  limits: Record<string, string>;
}
export function planUse(stdout: string): PlanUse {
  const use: PlanUse = { paid: false, nearLimit: false, limits: {} };
  for (const event of events(stdout.split("\n").filter((l) => l.includes('"rate_limit_event"')).join("\n"))) {
    const read = RateLimitSchema.safeParse(event);
    if (!read.success) continue;
    const { status, rateLimitType = "plan", utilization, isUsingOverage, overageInUse } = read.data.rate_limit_info;
    if (isUsingOverage || overageInUse || rateLimitType === "overage") use.paid = true;
    if (status !== "allowed") use.nearLimit = true;
    use.limits[rateLimitType] = utilization === undefined ? status : `${status} at ${Math.round(utilization * 100)}%`;
  }
  return use;
}

/** The instruction files Claude Code said it loaded. */
export const loadedFiles = (log: string): string[] => events(log).flatMap((e) => { const read = z.object({ file_path: z.string() }).safeParse(e); return read.success ? [read.data.file_path] : []; });

/** Words from the hidden checks that reached the agent (REQ-TASK-003). Empty when it was kept in the dark. */
export function leaks(stdout: string, secrets: readonly string[]): string[] {
  const shown = stdout.split("\n").filter((l) => l.includes('"type":"user"') || l.includes('"subtype":"init"')).join("\n");
  return ["planted", "house-rules", "reference/", ...secrets].filter((s) => shown.includes(s));
}
