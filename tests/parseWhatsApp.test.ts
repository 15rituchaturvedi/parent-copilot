import { describe, expect, it } from "vitest";
import { parseWhatsAppChat } from "../src/lib/parseWhatsApp";
import { GRADE2B_CHAT as SAMPLE_CHAT } from "./fixtures/grade2b";

describe("parseWhatsAppChat", () => {
  it("reads Android lines with DD/MM dates", () => {
    const [m] = parseWhatsAppChat("23/11/2026, 09:15 - Ms. Rao: Good morning");
    expect(m.sender).toBe("Ms. Rao");
    expect(m.text).toBe("Good morning");
    expect(m.sentAt).toEqual(new Date(2026, 10, 23, 9, 15));
  });

  it("reads iPhone lines with seconds, AM/PM and invisible characters", () => {
    const [m] = parseWhatsAppChat("‎[03/12/26, 4:05:09 PM] Neha: Received");
    expect(m.sender).toBe("Neha");
    expect(m.sentAt).toEqual(new Date(2026, 11, 3, 16, 5));
  });

  it("joins multi-line messages", () => {
    const msgs = parseWhatsAppChat("23/11/2026, 09:15 - Ms. Rao: Line one\nLine two\n23/11/2026, 09:16 - Neha: Ok");
    expect(msgs).toHaveLength(2);
    expect(msgs[0].text).toBe("Line one\nLine two");
  });

  it("marks system and media lines", () => {
    const msgs = parseWhatsAppChat(
      "23/11/2026, 09:00 - Ms. Rao created group \"2B\"\n23/11/2026, 09:01 - Ms. Rao: <Media omitted>\n[23/11/2026, 09:02:00] Neha: image omitted",
    );
    expect(msgs[0].isSystem).toBe(true);
    expect(msgs[1].isMedia).toBe(true);
    expect(msgs[2].isMedia).toBe(true);
  });

  it("returns nothing for a file that is not a WhatsApp export", () => {
    expect(parseWhatsAppChat("Hello, this is just a note.")).toHaveLength(0);
  });

  it("parses the whole sample chat", () => {
    const msgs = parseWhatsAppChat(SAMPLE_CHAT);
    expect(msgs).toHaveLength(29);
    expect(msgs[2].text).toContain("\nReminder: Fancy Dress Day");
  });
});

describe("sample export files", () => {
  it("Android and iPhone versions of the same chat parse the same way", async () => {
    const { readFileSync } = await import("node:fs");
    const android = parseWhatsAppChat(readFileSync("samples/grade2b-android.txt", "utf8"));
    const iphone = parseWhatsAppChat(readFileSync("samples/grade2b-iphone.txt", "utf8"));
    expect(iphone).toEqual(android);
  });
});

describe("month-first dates (phones set to US English)", () => {
  it("reads 12/22/26 as 22 December 2026", () => {
    const chat = [
      "12/20/26, 9:00 AM - Ms. Rao: Good morning",
      "12/22/26, 1:40 PM - Ritu: Pay the Airtel bill by December 28.",
    ].join("\n");
    const [a, b] = parseWhatsAppChat(chat);
    expect(a.sentAt.getMonth()).toBe(11);
    expect(a.sentAt.getDate()).toBe(20);
    expect(b.sentAt.getFullYear()).toBe(2026);
    expect(b.sentAt.getDate()).toBe(22);
    expect(b.sentAt.getHours()).toBe(13);
  });

  it("keeps day-first when the file shows a day above 12 first", () => {
    const [m] = parseWhatsAppChat("22/12/2026, 13:40 - Ritu: hello");
    expect(m.sentAt.getMonth()).toBe(11);
    expect(m.sentAt.getDate()).toBe(22);
  });

  it("stays day-first when every date could be either", () => {
    const [m] = parseWhatsAppChat("05/12/2026, 10:00 - Ritu: hello");
    expect(m.sentAt.getMonth()).toBe(11);
    expect(m.sentAt.getDate()).toBe(5);
  });
});
