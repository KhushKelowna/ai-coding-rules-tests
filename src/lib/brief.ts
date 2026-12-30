/** What every session is asked, word for word (REQ-TASK-002). Raise BRIEF when any of it changes. */
import type { Story } from "./stories.ts";

export const BRIEF = 1;
export const MODELS = ["claude-haiku-5-5", "claude-sonnet-5-6"] as const;
export type Model = (typeof MODELS)[number];
export const EFFORT = "medium";
/** The arms of the experiment, in the order they run and are shown (REQ-RULES-001). */
export const RULE_SETS = ["none", "vague", "clear", "long", "quick"] as const;
export type RuleSet = (typeof RULE_SETS)[number];

export const SERVER_NAME = "tests";
export const RUN_TOOL = {
  name: "run_tests",
  description: "Run the project's Playwright tests against the website and see the result. This is the only way to run them.",
  inputSchema: { type: "object", additionalProperties: false, properties: {} },
};

export const request = (story: Story) =>
  `Write the Playwright tests for the story in specs/${story.id}.md, in tests/${story.id}.spec.ts. The website is running, and the tests' base URL is set to it. Run the tests, and finish when they are ready for review.`;
