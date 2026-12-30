# Find a tool

Page: `/search`

Members look for a tool by name, by category or both. Results reload a moment after each change.

- **SEARCH-1** At first the page lists all 12 tools in catalogue order.
- **SEARCH-2** Typing in the search box keeps the tools whose name contains the text anywhere. Upper and lower case count as the
  same, and spaces before or after the text are ignored.
- **SEARCH-3** Choosing a category keeps the tools in it. Text and category work together: a tool has to match both.
- **SEARCH-4** The count above the list says how many tools are shown: "1 tool", or "5 tools" for any other number.
- **SEARCH-5** When nothing matches, "No tools found" is shown. It is gone again as soon as something matches.
- **SEARCH-6** "Clear" empties the search box, sets the category back to "All" and lists every tool.

| Test id | What it is |
| --- | --- |
| `search-text` | search box |
| `search-category` | category menu: All, Power, Hand, Measuring, Garden |
| `search-clear` | "Clear" button |
| `search-count` | count above the list |
| `search-result` | one listed tool; its text is the tool's name |
| `search-empty` | "No tools found" message |
