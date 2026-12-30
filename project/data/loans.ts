/** The loans the renewals page starts with. The page's date is always 20 March 2027. */
export interface Loan {
  tool: string;
  due: string;
  /** Someone is on the waitlist for this tool. */
  waiting: boolean;
}
export const LOANS: readonly Loan[] = [
  { tool: "Cordless Drill", due: "27 March 2027", waiting: false },
  { tool: "Hand Saw", due: "20 March 2027", waiting: false },
  { tool: "Laser Level", due: "24 March 2027", waiting: true },
  { tool: "Leaf Rake", due: "19 March 2027", waiting: false },
];
