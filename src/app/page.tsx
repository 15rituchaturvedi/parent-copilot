"use client";

/*
  The whole app lives on this one page. The flow is:

    first visit:  profile  ->  welcome
    after that:   welcome  ->  child (upload or brief)  ->  processing  ->  brief  <->  detail

  Everything after the welcome screen is about one child. The profile and
  each child's brief are saved in this browser (see lib/storage.ts).
*/

import { useEffect, useState } from "react";
import AppHeader from "@/components/AppHeader";
import ProfileScreen from "@/components/ProfileScreen";
import { capitalise, firstName } from "@/lib/labels";
import WelcomeScreen, { type ChildCounts } from "@/components/WelcomeScreen";
import UploadPanel from "@/components/UploadPanel";
import ProcessingScreen, { type ProcessingStep } from "@/components/ProcessingScreen";
import BriefScreen, { type BriefTab } from "@/components/BriefScreen";
import DetailScreen from "@/components/DetailScreen";
import { parseWhatsAppChat } from "@/lib/parseWhatsApp";
import { analyzeChat, isAiEnabled, recentMessages } from "@/lib/analyze";
import { chatFromZip, isZip } from "@/lib/zipChat";
import { groupItems } from "@/lib/brief";
import { fromIsoDate, toIsoDate } from "@/lib/dates";
import { deleteBrief, keepNeededMessages, loadBrief, loadProfile, saveBrief, saveProfile } from "@/lib/storage";
import { SAMPLE_CHAT, SAMPLE_CHAT_NAME } from "@/data/sampleChat";
import type { ChildBrief, ItemStatus, Profile } from "@/lib/types";

type View =
  | { name: "loading" }
  | { name: "profile" }
  | { name: "welcome" }
  | { name: "child"; childId: string } // shows the upload panel or the brief
  | { name: "processing"; childId: string; step: ProcessingStep }
  | { name: "detail"; childId: string; itemId: string };

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB is far bigger than a text-only export
const MAX_ZIP_SIZE = 200 * 1024 * 1024; // a zip can include photos and voice notes, which we skip

