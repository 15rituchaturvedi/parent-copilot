"use client";

/*
  The whole app lives on this one page. The flow is:

    first visit:  profile  ->  welcome
    after that:   welcome  ->  child (upload or brief)  ->  processing  ->  brief  <->  detail

  Everything after the welcome screen is about one child. The profile and
  each child's brief are saved in this browser (see lib/storage.ts).
*/

import { useEffect, useRef, useState } from "react";
import AppHeader from "@/components/AppHeader";
import ProfileScreen from "@/components/ProfileScreen";
import { capitalise, firstName } from "@/lib/labels";
import WelcomeScreen, { type ChildCounts } from "@/components/WelcomeScreen";
import UploadPanel from "@/components/UploadPanel";
import ProcessingScreen, { type ProcessingStep } from "@/components/ProcessingScreen";
import BriefScreen, { type BriefTab } from "@/components/BriefScreen";
import DetailScreen from "@/components/DetailScreen";
import EditChildScreen, { EditParentScreen } from "@/components/EditChildScreen";
import { parseWhatsAppChat } from "@/lib/parseWhatsApp";
import { RECENT_DAYS, analyzeChat, dropOldItems, isAiEnabled, recentMessages } from "@/lib/analyze";
import { pickSharedChat, readChatFile } from "@/lib/chatFile";
import { clearSharedFile, loadSharedFiles, shareErrorMessage } from "@/lib/sharedFile";
import ShareConfirmScreen from "@/components/ShareConfirmScreen";
import { comingUp, groupItems } from "@/lib/brief";
import { fromIsoDate, shortDay, toIsoDate } from "@/lib/dates";
import { goBack, pushScreen, replaceScreen, screenFromState, type NavScreen } from "@/lib/navHistory";
import { briefGroups, groupNameFromFile, hasGroupName, keepSavedList, mergeChat } from "@/lib/groups";
import GroupPickerScreen from "@/components/GroupPickerScreen";
import { deleteBrief, keepNeededMessages, loadBrief, loadProfile, saveBrief, saveProfile } from "@/lib/storage";
import { DoodlePattern } from "@/components/Doodles";
import { sampleChat, SAMPLE_CHAT_NAME } from "@/data/sampleChat";
import type { Child, ChildBrief, ItemStatus, Profile } from "@/lib/types";

type View =
  | { name: "loading" }
  | { name: "profile" }
  | { name: "welcome" }
  | { name: "child"; childId: string } // shows the upload panel or the brief
  | { name: "processing"; childId: string; step: ProcessingStep }
  | { name: "detail"; childId: string; itemId: string; fromOverview?: boolean } // fromOverview: opened from "Coming up"
  | { name: "editChild"; childId: string | null } // null = adding a new child
  | { name: "editParent" }
  | { name: "whichGroup"; childId: string; text: string; fileName: string; sample: boolean } // file doesn't name its group
  | ({ name: "shared" } & SharedChat); // a chat shared from WhatsApp, waiting for the parent to confirm

