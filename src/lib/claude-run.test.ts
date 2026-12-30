import { describe, expect, it } from "vitest";
import { checkEnvironment, claudeArgs, leaks, loadedFiles, planUse, readClaudeStream } from "./claude-run.ts";

const lines = (...events: object[]) => events.map((e) => JSON.stringify(e)).join("\n");
const init = (tools: string[], status = "connected") => ({ type: "system", subtype: "init", tools, mcp_servers: [{ name: "tests", status }] });
const result = { type: "result", is_error: false, result: "Done", num_turns: 2, duration_ms: 3, total_cost_usd: 0.1, modelUsage: { m: {} }, usage: { input_tokens: 1, output_tokens: 2 } };

describe("REQ-RUN: Claude Code", () => {
  it("REQ-RUN-003: refuses an API key", () => expect(() => checkEnvironment({ ANTHROPIC_API_KEY: "x" })).toThrow("unset the key"));
  it("REQ-TASK-002: loads the project's rules only, and gives no shell", () => {
    const args = claudeArgs({ model: "m", mcpConfigPath: "c", loadedLog: "/l" });
    expect(args[args.indexOf("--setting-sources") + 1]).toBe("project");
    expect(args[args.indexOf("--tools") + 1]).toBe("Read,Write,Edit,Glob,Grep");
  });
  it("reads the outcome", () => expect(readClaudeStream(lines(init(["Read"]), result))).toMatchObject({ summary: "Done", turns: 2, models: ["m"] }));
  it("throws on an extra tool, a missing runner and an error", () => {
    expect(() => readClaudeStream(lines(init(["Bash"]), result))).toThrow("must not have: Bash");
    expect(() => readClaudeStream(lines(init([], "failed"), result))).toThrow("test runner is failed");
    expect(() => readClaudeStream(lines(init([]), { ...result, is_error: true, result: "limit" }))).toThrow("Claude returned an error: limit");
    expect(() => readClaudeStream("")).toThrow("no start");
  });
  it("REQ-RUN-003: sees a near limit and paid use", () => {
    const event = (info: object) => lines({ type: "rate_limit_event", rate_limit_info: info });
    expect(planUse(event({ status: "allowed_warning", rateLimitType: "five_hour", utilization: 0.9 }))).toEqual({ paid: false, nearLimit: true, limits: { five_hour: "allowed_warning at 90%" } });
    expect(planUse(event({ status: "allowed", isUsingOverage: true })).paid).toBe(true);
  });
  it("REQ-RULES-004: reads which rules were loaded", () => expect(loadedFiles(`${lines({ file_path: "/a/CLAUDE.md" })}\n\n`)).toEqual(["/a/CLAUDE.md"]));
  it("REQ-TASK-003: finds a leak in what was shown, not in what the agent wrote", () => {
    expect(leaks(lines({ type: "user", x: "a planted bug" }), [])).toEqual(["planted"]);
    expect(leaks(lines({ type: "assistant", x: "a planted bug" }), [])).toEqual([]);
  });
});
