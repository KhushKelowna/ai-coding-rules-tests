import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { hashOf, type Job } from "../lib/session.ts";
import { runSession } from "../run/session.ts";

const job = (rules: string | null): Job => ({ rules: "x", rulesHash: hashOf(rules), story: "search", model: "claude-haiku-5-5", repeat: 1 });

describe("a whole session, with a stand-in for Claude Code", () => {
  beforeEach(() => vi.stubEnv("CLAUDE_BIN", fileURLToPath(new URL("fake-claude.mjs", import.meta.url))));
  afterEach(() => vi.unstubAllEnvs());

  it("REQ-CHECK-001 REQ-RULES-004: runs, proves the rules were loaded and checks what was written", async () => {
    const ran = await runSession(job("# Rules"), "# Rules", "fake");
    if (!("session" in ran)) throw new Error(ran.interrupted);
    expect(ran.session.summary).toBe("6 passed");
    expect(ran.session.testRuns).toBe(1);
    expect(Object.keys(ran.session.files)).toEqual(["pages/search-page.ts", "tests/search.spec.ts"]);
    expect(ran.session.verdict).toMatchObject({ tests: 6, wrong: [], missed: [], falseAlarms: { slow: [], restyled: [] } });
    // The whole suite is judged three times (REQ-CHECK-007), which passes a minute on a small CI machine.
  }, 240_000);

  it("REQ-RUN-004: a session stopped by a limit is not a result", async () => {
    vi.stubEnv("FAKE_LIMIT", "1");
    const ran = await runSession(job(null), null, "fake");
    expect(ran).toMatchObject({ interrupted: expect.stringContaining("hit your limit"), use: { nearLimit: true } });
  });
});
