import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { readChatFile } from "../src/lib/chatFile";
import { fileSize, shareErrorMessage } from "../src/lib/sharedFile";

const CHAT = "[22/11/2026, 18:05:00] Ms. Rao: Costume day is Tuesday";

describe("readChatFile", () => {
  it("reads a .txt export", async () => {
    const result = await readChatFile(new File([CHAT], "WhatsApp Chat with 2B.txt", { type: "text/plain" }));
    expect(result).toEqual({ ok: true, name: "WhatsApp Chat with 2B.txt", text: CHAT });
  });

  it("reads a zip even when it isn't named or labelled as one", async () => {
    const zip = zipSync({ "_chat.txt": strToU8(CHAT), "PHOTO.jpg": new Uint8Array([1, 2, 3]) });
    const result = await readChatFile(new File([zip as BlobPart], "shared-file", { type: "" }));
    expect(result).toEqual({ ok: true, name: "_chat.txt", text: CHAT });
  });

  it("names an iPhone zip's chat after the zip, since the chat inside is always _chat.txt", async () => {
    const zip = zipSync({ "_chat.txt": strToU8(CHAT) });
    const result = await readChatFile(new File([zip as BlobPart], "WhatsApp Chat - LKG Class.zip", { type: "application/zip" }));
    expect(result).toEqual({ ok: true, name: "WhatsApp Chat - LKG Class.zip", text: CHAT });
  });

  it("refuses an empty file", async () => {
    expect(await readChatFile(new File([], "chat.txt"))).toMatchObject({ ok: false, message: expect.stringContaining("empty") });
  });

  it("refuses a .zip that isn't really a zip", async () => {
    expect(await readChatFile(new File(["not a zip"], "chat.zip", { type: "application/zip" }))).toMatchObject({ ok: false });
  });

  it("refuses photos and binary files named .txt", async () => {
    expect(await readChatFile(new File([new Uint8Array([1])], "photo.jpg", { type: "image/jpeg" }))).toMatchObject({ ok: false });
    expect(await readChatFile(new File([new Uint8Array([0x7f, 0x45, 0x4c, 0x46, 0, 0, 1])], "chat.txt", { type: "text/plain" }))).toMatchObject({
      ok: false,
    });
  });

  it("refuses a zip whose chat would unpack to more than 10 MB", async () => {
    const zip = zipSync({ "_chat.txt": new Uint8Array(11 * 1024 * 1024).fill(65) });
    expect(await readChatFile(new File([zip as BlobPart], "chat.zip"))).toMatchObject({ ok: false, message: expect.stringContaining("over 10 MB") });
  });

  it("refuses a zip with no chat inside", async () => {
    const zip = zipSync({ "photo.jpg": new Uint8Array([1]) });
    expect(await readChatFile(new File([zip as BlobPart], "chat.zip"))).toMatchObject({ ok: false, message: expect.stringContaining("No chat file") });
  });
});

describe("shared file helpers", () => {
  it("explains each share problem in plain words", () => {
    expect(shareErrorMessage("too-many")).toBe("Please share one chat at a time.");
    expect(shareErrorMessage("unsupported")).toContain("Without media");
    expect(shareErrorMessage("something-else")).toContain("share it again");
  });
  it("shows file sizes in KB or MB", () => {
    expect(fileSize(500)).toBe("1 KB");
    expect(fileSize(180 * 1024)).toBe("180 KB");
    expect(fileSize(2.4 * 1024 * 1024)).toBe("2.4 MB");
  });
});

describe("pickSharedChat", () => {
  it("skips a .txt that isn't a chat and uses the zip that holds one", async () => {
    const { pickSharedChat } = await import("../src/lib/chatFile");
    const { GRADE2B_CHAT: SAMPLE_CHAT } = await import("./fixtures/grade2b");
    const zip = zipSync({ "WhatsApp Chat with 2B.txt": strToU8(SAMPLE_CHAT) });
    const picked = await pickSharedChat([new File(["Shared from WhatsApp"], "note.txt"), new File([zip as BlobPart], "WhatsApp Chat with 2B.zip")]);
    expect(picked.ok && picked.file.name).toBe("WhatsApp Chat with 2B.zip");
  });
  it("says why when nothing is a chat", async () => {
    const { pickSharedChat } = await import("../src/lib/chatFile");
    expect(await pickSharedChat([new File(["hello"], "note.txt")])).toMatchObject({ ok: false });
  });
});
