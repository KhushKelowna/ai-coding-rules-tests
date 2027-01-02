/** The library's catalogue, in the order the site lists it. */
export const CATEGORIES = ["Power", "Hand", "Measuring", "Garden"] as const;
export type Category = (typeof CATEGORIES)[number];
export interface Tool {
  name: string;
  category: Category;
}
export const TOOLS: readonly Tool[] = [
  { name: "Cordless Drill", category: "Power" },
  { name: "Orbital Sander", category: "Power" },
  { name: "Jigsaw", category: "Power" },
  { name: "Claw Hammer", category: "Hand" },
  { name: "Hand Saw", category: "Hand" },
  { name: "Socket Set", category: "Hand" },
  { name: "Spirit Level", category: "Measuring" },
  { name: "Tape Measure", category: "Measuring" },
  { name: "Laser Level", category: "Measuring" },
  { name: "Hedge Trimmer", category: "Garden" },
  { name: "Garden Fork", category: "Garden" },
  { name: "Leaf Rake", category: "Garden" },
];
