# Work out a late fee

Page: `/late-fee`

Staff work out what a member owes for a tool that came back late. The answer appears a moment after the click.

- **FEE-1** The first 2 days late are free.
- **FEE-2** After that each further day costs $0.50 for a small tool and $2.00 for a large tool. A small tool 3 days late costs
  $0.50.
- **FEE-3** A fee is never more than $20.00.
- **FEE-4** Volunteers pay half. The $20.00 limit is applied first, and then the fee is halved.
- **FEE-5** Days late is a whole number from 0 to 365. Anything else shows "Enter a whole number from 0 to 365" and no fee, also
  when a fee was shown before.
- **FEE-6** The fee is shown in dollars and cents, such as "$3.50" or "$0.00".

| Test id | What it is |
| --- | --- |
| `fee-days` | days late (text box) |
| `fee-size` | size menu: Small, Large |
| `fee-volunteer` | "Volunteer" tick box |
| `fee-submit` | "Work out fee" button |
| `fee-amount` | the fee |
| `fee-error` | the error message |
