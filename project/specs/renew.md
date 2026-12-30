# Renew a loan

Page: `/renew`

A member keeps a tool longer. The page starts with the loans in `data/loans.ts`, and its date is always 20 March 2027. Each change
shows a moment after the click.

- **RENEW-1** Renewing moves the due date 7 days on from the old due date, not from today.
- **RENEW-2** Each loan can be renewed 2 times. The page shows "2 renewals left", then "1 renewal left", then "No renewals left"
  with the button off.
- **RENEW-3** A loan that someone is waiting for can't be renewed. It shows "Someone is waiting" and its button is off.
- **RENEW-4** An overdue loan can't be renewed. It shows "Overdue" and its button is off. A loan due today is not overdue.
- **RENEW-5** "Renew all" renews every loan that can be renewed and leaves the others as they are.
- **RENEW-6** After "Renew all" the page says how many loans were renewed, such as "2 loans renewed" or "1 loan renewed".

| Test id | What it is |
| --- | --- |
| `renew-loan` | one loan |
| `renew-tool` | the tool's name, inside `renew-loan` |
| `renew-due` | due date such as "27 March 2027", inside `renew-loan` |
| `renew-status` | renewals left, or why not, inside `renew-loan` |
| `renew-button` | "Renew" button, inside `renew-loan` |
| `renew-all` | "Renew all" button |
| `renew-summary` | how many were renewed |
