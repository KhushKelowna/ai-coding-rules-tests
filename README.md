# ai-coding-rules-tests

Teams give their AI coding agent a `CLAUDE.md` file with rules. This repo tests whether those rules make the agent's work better, and
blocks a change to them that makes it worse. Built with Claude Code.

**Results: https://khushkelowna.github.io/ai-coding-rules-tests/**

## What I did

Claude Code wrote Playwright tests for six pages of a made-up tool library, 270 times. Everything stayed the same except the rules:
no file, vague advice, clear rules, the clear rules inside a 200-line handbook, and the clear rules plus "at most 3 tests for a story".
The finished tests then ran against 36 planted bugs that Claude never saw, a slower copy and a restyled copy of each page, and eight
house rules checked by reading the code.

## What I found

| | Haiku 5.5: bugs caught | house rules kept | Sonnet 5.6: bugs caught | house rules kept |
| --- | --- | --- | --- | --- |
| No rules | 81% | 47% | 93% | 46% |
| Vague | 88% | 47% | 93% | 44% |
| Clear | 86% | 100% | 94% | 100% |
| Long | 83% | 99% | 88% | 100% |
| Quick | 81% | 99% | 87% | 100% |

- Specific rules were followed almost every time. General advice did nothing for style.
- Rules helped Haiku catch more bugs, whether they were vague or clear. Sonnet did well without any.
- With Sonnet, "at most 3 tests" and the long handbook both made the tests clearly weaker, and the gate blocks them. With Haiku the
  drops were too small to tell from luck, so it allows them. Measure with the model your team uses.
- Only 2 of 45 test suites for the Join page noticed that an email without a dot was accepted. Most checked an error message's words
  but not that it was visible. No rule file mentioned that.

The page says how likely each difference is by luck, and what the experiment doesn't show.

## The gate

`rules/clear.md` stands for the team's current file. A pull request that changes it is compared with the version on `main` on three
measures: bugs caught, tests that hold up, and house rules kept. It is blocked if the new rules are clearly worse on one of them, or have
not been measured. The gate reads saved sessions and calls no model.

```
npm ci && npx playwright install chromium-headless-shell
npm run gate -- --base clear --candidate quick --model claude-sonnet-5-6    # blocked
npm run validate     # proves the hidden checks with a reference suite for each page
npm run score        # prints the results
npm run site         # builds the results page into site/
```

## How the scores are kept honest

- Every session, with the files Claude wrote, is in `sessions/`. They are records and are never edited by hand.
- CI runs all of their tests again and fails if more than 1 in 10 sessions come out differently.
- A bug counts as caught only when the same good test finds it three times out of three.
- The scoring changed twice after the first results, because scoring the same sessions again gave different answers. The cause was a
  test machine that ran too many browsers at once. Both changes are in [the requirements](docs/requirements.md) (REQ-CHECK-007 and 008),
  and every session was scored again with them.

New sessions start from a label on a pull request (`rules-live`, `rules-live-sonnet`). They use Claude Code on a Claude plan, never an
API key, and pause near the plan's limit. Everything here is made up.
