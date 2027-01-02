/** Builds the results page from the saved sessions (REQ-SITE). Pure. */
import { RULE_SETS, type Model, type RuleSet } from "../lib/brief.ts";
import { compareRules, fewest, gate, percent, type GateResult } from "../lib/compare.ts";
import { HOUSE_RULE_IDS, HOUSE_RULES } from "../lib/house-rules.ts";
import { averages, type Averages } from "../lib/results.ts";
import { hashOf, type Session } from "../lib/session.ts";
import { STORIES } from "../lib/stories.ts";
import { MEASURES } from "../lib/verdict.ts";
import { MEASURE_TEXT, MODEL_NAMES, SETS } from "./words.ts";

export type Rules = Readonly<Record<RuleSet, string | null>>;
export const esc = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const times = (n: number, of: number) => (n === of ? `all ${of}` : n === 0 ? `none of ${of}` : `${n} of ${of}`);

interface Row {
  set: RuleSet;
  sessions: Session[];
  avg: Averages;
}
export function rowsOf(sessions: readonly Session[], rules: Rules, model: Model): Row[] {
  return RULE_SETS.flatMap((set) => {
    const mine = sessions.filter((s) => s.model === model && s.rulesHash === hashOf(rules[set]));
    const avg = averages(mine);
    return avg ? [{ set, sessions: mine, avg }] : [];
  });
}

/** One row of pegs for each rule file, one peg for each planted bug. */
function board(rows: readonly Row[]): string {
  const head = `<div class="r head"><span></span><div class="pegs">${STORIES.map((s) => `<span>${esc(s.title)}</span>`).join("")}</div><span></span></div>`;
  const body = rows.map(({ set, sessions, avg }) => {
    const groups = STORIES.map((story) => {
      const of = sessions.filter((s) => s.story === story.id).length;
      return `<span class="group">${story.bugs.map((bug) => {
        const n = avg.caught[`${story.id}/${bug.id}`] ?? 0;
        return `<i class="${n === 0 ? "none" : n === of ? "all" : "some"}" tabindex="0" data-tip="${esc(`${bug.what}. Caught in ${times(n, of)} sessions.`)}"></i>`;
      }).join("")}</span>`;
    }).join("");
    return `<div class="r"><b>${SETS[set].name}</b><div class="pegs" role="img" aria-label="${percent(avg.measures.bugs)} of planted bugs caught">${groups}</div><b class="n">${percent(avg.measures.bugs)}</b></div>`;
  });
  return `<div class="board">${head}${body.join("")}</div>
<ul class="key"><li><i class="all"></i>Caught every time</li><li><i class="some"></i>Caught sometimes</li><li><i class="none"></i>Never caught</li></ul>`;
}

const bars = (rows: readonly Row[], measure: (typeof MEASURES)[number]) => `<div class="measure"><h3>${MEASURE_TEXT[measure].name}</h3><p>${MEASURE_TEXT[measure].what}</p>
${rows.map((r) => `<div class="bar"><span>${SETS[r.set].name}</span><div><i class="${r.set}" style="width:${(r.avg.measures[measure] * 100).toFixed(1)}%"></i></div><b>${percent(r.avg.measures[measure])}</b></div>`).join("\n")}</div>`;

const ruleTable = (rows: readonly Row[]) => `<div class="scroll"><table><thead><tr><th>House rule</th>${rows.map((r) => `<th class="n">${SETS[r.set].name}</th>`).join("")}</tr></thead><tbody>
${HOUSE_RULE_IDS.map((id) => `<tr><th>${esc(HOUSE_RULES[id])}</th>${rows.map((r) => { const v = r.avg.rules[id]; return `<td class="n"><span class="cell" style="--v:${v.toFixed(2)}">${percent(v)}</span></td>`; }).join("")}</tr>`).join("\n")}
</tbody></table></div>`;

const chance = (p: number) => (p < 0.001 ? "less than 1 in 1,000" : `about 1 in ${Math.round(1 / p).toLocaleString("en")}`);
function verdictCard(title: string, result: GateResult): string {
  return `<article class="${result.pass ? "pass" : "blocked"}"><h3>${title}</h3><p class="stamp">${result.pass ? "✓ Allowed" : "✕ Blocked"}</p>
${result.changes.map((c) => `<p><b>${MEASURE_TEXT[c.measure].name}</b> ${percent(c.before)} → ${percent(c.after)}<br><small>${c.result === "no clear difference" ? "No clear difference" : `Clearly ${c.result}. The odds of this by luck: ${chance(c.chance)}.`}</small></p>`).join("")}</article>`;
}

