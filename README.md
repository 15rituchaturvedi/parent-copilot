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
home  ->  processing  ->  results  <->  detail
```

1. **Upload** (`HomeScreen`): the .txt file is read in the browser. Nothing is uploaded or saved.
2. **Read messages** (`parseWhatsApp.ts`): handles Android and iPhone export formats, messages over several lines, and skips system and "media omitted" lines. Dates are read as DD/MM.
3. **Find what matters** (`mockAnalyze.ts`): keyword rules pick out events, forms, payments, homework, things to bring and schedule changes. A later message about the same thing (like "Correction: costume day is moved to Tuesday") updates the earlier item.
4. **Results** (`ResultsScreen`, `ActionCard`): sorted red (next 2 days), orange (this week), then later. Dates are counted from the last message in the chat. Confirm and Dismiss are kept in memory only.
5. **Detail** (`DetailScreen`): the item, every source message in full, and the messages around it.

## Files

```
src/
  app/page.tsx              the four screens and the flow between them
  app/layout.tsx, globals.css
  components/               HomeScreen, ProcessingScreen, ResultsScreen, ActionCard, DetailScreen
  lib/types.ts              ChatMessage and ActionItem types
  lib/parseWhatsApp.ts      .txt -> messages
  lib/mockAnalyze.ts        messages -> action items (swap for AI later)
  lib/urgency.ts            red / orange / later and sorting
  lib/dates.ts              date helpers
  lib/labels.ts             display names and colours
  data/sampleChat.ts        the made-up Grade 2B chat
samples/                    the same chat as Android and iPhone .txt exports
tests/                      Vitest tests
```

## Next step: connecting AI

Replace the body of `analyzeChat` in `src/lib/mockAnalyze.ts` with an AI call that returns `ActionItem[]`. The screens don't need to change.

## Not in this version

Logins, a database, AI, calendar sync, WhatsApp integration, .zip, photo, PDF or audio files, saving Confirm/Dismiss between visits, and dark mode.