export default function Page() {
  const [view, setView] = useState<View>({ name: "loading" });
  const [profile, setProfile] = useState<Profile | null>(null);
  const [briefs, setBriefs] = useState<Record<string, ChildBrief | null>>({});
  const [error, setError] = useState<string | null>(null);
  const [briefTab, setBriefTab] = useState<BriefTab>("todo"); // kept here so it survives opening an item
  const [greeting, setGreeting] = useState("Hello");
  const [processing, setProcessing] = useState({ fileName: "", messageCount: 0, peopleCount: 0 });
  const [aiEnabled, setAiEnabled] = useState(false);
  const [aiProblem, setAiProblem] = useState<string | null>(null); // why the last chat got demo results

  // On first load, read what's saved in this browser.
  useEffect(() => {
    const saved = loadProfile();
    const savedBriefs: Record<string, ChildBrief | null> = {};
    for (const child of saved?.children ?? []) savedBriefs[child.id] = loadBrief(child.id);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- browser storage can only be read after the page loads
    setProfile(saved);
    setBriefs(savedBriefs);
    setView(saved ? { name: "welcome" } : { name: "profile" });
    isAiEnabled().then(setAiEnabled); // changes the privacy note on the upload screen
  }, []);

  function goTo(next: View) {
    setView(next);
    window.scrollTo({ top: 0 });
  }

  function handleSaveProfile(next: Profile) {
    // Forget saved briefs of children that were removed.
    for (const child of profile?.children ?? []) {
      if (!next.children.some((c) => c.id === child.id)) deleteBrief(child.id);
    }
    saveProfile(next);
    setProfile(next);
    goTo({ name: "welcome" });
  }

  function openChild(childId: string) {
    const hour = new Date().getHours();
    // Uses the phone's own clock. Late at night (10 pm to 5 am) it just says "Hi".
    setGreeting(hour < 5 || hour >= 22 ? "Hi" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening");
    setError(null);
    setAiProblem(null);
    setBriefTab("todo");
    goTo({ name: "child", childId });
  }

  async function processChat(childId: string, text: string, fileName: string) {
    setError(null);
    setProcessing({ fileName, messageCount: 0, peopleCount: 0 });
    goTo({ name: "processing", childId, step: "parsing" });

    await wait(400); // so the step is visible
    const messages = parseWhatsAppChat(text);
    if (messages.length === 0) {
      setError("This file doesn't look like a WhatsApp chat. Export the chat again with “Without media” and upload the .txt file.");
      goTo({ name: "child", childId });
      return;
    }
    const peopleCount = new Set(messages.map((m) => m.sender).filter(Boolean)).size;
    setProcessing({ fileName, messageCount: messages.length, peopleCount });

    goTo({ name: "processing", childId, step: "analyzing" });
    const recent = recentMessages(messages); // only the last 30 days, for a quicker answer
    const { items, mode, problem } = await analyzeChat(recent);

    const brief: ChildBrief = {
      fileName,
      asOf: toIsoDate(messages[messages.length - 1].sentAt),
      addedOn: toIsoDate(new Date()),
      messageCount: recent.length,
      peopleCount,
      items,
      analysis: mode,
      statuses: {},
      messages: keepNeededMessages(messages, items.flatMap((i) => i.sourceMessageIds)),
    };
    if (!saveBrief(childId, brief)) {
      setError("Couldn't save these results on this device, so they'll be gone if you leave the page.");
    }
    setAiProblem(problem);
    setBriefTab("todo");
    setBriefs((all) => ({ ...all, [childId]: brief }));
    goTo({ name: "child", childId });
  }

  async function handleFile(childId: string, file: File) {
    // Phones don't always name or label a zip as ".zip", so we check the
    // file's first bytes instead: every zip file starts with "PK".
    const start = new Uint8Array(await file.slice(0, 4).arrayBuffer());
    if (isZip(start)) {
      if (file.size > MAX_ZIP_SIZE) return setError("That zip is over 200 MB. Export the chat again with “Without media” and try again.");
      let chat: { name: string; text: string } | null = null;
      try {
        chat = chatFromZip(new Uint8Array(await file.arrayBuffer()));
      } catch {
        return setError("Couldn't open that zip file. Try exporting the chat again.");
      }
      if (!chat) return setError("No chat file found in that zip. It should contain a .txt file from WhatsApp.");
      return processChat(childId, chat.text, chat.name);
    }
    if (/^(image|video|audio)\//.test(file.type) || file.type === "application/pdf") {
      return setError("Please upload the .zip or .txt file from a WhatsApp export. Photos, PDFs and audio aren't supported.");
    }
    if (file.size > MAX_FILE_SIZE) return setError("That file is over 10 MB. Export the chat “Without media” and try again.");
    processChat(childId, await file.text(), file.name);
  }

  function setStatus(childId: string, itemId: string, status: ItemStatus) {
    const brief = briefs[childId];
    if (!brief) return;
    const next = { ...brief, statuses: { ...brief.statuses, [itemId]: status } };
    saveBrief(childId, next);
    setBriefs((all) => ({ ...all, [childId]: next }));
  }

  // ---------- what to show ----------

  const childId = "childId" in view ? view.childId : null;
  const child = profile?.children.find((c) => c.id === childId);
  const brief = childId ? briefs[childId] : null;
  const inChild = Boolean(child);

  let content: React.ReactNode = null;

  if (view.name === "profile") {
    content = <ProfileScreen initial={profile} onSave={handleSaveProfile} />;
  } else if (view.name === "welcome" && profile) {
    // For each child: how many open items need action now and how many are coming up (null = no chat yet).
    const savedCounts: Record<string, ChildCounts | null> = {};
    for (const c of profile.children) {
      const b = briefs[c.id];
      if (!b) {
        savedCounts[c.id] = null;
        continue;
      }
      const open = b.items.filter((i) => (b.statuses[i.id] ?? "open") === "open");
      const groups = groupItems(open, fromIsoDate(b.asOf));
      savedCounts[c.id] = {
        needsAction: groups.needsAction.length,
        upcoming: groups.upcoming.length,
        total: open.length,
        addedOn: b.addedOn,
        lastMessage: b.asOf,
      };
    }
    content = (
      <WelcomeScreen profile={profile} savedCounts={savedCounts} onOpenChild={openChild} onEditProfile={() => goTo({ name: "profile" })} />
    );
  } else if (view.name === "processing") {
    content = <ProcessingScreen step={view.step} {...processing} />;
  } else if (view.name === "child" && child && profile) {
    content = brief ? (
      <BriefScreen
        childName={capitalise(child.name)}
        parentName={firstName(profile.parentName)}
        greeting={greeting}
        brief={brief}
        aiProblem={aiProblem}
        error={error}
        onOpenItem={(itemId) => goTo({ name: "detail", childId: child.id, itemId })}
        onSetStatus={(itemId, status) => setStatus(child.id, itemId, status)}
        onFileChosen={(file) => handleFile(child.id, file)}
        tab={briefTab}
        onTabChange={setBriefTab}
      />
    ) : (
      <UploadPanel
        childName={capitalise(child.name)}
        aiEnabled={aiEnabled}
        error={error}
        onFileChosen={(file) => handleFile(child.id, file)}
        onTrySample={() => processChat(child.id, SAMPLE_CHAT, SAMPLE_CHAT_NAME)}
      />
    );
  } else if (view.name === "detail" && child && brief) {
    const item = brief.items.find((i) => i.id === view.itemId);
    if (item) {
      content = (
        <DetailScreen
          item={item}
          messages={brief.messages}
          status={brief.statuses[item.id] ?? "open"}
          asOf={fromIsoDate(brief.asOf)}
          childName={capitalise(child.name)}
          onSetStatus={(status) => setStatus(child.id, item.id, status)}
        />
      );
    }
  }

  return (
    <>
      {/* One back button: from an item it goes to the child's notifications, otherwise to the overview. */}
      <AppHeader
        backLabel={view.name === "detail" ? "Back to notifications" : inChild ? "Back to overview" : undefined}
        onBack={() => (view.name === "detail" ? goTo({ name: "child", childId: view.childId }) : goTo({ name: "welcome" }))}
      />
      <main className="mx-auto flex w-full max-w-md md:max-w-3xl lg:max-w-6xl flex-col gap-5 px-4 pt-5 pb-16">{content}</main>
    </>
  );
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
