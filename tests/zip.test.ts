import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { chatFromZip, isZip, pickChatFile } from "../src/lib/zipChat";

describe("pickChatFile", () => {
  it("prefers the iPhone _chat.txt", () => {
    expect(pickChatFile(["IMG-001.jpg", "notes.txt", "_chat.txt"])).toBe("_chat.txt");
  });
  it("finds the Android chat file", () => {
    expect(pickChatFile(["WhatsApp Chat with Grade 2B.txt", "other.txt"])).toBe("WhatsApp Chat with Grade 2B.txt");
  });
  it("uses the only .txt file", () => {
    expect(pickChatFile(["chat export.txt", "photo.jpg"])).toBe("chat export.txt");
  });
  it("ignores hidden files and returns null with no chat", () => {
    expect(pickChatFile(["__MACOSX/._chat.txt", "photo.jpg"])).toBeNull();
    expect(pickChatFile(["photo.jpg"])).toBeNull();
  });
});

describe("chatFromZip", () => {
  it("reads only the chat text from a zip with media", () => {
    const zip = zipSync({
      "_chat.txt": strToU8("[22/11/2026, 18:05:00] Ms. Rao: Costume day is Tuesday"),
      "00000012-PHOTO.jpg": new Uint8Array([1, 2, 3]),
    });
    expect(chatFromZip(zip)).toEqual({ name: "_chat.txt", text: "[22/11/2026, 18:05:00] Ms. Rao: Costume day is Tuesday" });
  });
  it("returns null when there is no chat file", () => {
    expect(chatFromZip(zipSync({ "photo.jpg": new Uint8Array([1]) }))).toBeNull();
  });
});

describe("isZip", () => {
  it("spots a zip by its first bytes, whatever its name", () => {
    expect(isZip(zipSync({ "_chat.txt": strToU8("hi") }).slice(0, 4))).toBe(true);
    expect(isZip(strToU8("[23/11/2026, 09:15:22] Ms. Rao: hi").slice(0, 4))).toBe(false);
  });
});
