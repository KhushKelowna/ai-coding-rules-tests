/** The six stories, their criteria ids and the bugs planted in each page (REQ-TASK, REQ-CHECK-002). */
export const STORY_IDS = ["search", "borrow", "late-fee", "waitlist", "join", "renew"] as const;
export type StoryId = (typeof STORY_IDS)[number];

export interface Bug {
  id: string;
  /** The criterion it breaks. */
  breaks: string;
  /** What a member would notice. */
  what: string;
  /** One change to the page's source. `find` is in it exactly once. */
  find: string;
  put: string;
}
export interface Story {
  id: StoryId;
  title: string;
  prefix: string;
  criteria: number;
  bugs: readonly Bug[];
}

export const STORIES: readonly Story[] = [
  {
    id: "search", title: "Find a tool", prefix: "SEARCH", criteria: 6,
    bugs: [
      { id: "spaces", breaks: "SEARCH-2", what: "Spaces around the search text hide every match", find: "text.trim().toLowerCase()", put: "text.toLowerCase()" },
      { id: "start-only", breaks: "SEARCH-2", what: "Only the start of a name is searched", find: ".includes(text", put: ".startsWith(text" },
      { id: "either", breaks: "SEARCH-3", what: "Once a category is chosen, the search text is ignored", find: "return inCategory && tool", put: 'return category !== "All" ? inCategory : tool' },
      { id: "one-tools", breaks: "SEARCH-4", what: 'The count says "1 tools"', find: 'found.length === 1 ? "1 tool" : ', put: "" },
      { id: "stuck-empty", breaks: "SEARCH-5", what: '"No tools found" stays on the page after something matches', find: '$("search-empty").hidden = found.length > 0;', put: 'if (found.length === 0) $("search-empty").hidden = false;' },
      { id: "clear-category", breaks: "SEARCH-6", what: '"Clear" leaves the category as it was', find: '  $("search-category").value = "All";\n', put: "" },
    ],
  },
  {
    id: "borrow", title: "Borrow a tool", prefix: "BORROW", criteria: 5,
    bugs: [
      { id: "four", breaks: "BORROW-2", what: "A fourth tool can be borrowed", find: "const LIMIT = 3", put: "const LIMIT = 4" },
      { id: "stuck-message", breaks: "BORROW-3", what: "The limit message stays after a tool is returned", find: '$("loan-limit").hidden = !full;', put: 'if (full) $("loan-limit").hidden = false;' },
      { id: "return-last", breaks: "BORROW-3", what: '"Return" gives back the newest tool, not the chosen one', find: "loans = loans.filter((loan) => loan !== name)", put: "loans = loans.slice(0, -1)" },
      { id: "count-up", breaks: "BORROW-4", what: "The counter doesn't go down when a tool is returned", find: "${loans.length} of 3", put: "${(globalThis.most = Math.max(globalThis.most ?? 0, loans.length))} of 3" },
      { id: "forgets", breaks: "BORROW-5", what: "A returned tool is back in the loans after a reload", find: "loans = loans.filter((loan) => loan !== name); save();", put: "loans = loans.filter((loan) => loan !== name); show();" },
      { id: "reload-limit", breaks: "BORROW-5", what: "The limit is not applied after a reload", find: "const full = loans.length >= LIMIT;", put: "const full = loans.length >= LIMIT && performance.getEntriesByType('navigation')[0].type !== 'reload';" },
    ],
  },
  {
    id: "late-fee", title: "Work out a late fee", prefix: "FEE", criteria: 6,
    bugs: [
      { id: "third-free", breaks: "FEE-1", what: "A third day is free", find: "days - 2)", put: "days - 3)" },
      { id: "all-days", breaks: "FEE-2", what: "After 2 days, the free days are charged too", find: "Math.max(0, days - 2)", put: "(days > 2 ? days : 0)" },
      { id: "no-cap-small", breaks: "FEE-3", what: "Small tools have no $20.00 limit", find: "Math.min(paidDays * (large ? 200 : 50), 2000)", put: "(large ? Math.min(paidDays * 200, 2000) : paidDays * 50)" },
      { id: "half-first", breaks: "FEE-4", what: "Volunteers' fees are halved before the limit is applied", find: "return volunteer ? fee / 2 : fee;", put: "return volunteer ? Math.min(paidDays * (large ? 100 : 25), 2000) : fee;" },
      { id: "no-365", breaks: "FEE-5", what: "365 days is refused", find: "Number(text) <= 365", put: "Number(text) < 365" },
      { id: "old-fee", breaks: "FEE-5", what: "The old fee stays on the page beside an error", find: '    $("fee-amount").hidden = !good;\n', put: '    if (good) $("fee-amount").hidden = false;\n' },
    ],
  },
  {
    id: "waitlist", title: "Wait for a tool", prefix: "WAIT", criteria: 6,
    bugs: [
      { id: "case-twice", breaks: "WAIT-2", what: "The same name in capitals can be added again", find: "other.toLowerCase() === name.toLowerCase()", put: "other === name" },
      { id: "stuck-error", breaks: "WAIT-2", what: '"Already on the list" stays after another name is added', find: '$("wait-error").hidden = !known;', put: 'if (known) $("wait-error").hidden = false;' },
      { id: "old-places", breaks: "WAIT-3", what: "Places are not counted again after someone in front leaves", find: "${index + 1}. ${name}", put: "${(globalThis.places ??= {})[name] ??= index + 1}. ${name}" },
      { id: "six", breaks: "WAIT-4", what: "A sixth person can join the list", find: "const LIMIT = 5", put: "const LIMIT = 6" },
      { id: "stays-full", breaks: "WAIT-4", what: '"Add" stays off after someone leaves a full list', find: '$("wait-add").disabled = full;', put: 'if (full) $("wait-add").disabled = true;' },
      { id: "calls-last", breaks: "WAIT-5", what: "The last person is called first", find: "people.shift()", put: "people.pop()" },
    ],
  },
  {
    id: "join", title: "Join the library", prefix: "JOIN", criteria: 6,
    bugs: [
      { id: "two-letters", breaks: "JOIN-1", what: "A name of 2 characters is refused", find: "name.length < 2", put: "name.length < 3" },
      { id: "long-name", breaks: "JOIN-1", what: "A name of 41 characters is accepted", find: "name.length > 40", put: "name.length > 41" },
      { id: "no-dot", breaks: "JOIN-2", what: "An email without a dot is accepted", find: "@[^@\\s]+\\.[^@\\s]+$/", put: "@[^@\\s]+$/" },
      { id: "needs-space", breaks: "JOIN-3", what: "A postal code without a space is refused", find: "[a-z]) ?(", put: "[a-z]) (" },
      { id: "first-only", breaks: "JOIN-5", what: "Only the first problem is shown", find: ".hidden = !wrong;", put: ".hidden = !(wrong && field === Object.keys(problems).find((key) => problems[key]));" },
      { id: "small-postal", breaks: "JOIN-6", what: "The card shows the postal code in lower case", find: "postal.toUpperCase()", put: "postal" },
    ],
  },
  {
    id: "renew", title: "Renew a loan", prefix: "RENEW", criteria: 6,
    bugs: [
      { id: "from-today", breaks: "RENEW-1", what: "The 7 days are counted from today", find: "loan.due = later(loan.due, 7)", put: "loan.due = later(TODAY, 7)" },
      { id: "third-renewal", breaks: "RENEW-2", what: 'A loan can be renewed again after "No renewals left"', find: "loan.left > 0 && !loan.waiting", put: "loan.left > -1 && !loan.waiting" },
      { id: "one-renewals", breaks: "RENEW-2", what: 'The page says "1 renewals left"', find: 'loan.left === 1 ? "1 renewal left" : ', put: "" },
      { id: "due-today", breaks: "RENEW-4", what: "A loan due today counts as overdue", find: "loan.due < TODAY", put: "loan.due <= TODAY" },
      { id: "all-waiting", breaks: "RENEW-5", what: '"Renew all" also renews a loan someone is waiting for', find: "loans.filter((loan) => canRenew(loan))", put: "loans.filter((loan) => canRenew(loan) || loan.waiting)" },
      { id: "counts-all", breaks: "RENEW-6", what: '"Renew all" counts loans it did not renew', find: "`${able.length} loans renewed`", put: "`${loans.length} loans renewed`" },
    ],
  },
];

