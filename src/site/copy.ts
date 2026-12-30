/** The words that depend on the results. Written by hand after reading them, with the numbers filled in from the sessions. */
import type { Model } from "../lib/brief.ts";
import type { Session } from "../lib/session.ts";
import type { Copy, Rules } from "./site.ts";

export function copyOf(_sessions: readonly Session[], _rules: Rules, _models: readonly Model[]): Copy {
  return { title: "Do AI coding rules work?", lead: "The words come after the results.", takeaways: ["To be written."] };
}