/** A chat file shared to Bellara from Android's Share menu, or why it couldn't be received. */
type SharedChat = { file: File | null; error: string | null };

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
  const [keptNote, setKeptNote] = useState<string | null>(null); // the AI failed, so the saved list was kept
  const [pendingShare, setPendingShare] = useState<SharedChat | null>(null); // a share that arrived before the profile was set up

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

    // A chat shared from WhatsApp arrives as /?shared=1 (or /?shared=error&reason=…),
    // with the file waiting on this device (see public/sw.js).
    const params = new URLSearchParams(window.location.search);
    const shared = params.get("shared");
    if (shared) window.history.replaceState(null, "", "/"); // so a reload doesn't repeat it
    (async () => {
      let share: SharedChat | null = null;
      if (shared === "error") {
        share = { file: null, error: shareErrorMessage(params.get("reason")) };
      } else {
        const files = await loadSharedFiles(); // also picks up a share the parent hasn't confirmed yet
        if (files.length > 0) {
          const picked = await pickSharedChat(files); // WhatsApp can send several files: find the chat
          share = picked.ok ? { file: picked.file, error: null } : { file: null, error: picked.message };
          if (!picked.ok) await clearSharedFile();
        } else if (shared === "1") share = { file: null, error: shareErrorMessage(null) };
      }
      if (!share) return;
      if (saved) setView({ name: "shared", ...share });
      else setPendingShare(share); // set up the profile first, then come back to it
    })();
  }, []);

  /*
    The phone's Back button (see lib/navHistory.ts). Taps that go deeper add a history
    entry; Back only shows the screen saved in the entry it lands on, and never adds one.
  */
  const savedRef = useRef({ profile, briefs });
  useEffect(() => {
    savedRef.current = { profile, briefs };
  }, [profile, briefs]);
  useEffect(() => {
    function onPopState(event: PopStateEvent) {
      const { profile: p, briefs: b } = savedRef.current;
      const screen = screenFromState(event.state, {
        child: (id) => Boolean(p?.children.some((c) => c.id === id)),
        item: (id, itemId) => Boolean(b[id]?.items.some((i) => i.id === itemId)),
      });
      setView(screen);
      window.scrollTo({ top: 0 });
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  function goTo(next: View) {
    setView(next);
    window.scrollTo({ top: 0 });
  }

  /** The on-screen back buttons: the same history as the phone's Back. */
  function handleBack() {
    const fallback: Exclude<NavScreen, { name: "edit" }> =
      view.name === "detail" && !view.fromOverview ? { name: "child", childId: view.childId } : { name: "welcome" };
    const now = goBack(window.history, fallback);
    if (now) goTo(now);
  }

  function handleSaveProfile(next: Profile) {
    // Forget saved briefs of children that were removed.
    for (const child of profile?.children ?? []) {
      if (!next.children.some((c) => c.id === child.id)) deleteBrief(child.id);
    }
    saveProfile(next);
    setProfile(next);
    if (pendingShare) {
      setPendingShare(null);
      return goTo({ name: "shared", ...pendingShare });
    }
    // First visit: straight to the child's upload screen, so the parent sees value before anything else.
    if (!profile && next.children[0]) return openChild(next.children[0].id);
    goTo({ name: "welcome" });
  }

  /** Saves one child from the overview's editor: replaces it, or adds it at the end. */
  function saveChild(next: Child) {
    if (!profile) return;
    const exists = profile.children.some((c) => c.id === next.id);
    const children = exists ? profile.children.map((c) => (c.id === next.id ? next : c)) : [...profile.children, next];
    const updated = { ...profile, children };
    saveProfile(updated);
    setProfile(updated);
    leaveEdit();
  }

  /** Removes a child and that child's saved brief. The editor has already asked the parent to confirm. */
  function removeChild(childId: string) {
    if (!profile || profile.children.length <= 1) return;
    deleteBrief(childId);
    const updated = { ...profile, children: profile.children.filter((c) => c.id !== childId) };
    saveProfile(updated);
    setProfile(updated);
    setBriefs((all) => {
      const rest = { ...all };
      delete rest[childId];
      return rest;
    });
    leaveEdit();
  }

  function saveParentName(parentName: string) {
    if (!profile) return;
    const updated = { ...profile, parentName };
    saveProfile(updated);
    setProfile(updated);
    leaveEdit();
  }

  function openChild(childId: string) {
    setGreeting(greetingNow());
    setError(null);
    setAiProblem(null);
    setKeptNote(null);
    setBriefTab("todo");
    pushScreen(window.history, { name: "child", childId }); // a tap: Back returns to the overview
    goTo({ name: "child", childId });
  }

  /** A tap on an item: its own history entry, so Back returns to where it was opened. */
  function openItem(childId: string, itemId: string, fromOverview = false) {
    pushScreen(window.history, { name: "detail", childId, itemId });
    goTo({ name: "detail", childId, itemId, fromOverview });
  }

  /** A tap on edit parent, add child or edit child: its own history entry, so Back returns to the overview. */
  function openEdit(next: Extract<View, { name: "editChild" } | { name: "editParent" }>) {
    pushScreen(window.history, { name: "edit" });
    goTo(next);
  }

  /** Save, cancel or remove on an edit screen: go back through history, so no extra entry is left behind. */
  function leaveEdit() {
    const now = goBack(window.history, { name: "welcome" });
    if (now) goTo(now);
  }

  /** Shows a child's list without a tap (e.g. after processing): replaces the current history entry. */
  function showChild(childId: string) {
    replaceScreen(window.history, { name: "child", childId });
    goTo({ name: "child", childId });
  }

  /** sample: the built-in demo chat, whose dates are fixed, so its 30 days count back from its own last message. */
  async function processChat(childId: string, text: string, fileName: string, sample = false, groupName?: string) {
    const existing = briefs[childId] ?? null;
    // A file that doesn't name its group could be any of the child's groups: ask, so we don't replace the wrong one.
    if (!groupName && existing && !hasGroupName(fileName)) {
      setError(null);
      return goTo({ name: "whichGroup", childId, text, fileName, sample });
    }
    const group = groupName ?? groupNameFromFile(fileName);
    setError(null);
    setKeptNote(null);
    setProcessing({ fileName, messageCount: 0, peopleCount: 0 });
    goTo({ name: "processing", childId, step: "parsing" });

    await wait(400); // so the step is visible
    const messages = parseWhatsAppChat(text);
    if (messages.length === 0) {
      setError("This file doesn't look like a WhatsApp chat. Export the chat again with “Without media” and upload the .txt file.");
      showChild(childId);
      return;
    }
    const peopleCount = new Set(messages.map((m) => m.sender).filter(Boolean)).size;
    setProcessing({ fileName, messageCount: messages.length, peopleCount });

    goTo({ name: "processing", childId, step: "analyzing" });
    // Only the last 30 days, counted back from today, so old messages can't come back as to-dos.
    const until = sample ? messages[messages.length - 1].sentAt : new Date();
    const recent = recentMessages(messages, RECENT_DAYS, until);
    if (recent.length === 0) {
      const newest = shortDay(messages[messages.length - 1].sentAt);
      setError(`This chat has no messages from the last ${RECENT_DAYS} days (the newest is from ${newest}). Export the chat again to get the latest messages.`);
      showChild(childId);
      return;
    }
    const result = await analyzeChat(recent);
    const { mode, problem } = result;
    // The AI failed but this group already has an AI list: keep it (and its ticks) rather than
    // replace it with weaker keyword results.
    if (keepSavedList(existing, group, result)) {
      setAiProblem(null);
      setKeptNote(`Couldn't update. Your earlier list is still here. ${problem}`);
      return showChild(childId);
    }
    const items = dropOldItems(result.items, until); // e.g. a recent message that mentions an old trip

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
    const merged = mergeChat(existing, brief, group); // keeps the child's other groups
    if (!saveBrief(childId, merged)) {
      setError("Couldn't save these results on this device, so they'll be gone if you leave the page.");
    }
    setAiProblem(problem);
    setBriefTab("todo");
    setBriefs((all) => ({ ...all, [childId]: merged }));
    showChild(childId);
  }

  async function handleFile(childId: string, file: File) {
    const chat = await readChatFile(file);
    if (!chat.ok) return setError(chat.message);
    processChat(childId, chat.text, chat.name);
  }

  /** The parent checked a shared chat and tapped Analyse: the same steps as an upload. */
  async function analyseSharedChat(childId: string, file: File) {
    const chat = await readChatFile(file);
    await clearSharedFile();
    if (!chat.ok) return goTo({ name: "shared", file: null, error: chat.message });
    setGreeting(greetingNow());
    processChat(childId, chat.text, chat.name);
  }

  async function leaveSharedChat(next: View) {
    await clearSharedFile();
    goTo(next);
  }

  function setStatus(childId: string, itemId: string, status: ItemStatus) {
    const brief = briefs[childId];
    if (!brief) return;
    const next = { ...brief, statuses: { ...brief.statuses, [itemId]: status } };
    saveBrief(childId, next);
    setBriefs((all) => ({ ...all, [childId]: next }));
  }

  // ---------- what to show ----------

  const childId = "childId" in view && view.name !== "editChild" ? view.childId : null;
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
        chatCount: b.groups?.length ?? 1,
      };
    }
    content = (
      <WelcomeScreen
        profile={profile}
        savedCounts={savedCounts}
        onOpenChild={openChild}
        onEditChild={(id) => openEdit({ name: "editChild", childId: id })}
        onAddChild={() => openEdit({ name: "editChild", childId: null })}
        onEditParent={() => openEdit({ name: "editParent" })}
        comingUp={comingUp(
          profile.children.flatMap((c) => {
            const b = briefs[c.id];
            if (!b) return [];
            const open = b.items.filter((i) => (b.statuses[i.id] ?? "open") === "open");
            return [{ childId: c.id, items: open }];
          }),
          new Date(),
        )}
        today={new Date()}
        onOpenItem={(id, itemId) => {
          setGreeting(greetingNow());
          setError(null);
          setAiProblem(null);
          setKeptNote(null);
          setBriefTab("todo");
          openItem(id, itemId, true); // Back goes straight to the overview
        }}
      />
    );
  } else if (view.name === "editChild" && profile) {
    const index = view.childId ? profile.children.findIndex((c) => c.id === view.childId) : profile.children.length;
    const editing = view.childId ? (profile.children[index] ?? null) : null;
    content = (
      <EditChildScreen
        key={view.childId ?? "new"}
        child={editing}
        index={index}
        canRemove={profile.children.length > 1}
        onSave={saveChild}
        onRemove={() => view.childId && removeChild(view.childId)}
        onCancel={leaveEdit}
      />
    );
  } else if (view.name === "editParent" && profile) {
    content = <EditParentScreen name={profile.parentName} onSave={saveParentName} onCancel={leaveEdit} />;
  } else if (view.name === "shared" && profile) {
    const children = profile.children;
    content = (
      <ShareConfirmScreen
        file={view.file}
        error={view.error}
        kids={children}
        hasBrief={(id) => Boolean(briefs[id])}
        onAnalyse={(id) => {
          if (!view.file) return;
          // Inside the tap, before any await: Chrome keeps history entries only when a tap adds them.
          pushScreen(window.history, { name: "child", childId: id });
          analyseSharedChat(id, view.file);
        }}
        onCancel={() => leaveSharedChat({ name: "welcome" })}
        onUploadInstead={() => leaveSharedChat(children.length === 1 ? { name: "child", childId: children[0].id } : { name: "welcome" })}
      />
    );
  } else if (view.name === "whichGroup" && profile) {
    const picking = view;
    const kid = profile.children.find((c) => c.id === picking.childId);
    const saved = briefs[picking.childId];
    content = (
      <GroupPickerScreen
        childName={capitalise(kid?.name ?? "your child")}
        fileName={picking.fileName}
        groups={saved ? briefGroups(saved).map((g) => g.name) : []}
        onPick={(name) => processChat(picking.childId, picking.text, picking.fileName, picking.sample, name)}
        onCancel={() => goTo({ name: "child", childId: picking.childId })}
      />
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
        keptNote={keptNote}
        error={error}
        onOpenItem={(itemId) => openItem(child.id, itemId)}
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
        onTrySample={() => processChat(child.id, sampleChat(), SAMPLE_CHAT_NAME, true)}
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
        backLabel={view.name === "detail" && !view.fromOverview ? "Back to notifications" : view.name === "detail" ? "Back to overview" : inChild || view.name === "editChild" || view.name === "editParent" ? "Back to overview" : undefined}
        onBack={handleBack}
      />
      {/* Very faint doodles behind the white cards: they show in the margins, and fill the wide sides on a laptop. */}
      <div className="pointer-events-none fixed inset-0 -z-10 text-brand">
        <DoodlePattern id="page-doodles" opacity={0.07} />
      </div>
      <main className="mx-auto flex w-full max-w-md md:max-w-3xl lg:max-w-6xl flex-col gap-5 px-4 pt-5 pb-16">{content}</main>
    </>
  );
}

/** Uses the device's own clock. Late at night (10 pm to 5 am) it just says "Hi". */
function greetingNow(): string {
  const hour = new Date().getHours();
  return hour < 5 || hour >= 22 ? "Hi" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