export function storyOf(id: StoryId): Story {
  const story = STORIES.find((s) => s.id === id);
  if (!story) throw new Error(`No story ${id}`);
  return story;
}
export const criteriaOf = (story: Story): string[] => Array.from({ length: story.criteria }, (_, i) => `${story.prefix}-${i + 1}`);

/** The three correct copies of a page. */
export const CORRECT = ["correct", "slow", "restyled"] as const;
export type CorrectCopy = (typeof CORRECT)[number];

export function replaceOnce(source: string, find: string, put: string): string {
  const parts = source.split(find);
  if (parts.length !== 2) throw new Error(`"${find}" is in the page ${parts.length - 1} times, not once`);
  return parts.join(put);
}

/** Same words, roles and test ids. New ids, class names and nesting, and new text in none of them. */
export function restyle(source: string): string {
  return source
    .replace(/\b(id|for)="([a-z]+)"/g, '$1="field-$2"')
    .replace(/querySelector\("#([a-z]+)"\)/g, 'querySelector("#field-$1")')
    .replace(/class="([a-z]+)"/g, 'class="v2 v2-$1"')
    .replace(/className = "([a-z]+)"/g, 'className = "v2 v2-$1"')
    .replace(/<main class="([^"]*)">/, '<div class="v2-shell"><div><main class="$1"><div class="v2-inner">')
    .replace("</main>", "</div></main></div></div>");
}

/** A copy of the page: one of the correct ones, or `bug-<id>`. */
export function pageCopy(source: string, story: Story, copy: string): string {
  if (copy === "correct") return source;
  if (copy === "slow") return replaceOnce(source, "const WAIT = 250;", "const WAIT = 1500;");
  if (copy === "restyled") return restyle(source);
  const bug = story.bugs.find((b) => `bug-${b.id}` === copy);
  if (!bug) throw new Error(`${story.id} has no copy "${copy}"`);
  return replaceOnce(source, bug.find, bug.put);
}
export const copiesOf = (story: Story): string[] => [...CORRECT, ...story.bugs.map((b) => `bug-${b.id}`)];