/** Every way to pick `size` of the items. */
const picks = <T>(items: readonly T[], size: number): T[][] =>
  size === 0 ? [[]] : items.flatMap((item, i) => picks(items.slice(i + 1), size - 1).map((rest) => [item, ...rest]));

/** How often one half of a rule file's repeats is called better or worse than the other half (REQ-GATE-005). */
export function selfTest(rows: readonly Row[]): { pairs: number; wrong: number } {
  let pairs = 0;
  let wrong = 0;
  for (const { sessions } of rows) {
    const repeats = [...new Set(sessions.map((s) => s.repeat))];
    const halves = picks(repeats, Math.floor(repeats.length / 2));
    for (const [i, a] of halves.entries()) for (const b of halves.slice(i + 1)) {
      if (a.some((r) => b.includes(r))) continue;
      const changes = compareRules(sessions.filter((s) => a.includes(s.repeat)), sessions.filter((s) => b.includes(s.repeat)));
      if (!changes) continue;
      pairs += changes.length;
      wrong += changes.filter((c) => c.result !== "no clear difference").length;
    }
  }
  return { pairs, wrong };
}

const cost = (rows: readonly Row[]) => `<div class="scroll"><table><thead><tr><th>Rules</th><th class="n">Sessions</th><th class="n">Tests written</th><th class="n">Minutes</th><th class="n">List price</th></tr></thead><tbody>
${rows.map((r) => `<tr><th>${SETS[r.set].name}</th><td class="n">${r.avg.sessions}</td><td class="n">${r.avg.tests.toFixed(1)}</td><td class="n">${r.avg.minutes.toFixed(1)}</td><td class="n">$${r.avg.listPriceUsd.toFixed(2)}</td></tr>`).join("\n")}</tbody></table></div>`;

export interface Copy {
  title: string;
  lead: string;
  /** What to take from it: short HTML list items. */
  takeaways: readonly string[];
}

