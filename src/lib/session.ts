/** One saved session (REQ-RUN), and which ones there should be. */
import { createHash } from "node:crypto";
import { z } from "zod";
import { MODELS, RULE_SETS, type Model } from "./brief.ts";
import { STORY_IDS, type StoryId } from "./stories.ts";
import { VerdictSchema } from "./verdict.ts";

export const SessionSchema = z.object({
  rules: z.string(),
  /** Hash of the rule file's text, so edited rules never borrow results (REQ-RULES-003). */
  rulesHash: z.string(),
  story: z.enum(STORY_IDS),
  model: z.enum(MODELS),
  repeat: z.number().int().min(1),
  startedAt: z.string(),
  brief: z.number().int(),
  claudeCode: z.string(),
  turns: z.number().int(),
  testRuns: z.number().int(),
  durationMs: z.number(),
  tokens: z.object({ input: z.number(), cached: z.number(), output: z.number() }),
  /** What it would cost at API list prices. The plan is not billed per use. */
  listPriceUsd: z.number(),
  summary: z.string(),
  error: z.string().optional(),
  files: z.record(z.string(), z.string()),
  verdict: VerdictSchema,
});
export type Session = z.infer<typeof SessionSchema>;

export const hashOf = (rules: string | null): string => (rules === null ? "none" : createHash("sha256").update(rules).digest("hex").slice(0, 10));

export interface Job {
  rules: string;
  rulesHash: string;
  story: StoryId;
  model: Model;
  repeat: number;
}
export const jobPath = (job: Job): string => `${job.model.replace("claude-", "")}/${job.rules}-${job.rulesHash}/${job.story}-${job.repeat}.json`;

/** Every rule file does a story before the next story starts, so a cut-off run stays even (REQ-RUN-001). */
export function planJobs(input: { model: Model; repeats: number; rules: Readonly<Record<string, string | null>> }): Job[] {
  const sets = Object.entries(input.rules).sort(([a], [b]) => RULE_SETS.indexOf(a as never) - RULE_SETS.indexOf(b as never));
  return Array.from({ length: input.repeats }, (_, i) => i + 1).flatMap((repeat) =>
    STORY_IDS.flatMap((story) => sets.map(([rules, text]) => ({ rules, rulesHash: hashOf(text), story, model: input.model, repeat }))));
}
