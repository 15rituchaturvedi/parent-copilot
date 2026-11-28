// Shared types used across the app.

/** One message from the WhatsApp export, after parsing. */
export type ChatMessage = {
  id: number; // position in the chat, starting at 0
  sentAt: Date;
  sender: string | null; // null for system lines like "X created group"
  text: string;
  isSystem: boolean; // "Messages are end-to-end encrypted", "X added Y", ...
  isMedia: boolean; // "<Media omitted>", "image omitted", ...
};

/** The kinds of things a parent might need to know about. */
export type Category =
  | "deadline"
  | "event"
  | "bring"
  | "form"
  | "payment"
  | "homework"
  | "schedule_change"
  | "reminder";

/** red = in the next 2 days, orange = this week, later = everything else. */
export type Urgency = "red" | "orange" | "later";

/** What the parent decided to do with an item on the results screen. */
export type ItemStatus = "open" | "confirmed" | "dismissed";

/** One thing the analysis surfaced. The real AI will return this same shape. */
export type ActionItem = {
  id: string;
  title: string; // e.g. "Costume Day"
  category: Category;
  date: string | null; // "YYYY-MM-DD", or null if the chat gives no date
  isDueDate: boolean; // true: do it BY the date. false: it happens ON the date.
  action: string; // what the parent should do, in one sentence
  changedFrom: string | null; // e.g. "Thursday" when a later message changed it
  sourceMessageIds: number[]; // most important (usually the latest) first
};