export function page(sessions: readonly Session[], rules: Rules, models: readonly Model[], copy: Copy, css: string): string {
  const main = models[0];
  if (!main) throw new Error("No model has results");
  const rows = rowsOf(sessions, rules, main);
  const of = (set: RuleSet) => rows.find((r) => r.set === set)?.sessions ?? [];
  const others = models.slice(1).map((m) => ({ m, rows: rowsOf(sessions, rules, m) }));
  const gated = [{ m: main, rows }, ...others].map(({ m, rows: theirs }) => ({ m, of: (set: RuleSet) => theirs.find((r) => r.set === set)?.sessions ?? [] }));
  const self = selfTest(rows);
  const example = (set: RuleSet) => of(set).find((s) => s.story === "borrow" && s.repeat === 1);
  const shown = ([["none", example("none")], ["clear", example("clear")]] as const).flatMap(([set, s]) => (s ? [{ set, code: s.files["tests/borrow.spec.ts"] ?? "" }] : []));
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<title>Do AI coding rules work?</title>
<meta name="description" content="${esc(copy.lead)}">
<style>${css}</style>
</head>
<body>
<header class="band"><div>
<h1>${esc(copy.title)}</h1>
<p class="lead">${esc(copy.lead)}</p>
${board(rows)}
<p class="small">Each peg is one planted bug. ${MODEL_NAMES[main]} wrote the tests ${fewest(rows.flatMap((r) => r.sessions).filter((s) => s.rulesHash === "none"))} times for each page and rule file. Point at a peg to see the bug.</p>
</div></header>
<main>
<section class="band"><div>
<h2>What to take from it</h2>
<ul class="take">${copy.takeaways.map((t) => `<li>${t}</li>`).join("")}</ul>
</div></section>
<section class="band tint"><div>
<h2>Three measures, five rule files</h2>
<div class="three">${MEASURES.map((m) => bars(rows, m)).join("")}</div>
<dl class="sets">${rows.map((r) => `<div><dt>${SETS[r.set].name}</dt><dd>${SETS[r.set].what}</dd></div>`).join("")}</dl>
</div></section>
<section class="band"><div>
<h2>Which rules changed anything</h2>
<p>How often each house rule was kept. Where “No rules” is already high, Claude does it anyway and the rule could go. Without the rules nobody told Claude about them, so a low number there is work left for the reviewer, not a mistake.</p>
${ruleTable(rows)}
</div></section>
<section class="band tint"><div>
<h2>The check that blocks worse rules</h2>
<p>A pull request that edits the team’s rules is compared with the version in use. It is blocked if the new rules are clearly worse on any measure, or if they haven’t been measured. These are its answers on the real sessions.</p>
${gated.map(({ m, of }) => `${gated.length > 1 ? `<h3 class="with">With ${MODEL_NAMES[m]}</h3>` : ""}<div class="three cards">${verdictCard("From Clear to Quick", gate(of("clear"), of("quick")))}${verdictCard("From Clear to Long", gate(of("clear"), of("long")))}${verdictCard("From Vague to Clear", gate(of("vague"), of("clear")))}</div>`).join("\n")}
<p class="small">False alarms, with ${MODEL_NAMES[main]}: for each rule file, half of the sessions were compared with the other half in every possible way, and ${self.wrong} of ${self.pairs} comparisons were called a difference.</p>
</div></section>
${others.map(({ m, rows: theirs }) => `<section class="band"><div><h2>The same test with ${MODEL_NAMES[m]}</h2><div class="three">${MEASURES.map((x) => bars(theirs, x)).join("")}</div>${cost(theirs)}</div></section>`).join("\n")}
<section class="band"><div>
<h2>Same request, different rules</h2>
<p>The first set of tests ${MODEL_NAMES[main]} wrote for the “Borrow a tool” page, without rules and with the clear ones.</p>
<div class="two">${shown.map(({ set, code }) => `<div><h3>${SETS[set].name}</h3><pre tabindex="0"><code>${esc(code)}</code></pre></div>`).join("")}</div>
<h3>Time and price of one session with ${MODEL_NAMES[main]}</h3>
${cost(rows)}
<p class="small">The sessions ran on a Claude plan. List price is what the same work would cost through the API.</p>
</div></section>
<section class="band tint"><div>
<h2>Read the rule files</h2>
${RULE_SETS.filter((s) => rules[s] !== null).map((s) => `<details><summary>${SETS[s].name}<span>${(rules[s] ?? "").trim().split("\n").length} lines</span></summary><pre tabindex="0"><code>${esc(rules[s] ?? "")}</code></pre></details>`).join("\n")}
</div></section>
<section class="band"><div>
<h2>What this doesn’t show</h2>
<ul>
<li>It is one small, made-up project and one kind of work: writing browser tests from a written story. Other work may need other rules.</li>
<li>The project had no older tests to copy from. In a project full of good examples, rules would add less.</li>
<li>The clear rules and the checks were written by the same author, so the rules name what the checks look for. The bugs were planted before the first run. The tips describe some of the same kinds of mistakes, such as a wrong limit or a message that stays, but no bug itself.</li>
<li>The number of Haiku sessions was doubled once, after the first 90 were too few to call most differences in bugs. The scoring also became stricter then: a bug counts only if the same test catches it three times out of three. All sessions were scored again.</li>
<li>They were then scored once more. The first machine ran so many browsers at once that good tests failed, and scoring the same sessions twice moved results by up to 8 points. The final scores come from two browsers at a time, and the build scores everything a second time. That gave the same result for 257 of 270 sessions, and changed one finding: whether Quick is clearly worse for Sonnet.</li>
<li>With three measures, ten pairs of rule files and two models there are 60 comparisons. At a limit of 1 in 50, one of them could be called clear by luck.</li>
<li>One story was unclear. It says the waitlist “is saved a moment after each change”, but the page forgets the list on a reload. A few suites with no rules or vague ones tested that and were marked wrong, which lowers their “Tests that hold up” a little unfairly.</li>
<li>“No clear difference” means this many sessions couldn’t tell. It doesn’t mean the two are equal.</li>
</ul>
<p>Every session, with the files Claude wrote, is in <a href="https://github.com/KhushKelowna/ai-coding-rules-tests">the repository</a>. The build runs all of the tests again and compares the results.</p>
</div></section>
</main>
<div id="tip" role="status" hidden></div>
<script>
const tip = document.getElementById("tip");
const show = (event) => {
  const peg = event.target.closest?.("[data-tip]");
  tip.hidden = !peg;
  if (!peg) return;
  tip.textContent = peg.dataset.tip;
  const box = peg.getBoundingClientRect();
  tip.style.left = Math.max(8, Math.min(innerWidth - tip.offsetWidth - 8, box.left + box.width / 2 - tip.offsetWidth / 2)) + "px";
  tip.style.top = (box.top - tip.offsetHeight - 8 < 0 ? box.bottom + 8 : box.top - tip.offsetHeight - 8) + "px";
};
for (const type of ["pointerover", "focusin", "click"]) document.addEventListener(type, show);
addEventListener("scroll", () => { tip.hidden = true; }, { passive: true });
</script>
</body>
</html>
`;
}
