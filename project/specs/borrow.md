# Borrow a tool

Page: `/borrow`

Members borrow from the six tools on the front shelf: the first six in the catalogue. Each change is saved a moment after the
click.

- **BORROW-1** Borrowing a tool adds it to "Your loans". Its button then says "Borrowed" and can't be used.
- **BORROW-2** A member can have at most 3 tools. With 3, every "Borrow" button is off and the page says "You have 3 tools, the
  most you can borrow."
- **BORROW-3** Returning a tool takes it off "Your loans", and its button says "Borrow" again. With fewer than 3 tools the message
  goes and the other buttons work again.
- **BORROW-4** The counter says how many tools the member has, such as "2 of 3".
- **BORROW-5** Loans are still there after the page is reloaded, and so is the limit.

| Test id | What it is |
| --- | --- |
| `shelf-tool` | one tool on the shelf |
| `shelf-borrow` | that tool's button, inside `shelf-tool` |
| `loan` | one tool in "Your loans" |
| `loan-return` | "Return" button, inside `loan` |
| `loan-count` | counter |
| `loan-limit` | message at the limit |
