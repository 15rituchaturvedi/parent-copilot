// Shared types used across the app.

/** One message from the WhatsApp export, after parsing. */
export type ChatMessage = {
  id: number; // position in the chat, starting at 0
  sentAt: Date;
  sender: string | null; // null for system lines like "X created group"
  text: string;
  isSystem: boolean; // "Messages are end-to-end encrypted", "X added Y", ...
  isMedia: boolean; // "<Media omitted>", "image omitted", ...
  group?: string; // the WhatsApp group, once a child has more than one chat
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

/** One thing the analysis surfaced. The AI and the keyword demo both return this shape. */
export type ActionItem = {
  id: string;
  title: string; // e.g. "Costume Day"
  category: Category;
  date: string | null; // "YYYY-MM-DD", or null if the chat gives no date
  isDueDate: boolean; // true: do it BY the date. false: it happens ON the date.
  action: string; // what the parent should do, in one sentence
  changedFrom: string | null; // e.g. "Thursday" when a later message changed it
  sourceMessageIds: number[]; // most important (usually the latest) first
  group?: string; // the WhatsApp group it came from (older saves: missing)
};

/** A child the parent registered. */
export type Child = {
  id: string;
  name: string;
  grade: string;
  school: string;
  avatar?: string; // an id from AVATARS in lib/avatars.ts (missing = first letter of the name)
  colour?: string; // an id from COLOURS in lib/avatars.ts (missing = picked by position)
};

/** The parent and their children, saved on this device. */
export type Profile = {
  parentName: string;
  children: Child[];
};

/** The last analysed chat for one child, saved on this device. */
export type ChildBrief = {
  fileName: string;
  asOf: string; // "YYYY-MM-DD": the day of the last message in the chat
  addedOn?: string; // "YYYY-MM-DD": the day the parent uploaded it (older saved briefs: missing)
  messageCount: number;
  peopleCount: number;
  items: ActionItem[];
  analysis?: "ai" | "demo"; // how the items were found (older saved briefs: demo)
  statuses: Record<string, ItemStatus>;
  // Only the messages the items point to, plus a few around each, to keep storage small.
  messages: ChatMessage[];
  // The WhatsApp groups this brief was built from, one entry per group (older saves: missing).
  groups?: {
    name: string;
    fileName: string;
    asOf: string;
    addedOn?: string;
    messageCount: number;
    peopleCount: number;
    analysis?: "ai" | "demo"; // how this group's items were found (older saves: the brief's)
  }[];
};
