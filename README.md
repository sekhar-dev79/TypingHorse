# TypingHorse

**Learn to type without looking down, one short stride at a time.**

TypingHorse is a typing trainer built with React, TypeScript and Vite. It gives you a small plan for each day, a course that starts at the first key, drills that follow your own mistakes, speed tests that explain themselves, and nineteen games that train real skills, seven of them in 3D. Speed is described the way a rider would: walk, trot, canter, gallop.

## What is in it

- **Today:** three short things to do, chosen from your own typing: a warm-up, a lesson or review, and a game. New visitors type one line and get a suggestion for where to start.
- **Learn:** 122 short lessons in four parts, from meeting your fingers to long, fast runs. Each lesson shows the key, lets you try it, then checks it. Passed lessons come back for a quick look after 1, 3, 7, 14, 30 and 60 days. A one-minute check skips what you already know.
- **Practice:** a smart drill built from your weak keys and slow letter pairs, and a drill made of the words you get wrong. Letter by letter opens one new letter at a time as you get quicker. Type a book takes you through Alice's Adventures in Wonderland or three chapters of Moby Dick, a page at a time, and keeps your place. There are also everyday words, paragraphs, punctuation, numbers, code and your own text.
- **Test:** by time, by words, a passage, your own text or free writing, with vocabulary from 200 common words up to 100,000, and 14 other languages. The daily ride is one short text a day, the same for everyone. Twists change how a test looks, reads or sounds.
- **Results:** what to work on next, not only how fast you were. Press play to watch the run again exactly as it was typed, with every stop and every mistake marked.
- **Mistakes:** every word that goes wrong is kept, in tests, drills and games, and leaves the list after three clean goes.
- **Games in 3D:** Wild Ride, Comet Watch, Bullseye, Sky Tower, Ring Flight, Lantern Lake and Typing Grand Prix. **Quick drills:** Clear Round, Keyboard Defender, Kingdom Trail, Key Garden, Rhythm Trail, Flashback, Dictation, Proofreader, Checkout, Dispatch Desk, Shortcut School and Symbol Vault.
- **Progress:** a speed and accuracy chart with your goal, a key map, mistakes by finger, slow pairs, best runs, rosettes, and every run with its details and replay. Runs can be downloaded as a spreadsheet, and a certificate as a picture.
- **Layouts and settings:** three layouts for the typing screen, a menu that folds away, and about seventy settings, with sets you can name, switch between and save to a file.
- **Themes:** 21, all drawn from typing: keyboards, paper and ink, old screens, and a set that is easy on the eyes. You can also make your own.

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
| `src/components/games/three` | The 3D scenes, built with three.js. `stage.ts` draws a scene, `horse.ts` and `nature.ts` are shared, and each game has its own `*World.ts`. They load only when a game opens |
| `src/styles`, `src/themes` | Shared styles, and the colours of each theme |
| `scripts/verify.mjs`, `scripts/feature-checks.mjs` | The checks behind `npm test` |

A new theme goes in `src/themes/themes.ts`, and `npm test` checks that its text is readable. A new game needs an entry in `gameList.ts`, a route in `src/app/routes.ts`, a screen, and a picture in `GameArt.tsx` or `stills`.

## Supabase and privacy

Supabase Auth looks after passwords. For signed-in users TypingHorse stores a profile, lesson progress and results, which can include the text they typed, their settings, scores and speed samples. Row-level security limits every row to its owner. The browser only ever uses the publishable key: never put a `service_role` key or a database password in a frontend variable.

Accounts use a username with no verified email, so a lost password cannot be reset. Decide on a recovery plan before opening sign-ups to the public.

## Deployment

TypingHorse is a single-page app. `npm run build` writes it to `dist`, with one file for every address (`scripts/page-files.ts`), so each page has its own title, description and preview picture. The addresses and their texts are in `src/app/pages.ts`, the articles in `src/data/guides.ts`. The build also writes `sitemap.xml`, `robots.txt` and the page for wrong addresses. A new page has to be added there, or it is not found. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the Vercel project to switch on accounts.

## Credits and licence

The word lists, books and fonts are credited in [`public/data/ATTRIBUTION.md`](public/data/ATTRIBUTION.md), with their own licence. The large list loads only when someone picks a larger vocabulary.

No open-source licence has been added to the project itself yet.
