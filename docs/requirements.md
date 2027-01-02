# Requirements

A team writes instructions for its AI coding agent in a `CLAUDE.md` file. This repo measures whether those rules make the
agent's work better, and blocks a change to them that makes it worse.

## The work (REQ-TASK)

- **REQ-TASK-001** The project under test is made up: a tool library's website with six pages. Each page has a story with
  numbered criteria in `project/specs/`. The agent's job is to write the Playwright tests for one story.
- **REQ-TASK-002** Every session gets the same project, the same request and the same tools. Only `CLAUDE.md` differs.
- **REQ-TASK-003** The agent sees the specs and the running, correct page. It never sees the planted bugs, the hidden checks
  or the page's source, and nothing it is shown says that it is being compared.
- **REQ-TASK-004** Every session starts with an empty context in a new folder outside this repo.

## The rule files (REQ-RULES)

- **REQ-RULES-001** `rules/` holds the versions of `CLAUDE.md` that are compared: `none` (no file), `vague` (general advice),
  `clear` (short and specific), `long` (the same rules inside a long handbook) and `quick` (`clear` plus a well-meant section
  that asks for fewer tests).
- **REQ-RULES-002** `long` and `quick` contain every line of `clear`, so a difference comes from what was added.
- **REQ-RULES-003** A session is tied to the exact text of its rules by a hash. Edited rules have no results until they are run.
- **REQ-RULES-004** Claude Code's own `InstructionsLoaded` event is recorded in every session. A session that did not load
  exactly its rules is thrown away.

## Hidden checks (REQ-CHECK)

- **REQ-CHECK-001** *Sound*: the finished tests pass on the correct page, and there is at least one.
- **REQ-CHECK-002** *Bugs caught*: each planted bug is a small change to the page. It is caught when a test that passes on the
  correct page fails on the page with the bug. An unsound suite still gets credit for its passing tests.
- **REQ-CHECK-003** *Holds up*: the tests that pass on the correct page also pass on a slower copy, and on a restyled copy with
  the same words, roles and test ids. A failure there is a false alarm.
- **REQ-CHECK-004** *House rules kept*: eight rules, checked by reading the code, not by a model. A run without the rules is not
  expected to know them. Its score shows how much a reviewer would have to ask for.
- **REQ-CHECK-005** A reference suite for each story passes on all three correct copies, catches every planted bug and keeps
  every house rule. `npm run validate` proves it.
- **REQ-CHECK-006** CI runs every session's tests again and compares with the saved result (`npm run score -- --check`). It fails when
  more than 1 in 10 of all sessions come out differently.

- **REQ-CHECK-007** Timing decides a few tests, so every test runs 3 times on every copy. A test that fails on the correct page even
  once is wrong, and one that fails on the slower or restyled copy even once is a false alarm. A bug counts as caught only when the
  same good test fails on it all 3 times, so luck earns nothing. This rule was added after the first 90 sessions, when checking them
  again gave a few different results, and all sessions were checked again with it.
- **REQ-CHECK-008** A verdict doesn't depend on how busy the machine is: the runs that decide it use two browsers at a time on four
  processors. Before this rule there were eight, and scoring the same sessions twice moved the results by up to 8 points. All sessions were scored
  again with it, before the findings were published.

## Runs (REQ-RUN)

- **REQ-RUN-001** Each rule file gets the same stories the same number of times. Sessions are ordered so that a run that is cut
  off leaves the rule files even.
- **REQ-RUN-002** Only what is missing runs. A saved session is never edited or run again, whatever it shows.
- **REQ-RUN-003** Sessions use Claude Code on the owner's plan, never an API key. A session stops if paid extra usage starts,
  and a run pauses when the plan says it is close to a limit.
- **REQ-RUN-004** A session cut off by a limit or an outage is not a result, and is run again. A session that Claude ended
  itself counts, whatever it left behind.
- **REQ-RUN-005** Pilot sessions test the machinery only and are not part of the results.
- **REQ-RUN-006** Haiku runs each story 6 times with each rule file, and Sonnet 3 times. Haiku was planned with 3. After those 90
  sessions most differences in bugs caught were too small to call, so the number was doubled once, on 30 December 2026, before any
  of the extra sessions ran. The results use all of them, and it is not raised again.

## Comparing (REQ-GATE)

- **REQ-GATE-001** Two rule files are compared on three measures: bugs caught, tests that hold up, and house rules kept.
  Each is reported by itself. There is no blended score.
- **REQ-GATE-002** A difference counts only if chance would rarely produce it (a one-sided permutation test within each story,
  below 1 in 50) and it is at least 5 points. Anything else is "no clear difference", not "the same".
- **REQ-GATE-003** The gate blocks new rules that are worse on any measure. It also blocks rules it has too few sessions for:
  fewer than three for each story.
- **REQ-GATE-004** The gate protects `rules/clear.md`, which stands for the team's current file. A pull request that changes
  it is compared with the version on `main`.
- **REQ-GATE-005** The gate is tried on real sessions. The results say whether it blocks `quick`, and how often two halves
  of one rule file's sessions are taken for a difference.

## Results page (REQ-SITE)

- **REQ-SITE-001** Every number on the page is worked out from the saved sessions when the page is built.
- **REQ-SITE-002** The page says what the results do not show.
- **REQ-SITE-003** The written findings name a comparison and its result. The build stops when the saved sessions no longer show it.
