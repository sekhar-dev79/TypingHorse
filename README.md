# TypingHorse

**Build accurate, confident typing through focused tests, deliberate practice, guided lessons, and playful challenges.**

TypingHorse is a lightweight typing trainer built with React, TypeScript, and Vite. It includes configurable typing tests and practice, a step-by-step QWERTY learning path, original typing games, detailed session reports, personal activity and goals, and 52 color themes.

## Highlights

- **Test and practice:** choose vocabulary from Simple English through English 100k, configure time or word targets, and practice words, numbers, punctuation, and mixed text.
- **Learn:** follow a progressive curriculum from home-row basics through advanced mastery, with guided practice, independent checks, and an interactive keyboard and finger guide.
- **Games:** play typing challenges, Kingdom Trail, and Typing Grand Prix, including solo, guest, and friend/online race modes.
- **Progress:** review session history, speed and accuracy trends, personal records, consistency, learning progress, and daily goals.
- **Personalize:** choose from 52 themes and adjust typing behavior, caret motion, layout, and statistics.
- **Save privately:** optional Supabase Auth and Postgres sync, with row-level security for account data.

## Quick start

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev
```

The app can be explored without connecting Supabase. To save account progress, create `.env.local` from `.env.example`, add the Supabase project URL and publishable key, and run the SQL in [`supabase/schema.sql`](supabase/schema.sql). See [`SETUP.md`](SETUP.md) for Supabase configuration, local setup, database notes, and Vercel deployment steps.

```bash
npm test
npm run build
npm run preview
```

## Supabase and privacy

Passwords are managed by Supabase Auth. TypingHorse stores account profiles, lesson progress, and session results in Supabase when a user signs in. Session results may include typed text, character outcomes, settings, scores, and speed samples. Row-level security policies restrict database rows to their owner. The browser uses only the Supabase publishable key; never put a `service_role` key or database password in frontend environment variables.

This username-only account design does not collect a verified email and currently has no self-service password recovery. Review the Auth configuration and recovery plan before opening registration to the public. See [`SETUP.md`](SETUP.md) for details and testing guidance.

## Deployment

TypingHorse is a Vite single-page app. Build with `npm run build`; Vercel serves the generated `dist` directory and uses the included SPA rewrite configuration. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the Vercel project settings when enabling account sync. Follow the deployment checklist in [`SETUP.md`](SETUP.md).

## Vocabulary attribution

The bundled frequency vocabulary corpus is credited in [`public/data/ATTRIBUTION.md`](public/data/ATTRIBUTION.md). The larger vocabulary file is loaded only when a larger English level is selected.

## License

No project-wide open-source license has been added yet. The vocabulary corpus has its own attribution and license terms; see [`public/data/ATTRIBUTION.md`](public/data/ATTRIBUTION.md).
