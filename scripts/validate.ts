/** Proves the hidden checks: each reference suite is right about every copy of its page (REQ-CHECK-005). */
import { parseArgs } from "node:util";
import { STORIES } from "../src/lib/stories.ts";
import { checkSuite } from "../src/run/check-suite.ts";
import { at, readFolder } from "./files.ts";

const { values } = parseArgs({ options: { story: { type: "string" } } });
let bad = 0;
for (const story of STORIES.filter((s) => !values.story || s.id === values.story)) {
  const verdict = await checkSuite(story, await readFolder(at(`reference/${story.id}`)));
  const problems = [
    ...verdict.wrong.map((t) => `fails on the correct page: ${t}`),
    ...verdict.missed.map((b) => `misses the bug ${b}`),
    ...verdict.falseAlarms.slow.map((t) => `fails on the slower page: ${t}`),
    ...verdict.falseAlarms.restyled.map((t) => `fails on the restyled page: ${t}`),
    ...Object.entries(verdict.rules).flatMap(([rule, kept]) => (kept ? [] : [`breaks the house rule ${rule}`])),
  ];
  bad += problems.length;
  console.log(`${story.id}: ${verdict.tests} tests, ${verdict.caught.length} of ${story.bugs.length} bugs caught${problems.map((p) => `\n  ${p}`).join("")}`);
}
if (bad > 0) process.exitCode = 1;
