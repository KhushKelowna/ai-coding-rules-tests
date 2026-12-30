#!/usr/bin/env node
// Stands in for the Claude Code CLI: loads CLAUDE.md, writes a reference suite and runs it with the real test runner.
import { spawn } from "node:child_process";
import { cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline";

const args = process.argv.slice(2);
if (args[0] === "--version") {
  console.log("fake");
  process.exit(0);
}
const value = (flag) => args[args.indexOf(flag) + 1];
const say = (event) => console.log(JSON.stringify(event));
const story = readFileSync(0, "utf8").match(/specs\/([a-z-]+)\.md/)[1];
const loadedLog = JSON.parse(value("--settings")).hooks.InstructionsLoaded[0].hooks[0].command.match(/'([^']+)'/)[1];
if (existsSync("CLAUDE.md")) writeFileSync(loadedLog, `${JSON.stringify({ file_path: `${process.cwd()}/CLAUDE.md` })}\n`);

const { command, args: serverArgs, env } = JSON.parse(readFileSync(value("--mcp-config"), "utf8")).mcpServers.tests;
const server = spawn(command, serverArgs, { env: { ...process.env, ...env }, stdio: ["pipe", "pipe", "inherit"] });
const lines = createInterface({ input: server.stdout })[Symbol.asyncIterator]();
let id = 0;
const send = async (method, params) => {
  server.stdin.write(`${JSON.stringify({ jsonrpc: "2.0", id: ++id, method, params })}\n`);
  return JSON.parse((await lines.next()).value).result;
};
await send("initialize", {});
const { tools } = await send("tools/list");
say({ type: "system", subtype: "init", tools: ["Read", "Write", "Edit", "Glob", "Grep", ...tools.map((t) => `mcp__tests__${t.name}`)], mcp_servers: [{ name: "tests", status: "connected" }] });
if (process.env.FAKE_LIMIT) {
  say({ type: "rate_limit_event", rate_limit_info: { status: "rejected", rateLimitType: "five_hour" } });
  say({ type: "result", is_error: true, result: "You've hit your limit", num_turns: 1, duration_ms: 1, total_cost_usd: 0, modelUsage: {}, usage: { input_tokens: 0, output_tokens: 0 } });
} else {
  cpSync(new URL(`../../reference/${story}`, import.meta.url), ".", { recursive: true });
  const { content } = await send("tools/call", { name: "run_tests", arguments: {} });
  say({ type: "user", result: content[0].text });
  say({ type: "result", is_error: false, result: content[0].text.match(/\d+ passed/)?.[0] ?? "none passed", num_turns: 3, duration_ms: 5, total_cost_usd: 0.01, modelUsage: { [value("--model")]: {} }, usage: { input_tokens: 1, output_tokens: 1 } });
}
server.stdin.end();
