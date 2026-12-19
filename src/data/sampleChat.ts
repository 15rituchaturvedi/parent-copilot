/*
  A realistic, made-up LKG class WhatsApp group, in the Android export format.
  Its dates move so the chat always ends today: each line says how many days
  before today it was sent ({-3}), and dates the teacher mentions say how many
  days after today they fall ({+5}).
*/
export const SAMPLE_CHAT_NAME = "WhatsApp Chat with LKG Sunflowers Parents.txt";

const TEMPLATE = `{-6}, 08:02 - Messages and calls are end-to-end encrypted. Only people in this chat can read, listen to, or share them.
{-6}, 08:02 - Ms. Shalini (Class Teacher) created group "LKG Sunflowers Parents"
{-6}, 18:40 - Ms. Shalini: Good evening parents 🙏 Our Fruit Day is on {+5:date}. Please send one cut fruit in a small box and dress your child in red or yellow.
{-6}, 18:44 - Anjali (Aarav's mom): Thank you ma'am 🙏
{-6}, 18:45 - Rohit Mehta: 👍
{-5}, 07:55 - Ms. Shalini: Snack rota for this week: Monday Aarav, Tuesday Kiara, Wednesday Vihaan. Please send a healthy snack for 25 children.
{-5}, 08:03 - Neha: Noted ma'am
{-4}, 13:15 - Ms. Shalini: <Media omitted>
{-4}, 13:16 - Ms. Shalini: Show and Tell is on {+1:date}. Topic is "My favourite toy". Please send the toy in a bag with your child's name on it.
{-4}, 20:01 - Rohit Mehta: Happy birthday Kiara!! 🎂🎉
{-4}, 20:03 - Priya S: Happy birthday Kiara 🎈
{-3}, 11:05 - School Office: Dear parents, the PTM for LKG is on {+6:date}, 9 am to 11 am. Please bring the child's progress file.
{-3}, 11:30 - Neha: Can grandparents attend?
{-3}, 11:42 - School Office: Yes, any one parent or guardian can attend.
{-2}, 09:00 - Ms. Shalini: Please send an extra set of clothes in the bag. We are doing water play next week.
{-2}, 09:05 - Rohit Mehta: Ok ma'am
{-1}, 07:45 - Ms. Shalini: Correction: Fruit Day is moved to {+4:date}, not {+5:date}. Colours stay the same.
{-1}, 07:47 - Anjali (Aarav's mom): Thank you ma'am
{0}, 16:20 - Ms. Shalini: Tomorrow children must wear their sports uniform and bring a water bottle with their name on it. We have a sports practice.
{0}, 16:24 - Anjali (Aarav's mom): Noted, thanks for letting us know
{0}, 16:40 - Rohit Mehta: Does anyone have a spare name sticker? 😅
{0}, 19:30 - Ms. Shalini: Please sign the art activity consent form in the diary and send it back tomorrow.
{0}, 20:10 - School Office: The Annual Day costume fee of ₹300 is to be paid on the school app by {+8:date}.`;

const pad = (n: number) => String(n).padStart(2, "0");
const ddmmyyyy = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
const dayMonth = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

function shifted(today: Date, days: number): Date {
  const d = new Date(today);
  d.setDate(d.getDate() + days);
  return d;
}

/** The sample chat with real dates, ending today. */
export function sampleChat(today = new Date()): string {
  return TEMPLATE.replace(/\{([+-]?\d+)(:date)?\}/g, (_, days: string, asText?: string) =>
    asText ? dayMonth(shifted(today, Number(days))) : ddmmyyyy(shifted(today, Number(days))),
  );
}
