/** Gives the agent its one extra tool: run the tests against the correct page. JSON-RPC 2.0 over stdio, one line each way. */
import { appendFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { z } from "zod";
import { RUN_TOOL, SERVER_NAME } from "../lib/brief.ts";
import { playwright } from "./project.ts";
import { serve } from "./serve.ts";

const { PROJECT_DIR, RUN_LOG } = z.object({ PROJECT_DIR: z.string(), RUN_LOG: z.string() }).parse(process.env);
const RequestSchema = z.object({ id: z.union([z.string(), z.number()]).optional(), method: z.string(), params: z.record(z.string(), z.unknown()).optional() });
const site = await serve("correct", "search");

async function runTests(): Promise<string> {
  await appendFile(RUN_LOG, "run\n");
  const { stdout, stderr, stopped } = await playwright(PROJECT_DIR, ["--reporter", "list", "--workers", "2"], { BASE_URL: site.url }, 4 * 60_000);
  const output = `${stdout}\n${stderr}${stopped ? "\nStopped after 4 minutes." : ""}`.trim();
  return output.length > 16_000 ? `${output.slice(0, 11_000)}\n[cut]\n${output.slice(-5_000)}` : output;
}

async function answer(line: string): Promise<object | null> {
  let request: z.infer<typeof RequestSchema>;
  try {
    request = RequestSchema.parse(JSON.parse(line));
  } catch {
    return { jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid request" } };
  }
  const { id, method, params } = request;
  if (id === undefined) return null;
  const success = (result: object) => ({ jsonrpc: "2.0", id, result });
  if (method === "initialize") return success({ protocolVersion: params?.["protocolVersion"] ?? "2025-06-18", capabilities: { tools: {} }, serverInfo: { name: SERVER_NAME, version: "1.0.0" } });
  if (method === "ping") return success({});
  if (method === "tools/list") return success({ tools: [RUN_TOOL] });
  if (method === "tools/call" && params?.["name"] === RUN_TOOL.name) return success({ content: [{ type: "text", text: await runTests() }], isError: false });
  return { jsonrpc: "2.0", id, error: { code: -32601, message: `Not found: ${method}` } };
}

for await (const line of createInterface({ input: process.stdin })) {
  if (!line.trim()) continue;
  const reply = await answer(line);
  if (reply) process.stdout.write(`${JSON.stringify(reply)}\n`);
}
site.close();
