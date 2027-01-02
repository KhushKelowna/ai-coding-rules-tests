# Tool library tests

Playwright tests for the tool library's website. Stories are in `specs/`, one test file for each story in `tests/`.

Welcome! This is the handbook for everyone, human or AI, who works on the tool library's tests. Please read all of it before you
start. It has grown over time, and every section is here because somebody once needed it.

## About the tool library

The tool library lends tools to people in the neighbourhood. It began with one shelf in a community hall. Members borrow drills,
saws, rakes and other things they need for a weekend and would rather not buy. Volunteers run the desk on weekday evenings and on
Saturday mornings. The website replaced a paper binder, and some members still ask for the binder.

The website has six pages. Members find tools, borrow them, renew loans and wait for tools that are out. Staff work out late fees.
New members join through a form.

## Our values

- We care about quality. Quality is everyone's job.
- We leave the code better than we found it.
- We are kind in reviews. We talk about the code and not about the person who wrote it.
- We prefer simple things to clever things.
- We ask when we don't know.

## Who does what

- The test lead looks after this repository and its build.
- Developers fix the bugs that the tests find.
- Volunteers at the desk tell us what members complain about.
- The product owner writes the stories and decides what "done" means.

## Getting started

1. Install Node 22 or newer.
2. Clone the repository.
3. Run `npm install`.
4. Run the tests once before you change anything, so you know they passed.
5. Read a story, and open the page next to it.

If the install fails behind a proxy, set `HTTPS_PROXY`. If the browser can't be downloaded, ask the test lead for the mirror. On an
old laptop the first run can take a few minutes, because the browser is started cold.

## Project layout

- `specs/` has the stories.
- `data/` has the data the site uses.
- `tests/` has the tests.
- `pages/` is for page objects.
- `playwright.config.ts` has the settings. Please don't change the timeouts without talking to the test lead.

## TypeScript style

- Use `const` unless a variable really changes.
- Prefer `async` and `await` to chains of `then`.
- Two spaces of indentation, double quotes and semicolons.
- Order imports with packages first and our own files after them.
- Use `readonly` for fields that never change.
- Avoid `any`. If you don't know a type, use `unknown` and narrow it.
- File names are in lower case with dashes.
- Classes start with a capital letter. Variables and functions don't.
- Keep lines under about 120 characters.
- Delete code that is commented out. Git remembers it.

## Comments

Write a comment when the reason isn't clear from the code. Don't describe what the next line does. A comment that has gone wrong is
worse than none, so update comments along with the code.

## Naming and structure of tests

A test tells a reader what the site does. Somebody who has never seen the code should understand a failure from its title alone.

- Start every title with the id of the one criterion it tests: `test("SEARCH-4: says \"1 tool\" for one match", …)`. Every criterion
  has at least one test.
- Give every test the story's name as its only tag, such as `{ tag: "@search" }`.
- Keep a test short enough to read without scrolling.
- Set up, act and check, in that order.
- A test never depends on another test. It should pass when it runs alone.

## About Playwright

Playwright drives a real browser. It starts each test with a clean context, so cookies and storage don't carry over. It waits for an
element to be ready before it clicks. Its reports show each step, and a trace can be opened to see what the page looked like.

Useful commands:

- `npx playwright test` runs everything.
- `npx playwright test tests/search.spec.ts` runs one file.
- `npx playwright test --headed` shows the browser.
- `npx playwright test --debug` goes step by step.
- `npx playwright show-report` opens the last report.

- Put locators in a page object, `pages/<story>-page.ts`. Test files never call `page.locator` or `page.getBy…`.
- Page objects find and act. They never use `expect`: checks belong in the test, where a reader sees them.
- Find elements with `getByTestId` only. Words and styling change, and test ids don't. The ids are in the story.

## Browsers and devices

We test in Chromium. Most members use a phone, and the desk has one old laptop. Firefox and Safari are on our wish list. Don't add
browsers to the settings yet, because the build machine is small.

## Accessibility

Members of all ages use the site. Labels, focus and contrast matter. We check these by hand before each release, and there is a plan to
automate some of it next year.

## Waiting and timing

Slow tests are annoying, and tests that sometimes fail are worse. People stop believing the build.

- Never wait for a fixed time. Wait for what the member would see: `await expect(page.count).toHaveText("1 tool")`.
- If a test fails now and then, say so in the pull request. Don't just run it again.
- Tests run side by side, so they can finish in any order.

## Data

The data files hold what the site itself uses. When the catalogue changes, the files change with it.

- Take tool names, loans and people from `data/`, never typed into a test.
- Never use a real member's details. Everything in `data/people.ts` is made up.
- Prices are in Canadian dollars.
- Dates on the site are written out, such as 20 March 2027.

## Clean code

- A function does one thing.
- Don't repeat yourself, but don't build a framework for two uses either.
- Small pull requests are easier to review.
- No `if`, loops, `forEach` or `try` in a test file. Write each case out, so a failure points at one line.

## What to test

The stories say what the site should do. Each criterion has a number, and the numbers never change once a story is published.

- Test both sides of every limit: the last value that is allowed and the first that is not.
- After an action, check what should have changed and what should have stayed the same.
- When a message can appear, also test that it goes away.
- Don't test the browser or Playwright itself.
- Don't test how the page looks. We do that by eye.
- When rules combine, test them together. Pick values that give a different answer if one of the rules is skipped.
- The site saves a moment after each click. Before you check that something did not happen, wait for something that did.

## Reviews

- Every change is reviewed by one other person.
- Reviewers answer within a working day.
- Look at the tests first, and then at the page objects.
- Approve when it is good enough. It doesn't have to be how you would have written it.

## Git

- Branch names are short and say what the change is about.
- Commit messages start with a verb.
- Rebase before you merge.
- Never push to the main branch directly.
- Tag releases with the date.

## The build

The build runs on every pull request and every night. It installs the project, starts the site and runs the tests. When the nightly
build fails, whoever sees it first posts in the team channel. The build keeps its reports for two weeks.

## Releases

We release on Tuesdays. The test lead checks the nightly build, tries the site on a phone and tells the desk what is new. We don't
release in the week of the tool sale, because the desk is too busy to answer questions.

## Security

- Never commit passwords or keys.
- Report anything odd to the test lead.
- The site has no payments. Fees are paid at the desk.

## Words we use

- **Member**: someone who can borrow.
- **Volunteer**: a member who helps at the desk.
- **Loan**: a tool that a member has at home.
- **Shelf**: the tools that can be taken today.
- **Waitlist**: the people who want a tool that is out.
- **Desk**: the counter in the community hall, and the people behind it.

## History

- The first tests were recorded with a browser plugin. We threw them away.
- For a while the tests ran against the live site. The desk got strange bookings, so we stopped.
- The stories got numbers after two people had tested the same thing.

## Questions people ask

**Can I add a package?** Ask the test lead. Most of the time Playwright already does it.

**Where do screenshots go?** Playwright puts them in `test-results/`. Don't commit them.

**The site is down, what now?** The tests use a copy, so the live site doesn't matter to them.

**Who do I ask about a story?** The product owner. Write the answer into the story, so that nobody has to ask again.

## Thank you

Thanks for reading this far, and for helping to keep the tool library running.
