# Bellara (proof of concept)

Upload an exported WhatsApp school-group chat (.zip or .txt) and see only what you need to know or do. Every item shows the message it came from.

**AI is optional.** With an AI key set (see "Turning on AI" below), the chat is analysed by Claude or Gemini on the server. Without a key, or if the AI call fails, simple keyword rules in `src/lib/mockAnalyze.ts` are used instead (the "demo").

## Run it

You need Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000 (it's designed for a phone-width screen, about 390px; in Chrome use DevTools' device toolbar). Tap "try it with a sample class chat", or upload one of the files in `samples/`. Those files have fixed dates, and Bellara only reads the last 30 days, so older ones will be refused: `lkg-sunflowers-android.txt` ends on 18/12/2026.

## Checks

```bash
npm test           # parser, demo analysis and AI answer-checking tests
npm run typecheck  # TypeScript
npm run lint       # ESLint
npm run build      # production build
```

## How it works

```
first visit:  Let's get started (child's name)  ->  that child's upload screen
after that:   Welcome  ->  child (upload or brief)  ->  processing  ->  brief  <->  detail
```

1. **Get started** (`ProfileScreen`): only the child's name and, optionally, the class. The parent's name, more children, school and avatar are added later from the overview.
2. **Welcome** (`WelcomeScreen`): one card per child. Everything after this is about one child.
3. **Upload** (`UploadPanel`): shown for a child with no saved chat. The .zip or .txt file is read in the browser; from a zip, only the chat .txt is unpacked.
4. **Read messages** (`parseWhatsApp.ts`): Android and iPhone formats, multi-line messages, DD/MM dates.
5. **Find what matters** (`analyze.ts`): only the last 30 days of the chat are used (`RECENT_DAYS`), counted back from today (from its last message for the built-in sample). The phone sends those messages to `/api/analyze`, which asks the AI. If AI is off or fails, the keyword demo in `mockAnalyze.ts` is used. Either way, corrections update earlier items.
6. **Brief** (`BriefScreen`): grouped as Needs action, Upcoming, Remember and FYI (`lib/brief.ts`).
7. **Detail** (`DetailScreen`): the item, Confirm/Dismiss, every source message and the chat around it.

The profile, each child's brief and Confirm/Dismiss choices are saved in the browser's localStorage (`lib/storage.ts`). Results are saved on this device. When you analyse a chat, messages from the last 30 days, including sender names, are sent to an AI service. Clearing the browser's site data resets the app.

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
  lib/zipChat.ts            .zip -> chat .txt (skips media)
  lib/analyze.ts            asks the AI route, falls back to the demo
  lib/mockAnalyze.ts        keyword demo: messages -> action items
  lib/aiPrompt.ts           AI instructions, answer shape, checking the answer
  lib/aiProviders.ts        calls Claude or Gemini (server only, reads the keys)
  app/api/analyze/route.ts  the server route the phone calls
  lib/urgency.ts, brief.ts  red/orange/later and the four brief groups
  lib/storage.ts            saving on the device
  lib/dates.ts, labels.ts   helpers
  data/sampleChat.ts        the made-up LKG chat for "try a sample" (its dates move to end today)
samples/                    test chats to upload
tests/                      Vitest tests
```

## Turning on AI

The AI is chosen with settings, not code. Locally, put them in a file called `.env.local` in the project folder (it is never committed). On Vercel, add them under **Project → Settings → Environment Variables**, then redeploy.

| Setting | What it does |
|---|---|
| `ANTHROPIC_API_KEY` | Key from console.anthropic.com. Turns on Claude. |
| `GEMINI_API_KEY` | Key from aistudio.google.com. Turns on Gemini. |
| `AI_PROVIDER` | Optional: `claude` or `gemini`, if both keys are set. |
| `AI_MODEL` | Which model. Optional for Claude (default `claude-opus-5-5`; `claude-haiku-5-5` is the cheapest). Required for Gemini. |

Example `.env.local`:

```
ANTHROPIC_API_KEY=sk-ant-...
AI_MODEL=claude-haiku-5-5
```

Each visitor can run 60 AI analyses an hour (`src/lib/rateLimit.ts`), which limits misuse of the AI credit by someone calling `/api/analyze` directly. The count resets whenever the server restarts, so it is not a hard cap.

With no key, the app works as before with the keyword demo. If the AI call fails (credits used up, wrong key, service busy), the brief says why and shows demo results.

## Not in this version

Logins, a database, two-way calendar sync (Bellara makes a calendar file you add once; later changes are not synced), direct WhatsApp integration, photo, PDF or audio files, syncing between devices, and dark mode.

What this version does have: .zip and .txt chat exports, sharing straight from WhatsApp on Android, Add to calendar (.ics file with a reminder), a weekly Sunday reminder, and several WhatsApp groups per child.
