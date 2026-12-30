# TypingHorse

**Learn to type without looking down, one short stride at a time.**

TypingHorse is a typing trainer built with React, TypeScript and Vite. It gives you a small plan for each day, a course that starts at the first key, drills that follow your own mistakes, speed tests that explain themselves, and thirteen games that train real skills. Speed is described the way a rider would: walk, trot, canter, gallop.

## What is in it

- **Today:** three short things to do, chosen from your own typing: a warm-up, a lesson or review, and a game. New visitors type one line and get a suggestion for where to start.
- **Learn:** 122 short lessons in four parts, from meeting your fingers to long, fast runs. Each lesson shows the key, lets you try it, then checks it. Passed lessons come back for a quick look after 1, 3, 7, 14, 30 and 60 days. A one-minute check skips what you already know.
- **Practice:** a smart drill built from your weak keys and slow letter pairs, plus everyday words, paragraphs, punctuation, numbers, code, or your own text.
- **Test:** by time or by words, with vocabulary from 200 common words up to 100,000. Results say what to work on next, not only how fast you were.
- **Games:** Clear Round, Typing Grand Prix, Keyboard Defender, Kingdom Trail, Key Garden, Rhythm Trail, Flashback, Dictation, Proofreader, Checkout, Dispatch Desk, Shortcut School and Symbol Vault.
- **Progress:** a speed and accuracy chart with your goal, a key map, mistakes by finger, slow pairs, best runs, and every run with its details. Runs can be downloaded as a spreadsheet.
- **Themes:** 21, all drawn from typing: keyboards, paper and ink, old screens, and a set that is easy on the eyes.

Everything works without an account. Results, lessons and goals are then kept in the browser, up to the latest 200 runs, and can be added to an account later. Dictation needs a device with an English voice.

## Quick start

You need Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

Accounts and online races are optional. To switch them on, copy `.env.example` to `.env.local`, add your Supabase project URL and publishable key, and run [`supabase/schema.sql`](supabase/schema.sql) in the project. [`SETUP.md`](SETUP.md) has the full steps.

```bash
npm test
npm run build
npm run preview
```

## Finding your way around the code

| Where | What |
| --- | --- |
| `src/core` | The typing engine, sound and settings |
| `src/lib` | What the app works out from your runs: the daily plan, coaching, reviews, records and key evidence. No React in here |
| `src/data` | The course, passages and word lists |
| `src/components/games` | One screen for each game. Rules live in `*Rules.ts` and `*Rounds.ts`, and shared parts in `gameKit.tsx` |
| `src/styles`, `src/themes` | Shared styles, and the colours of each theme |
| `scripts/verify.mjs` | The checks behind `npm test` |

A new theme goes in `src/themes/themes.ts`, and `npm test` checks that its text is readable. A new game needs an entry in `gameList.ts`, a route in `src/app/routes.ts` and a screen.

## Supabase and privacy

Supabase Auth looks after passwords. For signed-in users TypingHorse stores a profile, lesson progress and results, which can include the text they typed, their settings, scores and speed samples. Row-level security limits every row to its owner. The browser only ever uses the publishable key: never put a `service_role` key or a database password in a frontend variable.

Accounts use a username with no verified email, so a lost password cannot be reset. Decide on a recovery plan before opening sign-ups to the public.

## Deployment

TypingHorse is a single-page app. `npm run build` writes it to `dist`, and `vercel.json` holds the rewrite rule that Vercel needs. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the Vercel project to switch on accounts.

## Credits and licence

The word lists are credited in [`public/data/ATTRIBUTION.md`](public/data/ATTRIBUTION.md), with their own licence. The large list loads only when someone picks a larger vocabulary.

No open-source licence has been added to the project itself yet.
