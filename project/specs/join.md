# Join the library

Page: `/join`

New members fill in a form. The answer comes a moment after "Join".

- **JOIN-1** The name has 2 to 40 characters, not counting spaces before or after it. Otherwise: "Enter 2 to 40 characters".
- **JOIN-2** The email has text, an @, and a dot somewhere after it. Otherwise: "Enter an email address".
- **JOIN-3** The postal code is Canadian, such as "V1Y 4N7". Lower case is fine, and so is leaving out the space. Otherwise:
  "Enter a postal code like V1Y 4N7".
- **JOIN-4** The rules have to be accepted. Otherwise: "Accept the rules to join".
- **JOIN-5** Every problem is shown at the same time, each by its own field. Once a problem is fixed, its message is gone the next
  time "Join" is clicked.
- **JOIN-6** When all is well the form is replaced by a card with "Welcome, Amara Osei" and the postal code in capitals with a
  space in the middle.

| Test id | What it is |
| --- | --- |
| `join-name`, `join-email`, `join-postal` | the text boxes |
| `join-rules` | "I accept the rules" tick box |
| `join-submit` | "Join" button |
| `join-name-error`, `join-email-error`, `join-postal-error`, `join-rules-error` | the messages |
| `card` | the new member's card |
| `card-welcome` | welcome line on the card |
| `card-postal` | postal code on the card |
