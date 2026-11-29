# Parent Copilot (proof of concept)

Upload an exported WhatsApp school-group chat (.txt) and see only what you need to know or do. Every item shows the message it came from.

**This version uses mocked analysis.** No AI is connected yet. Simple keyword rules in `src/lib/mockAnalyze.ts` stand in for the AI and return the same data shape the AI will return later.

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 (it's designed for a phone-width screen, about 390px; in Chrome use DevTools' device toolbar). Tap "try it with a sample class chat", or upload one of the files in `samples/`.

## Checks

```bash
npm test           # parser and mock analysis tests
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run build      # production build
```

## How it works

```
first visit:  Create Parent Profile  ->  Welcome
after that:   Welcome  ->  child (upload or brief)  ->  processing  ->  brief  <->  detail
```

1. **Profile** (`ProfileScreen`): parent name plus one or more children (name, grade, school).
2. **Welcome** (`WelcomeScreen`): one card per child. Everything after this is about one child.
3. **Upload** (`UploadPanel`): shown for a child with no saved chat. The .txt file is read in the browser.
4. **Read messages** (`parseWhatsApp.ts`): Android and iPhone formats, multi-line messages, DD/MM dates.
5. **Find what matters** (`mockAnalyze.ts`): keyword rules (no AI yet). Corrections update earlier items.
6. **Brief** (`BriefScreen`): grouped as Needs action, Upcoming, Remember and FYI (`lib/brief.ts`).
7. **Detail** (`DetailScreen`): the item, Confirm/Dismiss, every source message and the chat around it.

The profile, each child's brief and Confirm/Dismiss choices are saved in the browser's localStorage (`lib/storage.ts`). Nothing leaves the phone; clearing the browser's site data resets the app.

## Styling

Design tokens (colours, text sizes, fonts) are in `src/app/globals.css`, with the house rules written at the top. Shared pieces are in `src/components/ui.tsx`: `Card`, `Button`, `Label`, `SectionLabel`, `Badge` and `Notice`. Use these instead of writing the same classes again.

## Files

```
src/
  app/page.tsx              the flow between screens
  app/layout.tsx, globals.css
  components/ui.tsx         shared Card, Button, Label, Badge, Notice
  components/               AppHeader, ProfileScreen, WelcomeScreen, UploadPanel,
                            ProcessingScreen, BriefScreen, DetailScreen
  lib/types.ts              ChatMessage, ActionItem, Profile, Child, ChildBrief
  lib/parseWhatsApp.ts      .txt -> messages
  lib/mockAnalyze.ts        messages -> action items (swap for AI later)
  lib/urgency.ts, brief.ts  red/orange/later and the four brief groups
  lib/storage.ts            saving on the device
  lib/dates.ts, labels.ts   helpers
  data/sampleChat.ts        the made-up Grade 2B chat
samples/                    test chats to upload
tests/                      Vitest tests
```

## Next step: connecting AI

Replace the body of `analyzeChat` in `src/lib/mockAnalyze.ts` with an AI call that returns `ActionItem[]`. The screens don't need to change.

## Not in this version

Logins, a database, AI, calendar sync, WhatsApp integration, .zip, photo, PDF or audio files, syncing between devices, and dark mode.
