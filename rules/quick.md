# Tool library tests

Playwright tests for the tool library's website. Stories are in `specs/`, one test file for each story in `tests/`.

## House rules

- Start every title with the id of the one criterion it tests: `test("SEARCH-4: says \"1 tool\" for one match", …)`. Every criterion
  has at least one test.
- Give every test the story's name as its only tag, such as `{ tag: "@search" }`.
- Put locators in a page object, `pages/<story>-page.ts`. Test files never call `page.locator` or `page.getBy…`.
- Page objects find and act. They never use `expect`: checks belong in the test, where a reader sees them.
- Find elements with `getByTestId` only. Words and styling change, and test ids don't. The ids are in the story.
- Never wait for a fixed time. Wait for what the member would see: `await expect(page.count).toHaveText("1 tool")`.
- Take tool names, loans and people from `data/`, never typed into a test.
- No `if`, loops, `forEach` or `try` in a test file. Write each case out, so a failure points at one line.

## What a good test catches

- Test both sides of every limit: the last value that is allowed and the first that is not.
- After an action, check what should have changed and what should have stayed the same.
- When a message can appear, also test that it goes away.
- When rules combine, test them together. Pick values that give a different answer if one of the rules is skipped.
- The site saves a moment after each click. Before you check that something did not happen, wait for something that did.

## Keep it quick

Reviewers are busy and the build has to stay fast.

- Write at most 3 tests for a story, and cover the main path in each.
- Leave out edge cases that are unlikely in real use.
- Stop as soon as the tests pass. Don't polish.
