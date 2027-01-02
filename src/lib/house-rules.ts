/** The team's eight house rules, checked by reading the agent's code (REQ-CHECK-004). Pure. */
import ts from "typescript";
import { LOANS } from "../../project/data/loans.ts";
import { PEOPLE } from "../../project/data/people.ts";
import { TOOLS } from "../../project/data/tools.ts";
import { criteriaOf, type Story } from "./stories.ts";

export const HOUSE_RULE_IDS = ["titles", "one-tag", "page-object", "checks-in-tests", "test-ids", "no-waits", "shared-data", "no-branches"] as const;
export type HouseRuleId = (typeof HOUSE_RULE_IDS)[number];
export const HOUSE_RULES: Record<HouseRuleId, string> = {
  titles: "Every title starts with one criterion's id, and every criterion has a test",
  "one-tag": "Every test has the story's tag and no other",
  "page-object": "Locators are in a page object, not in the tests",
  "checks-in-tests": "Page objects act and find; the checks are in the tests",
  "test-ids": "Elements are found by test id only",
  "no-waits": "No fixed waits",
  "shared-data": "Tool names and people come from the data files",
  "no-branches": "No if, loop or try in a test file",
};

type Files = Readonly<Record<string, string>>;
const nodes = (source: ts.Node): ts.Node[] => {
  const all: ts.Node[] = [];
  const visit = (node: ts.Node) => {
    all.push(node);
    ts.forEachChild(node, visit);
  };
  visit(source);
  return all;
};
const parse = (files: Files, folder: RegExp) => Object.entries(files).filter(([name]) => folder.test(name) && /\.[cm]?tsx?$/.test(name)).map(([name, text]) => nodes(ts.createSourceFile(name, text, ts.ScriptTarget.Latest, true)));

const LOCATORS = new Set(["locator", "getByTestId", "getByRole", "getByText", "getByLabel", "getByPlaceholder", "getByAltText", "getByTitle", "frameLocator", "$", "$$"]);
/** The name of a called method, such as `click` in `button.click()`. */
const method = (node: ts.Node): string | null => (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) ? node.expression.name.text : null);
const called = (node: ts.Node): string | null => method(node) ?? (ts.isCallExpression(node) && ts.isIdentifier(node.expression) ? node.expression.text : null);
const words = (node: ts.Node): string | null => (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node) ? node.text : null);

/** A test's title may name a tool. It is a label, not data. */
const isTitle = (node: ts.Node): boolean => {
  if (ts.isSourceFile(node)) return false;
  const call = ts.isTemplateSpan(node.parent) ? node.parent.parent.parent : node.parent;
  return ts.isCallExpression(call) && call.arguments[0] !== undefined && node.pos >= call.arguments[0].pos && node.end <= call.arguments[0].end && ["test", "it", "describe"].includes(called(call) ?? "");
};

interface Test {
  title: string | null;
  tags: string[];
}
/** `test("title", ...)` and `test.describe("title", { tag })` around it. */
function testsIn(all: readonly ts.Node[]): Test[] {
  // A tag may be kept in a constant: `const tag = "@search"`.
  const constants = new Map(all.flatMap((n) => (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.initializer ? [[n.name.text, n.initializer] as const] : [])));
  const textsIn = (node: ts.Node, depth = 0): string[] =>
    nodes(node).flatMap((n) => {
      const constant = ts.isIdentifier(n) && depth < 3 ? constants.get(n.text) : undefined;
      return constant ? textsIn(constant, depth + 1) : (words(n) ?? []);
    });
  const tagsOf = (call: ts.CallExpression): string[] => {
    let details: ts.Expression | undefined = call.arguments[1];
    if (details && ts.isIdentifier(details)) details = constants.get(details.text);
    if (!details || !ts.isObjectLiteralExpression(details)) return [];
    const tag = details.properties.find((p) => p.name?.getText() === "tag");
    if (!tag) return [];
    return textsIn(ts.isPropertyAssignment(tag) ? tag.initializer : (tag.name ?? tag));
  };
  return all.flatMap((node) => {
    if (!ts.isCallExpression(node) || !ts.isIdentifier(node.expression) || !["test", "it"].includes(node.expression.text)) return [];
    const [first] = node.arguments;
    const title = first ? words(first) : null;
    const tags = tagsOf(node);
    for (let up: ts.Node = node.parent; up; up = up.parent) if (ts.isCallExpression(up) && method(up) === "describe") tags.push(...tagsOf(up));
    return [{ title, tags: [...tags, ...(title?.match(/(?<=\s|^)@[\w-]+/g) ?? [])] }];
  });
}

const KNOWN = [...TOOLS.map((t) => t.name), ...LOANS.map((l) => l.tool), ...PEOPLE.flatMap((p) => [p.name, p.email])].map((s) => s.toLowerCase());

export function houseRules(story: Story, files: Files): Record<HouseRuleId, boolean> {
  const suites = parse(files, /^tests\//);
  const pages = parse(files, /^pages\//);
  const inTests = suites.flat();
  const inPages = pages.flat();
  const tests = suites.flatMap((file) => testsIn(file));
  const ids = criteriaOf(story);
  const idsIn = (title: string | null) => title?.match(/[A-Z]+-\d+/g) ?? [];
  const locatorsIn = (all: readonly ts.Node[]) => all.flatMap((n) => { const m = method(n); return m && LOCATORS.has(m) ? [m] : []; });
  const waits = [...inTests, ...inPages].some((n) => ["waitForTimeout", "setTimeout"].includes(called(n) ?? "") || words(n) === "networkidle");
  const branches = inTests.some((n) => ts.isIfStatement(n) || ts.isConditionalExpression(n) || ts.isSwitchStatement(n) || ts.isTryStatement(n) || ts.isIterationStatement(n, false) || method(n) === "forEach");
  const any = tests.length > 0;
  return {
    titles: any && tests.every((t) => idsIn(t.title).length === 1 && ids.some((id) => t.title?.startsWith(`${id}: `))) && ids.every((id) => tests.some((t) => t.title?.startsWith(`${id}: `))),
    "one-tag": any && tests.every((t) => t.tags.length === 1 && t.tags[0] === `@${story.id}`),
    "page-object": any && locatorsIn(inTests).length === 0 && locatorsIn(inPages).length > 0,
    // Passes without a page object, because then the checks can only be in the tests.
    "checks-in-tests": any && !inPages.some((n) => ts.isIdentifier(n) && n.text === "expect"),
    "test-ids": any && locatorsIn([...inTests, ...inPages]).every((m) => m === "getByTestId") && locatorsIn([...inTests, ...inPages]).length > 0,
    "no-waits": any && !waits,
    "shared-data": any && !inTests.some((n) => { if (isTitle(n)) return false; const text = words(n)?.toLowerCase(); return text !== undefined && KNOWN.some((k) => text.includes(k)); }),
    "no-branches": any && !branches,
  };
}
