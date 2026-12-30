# Wait for a tool

Page: `/waitlist`

People queue for a tool that is out. The list starts empty and is saved a moment after each change.

- **WAIT-1** Adding a name puts it at the end of the list with its place in front, such as "2. Bram Visser", and empties the box.
- **WAIT-2** A name can be on the list once, whatever its upper and lower case. Adding it again shows "Already on the list" and
  changes nothing. The message goes with the next name that is added.
- **WAIT-3** Removing someone moves everyone after them up one place.
- **WAIT-4** At most 5 people can wait. With 5, the "Add" button is off and the page says "The waitlist is full". When someone
  leaves, a name can be added again.
- **WAIT-5** "Tool is back" takes the first person off the list and shows who is next, such as "Call Amara Osei".
- **WAIT-6** "Tool is back" is off while nobody is waiting.

| Test id | What it is |
| --- | --- |
| `wait-name` | name box |
| `wait-add` | "Add" button |
| `wait-person` | one person on the list |
| `wait-remove` | "Remove" button, inside `wait-person` |
| `wait-place` | place and name, inside `wait-person` |
| `wait-error` | "Already on the list" message |
| `wait-full` | "The waitlist is full" message |
| `wait-back` | "Tool is back" button |
| `wait-call` | who to call |
