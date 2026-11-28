"use client";

/*
  The whole app lives on this one page. It shows one of four screens:

    home  ->  processing  ->  results  <->  detail

  All data stays in React state in the browser. Nothing is uploaded or saved,
  so refreshing the page starts again.
*/

import { useState } from "react";
import HomeScreen from "@/components/HomeScreen";
import ProcessingScreen, { type ProcessingStep } from "@/components/ProcessingScreen";
import ResultsScreen from "@/components/ResultsScreen";
import DetailScreen from "@/components/DetailScreen";
import { parseWhatsAppChat } from "@/lib/parseWhatsApp";
import { analyzeChat } from "@/lib/mockAnalyze";
import { startOfDay } from "@/lib/dates";
import { SAMPLE_CHAT, SAMPLE_CHAT_NAME } from "@/data/sampleChat";
import type { ActionItem, ChatMessage, ItemStatus } from "@/lib/types";

type Screen =
  | { name: "home" }
  | { name: "processing"; step: ProcessingStep }
  | { name: "results" }
  | { name: "detail"; itemId: string };

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB is far bigger than a text-only export

export default function Page() {
  const [screen, setScreen] = useState<Screen>({ name: "home" });
  const [error, setError] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [items, setItems] = useState<ActionItem[]>([]);
  const [statuses, setStatuses] = useState<Record<string, ItemStatus>>({});

  // Dates on the cards are shown relative to the last message in the chat.
  const lastMessage = messages[messages.length - 1];
  const asOf = lastMessage ? startOfDay(lastMessage.sentAt) : null;

  function goTo(next: Screen) {
    setScreen(next);
    window.scrollTo({ top: 0 });
  }

  async function processChat(text: string, name: string) {
    setError(null);
    setFileName(name);
    setStatuses({});
    goTo({ name: "processing", step: "parsing" });

    await wait(400); // so the step is visible
    const parsed = parseWhatsAppChat(text);
    if (parsed.length === 0) {
      setError(
        "This file doesn't look like a WhatsApp chat. Export the chat again with “Without media” and upload the .txt file.",
      );
      goTo({ name: "home" });
      return;
    }
    setMessages(parsed);

    goTo({ name: "processing", step: "analyzing" });
    const found = await analyzeChat(parsed);
    setItems(found);
    goTo({ name: "results" });
  }

  async function handleFile(file: File) {
    if (file.name.toLowerCase().endsWith(".zip")) {
      setError("That's a .zip file. Open it first, then upload the _chat.txt file inside.");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".txt") && file.type !== "text/plain") {
      setError("Please upload the .txt file from a WhatsApp export. Photos, PDFs and audio aren't supported.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setError("That file is over 10 MB. Export the chat “Without media” and try again.");
      return;
    }
    processChat(await file.text(), file.name);
  }

  function setStatus(itemId: string, status: ItemStatus) {
    setStatuses((current) => ({ ...current, [itemId]: status }));
  }

  const peopleCount = new Set(messages.map((m) => m.sender).filter(Boolean)).size;
  const openItem = screen.name === "detail" ? items.find((i) => i.id === screen.itemId) : undefined;

  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-5 px-4 pt-6 pb-16">
      <Logo />

      {screen.name === "home" && (
        <HomeScreen error={error} onFileChosen={handleFile} onTrySample={() => processChat(SAMPLE_CHAT, SAMPLE_CHAT_NAME)} />
      )}

      {screen.name === "processing" && (
        <ProcessingScreen fileName={fileName} step={screen.step} messageCount={messages.length} peopleCount={peopleCount} />
      )}

      {screen.name === "results" && asOf && (
        <ResultsScreen
          items={items}
          messages={messages}
          statuses={statuses}
          asOf={asOf}
          onOpenItem={(itemId) => goTo({ name: "detail", itemId })}
          onSetStatus={setStatus}
          onStartOver={() => goTo({ name: "home" })}
        />
      )}

      {openItem && asOf && (
        <DetailScreen
          item={openItem}
          messages={messages}
          status={statuses[openItem.id] ?? "open"}
          asOf={asOf}
          onBack={() => goTo({ name: "results" })}
          onSetStatus={(status) => setStatus(openItem.id, status)}
        />
      )}
    </main>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function Logo() {
  return (
    <div className="flex items-center gap-2.5 text-[17px] font-bold text-brand">
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect x="1" y="1" width="26" height="26" rx="8" className="fill-brand" />
        <path d="M8 9h12M8 14h8M8 19h5" stroke="white" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="20" cy="19" r="3" className="fill-soon" />
      </svg>
      Parent Copilot
    </div>
  );
}
