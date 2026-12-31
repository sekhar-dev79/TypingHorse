# TypingHorse: Supabase and Vercel setup

The app is prepared for Supabase, but it does not connect until you create a project, run the SQL, and add your project's values. It is not deployed automatically.

## What is saved

For signed-in users, tests, practice, lessons and games are stored as separate private records. Tests, practice and lessons include the numbers, the letters typed and a speed timeline. Games include scores, settings and what that game measures. Runs that are left early are saved as such.

Without an account, the latest 200 runs, passed lessons and goals are kept in the browser, without the full text and timeline. After signing in, the account window offers to add them to the account. The theme, settings and some game bests always stay on the device.

If saving fails, runs wait in the browser and are sent again when the connection returns, every 15 seconds, or with **Try uploading again** in the account window. This queue is not a backup: clearing the browser's storage before it is sent loses those runs. Someone who signs out has to sign in again in the same browser to send them. Data stays until you delete it or the project reaches its limits.

Passwords are managed and hashed by Supabase Auth, not stored in your app's profile or session tables. Row Level Security policies restrict access to each user's rows. Scores in these tables are self-reported by the client. The optional leaderboards check each run on the server (see section 4), which stops impossible results but not a patient cheat.

## 1. Create and configure a Supabase project

1. Sign in at https://supabase.com/dashboard and create a project on the Free plan. Wait for it to finish provisioning. Keep your database password private; the app does not need it.
2. Open **SQL Editor**, create a new query, paste the entire contents of `supabase/schema.sql`, and run it. Run it before registering app users. The script creates the tables, policies, and signup trigger. If upgrading a project that used this app's earlier schema, rerunning it copies existing lesson completions and saved test summaries to the new tables without deleting the old rows. The old release only stored its most recent 100 summaries, so anything discarded before this upgrade cannot be recovered by this script.
3. In **Authentication → Sign In / Providers → Email**, enable email/password sign-in and disable **Confirm email** for this username-only design. In Auth password security settings, require at least 12 characters and choose the option requiring uppercase, lowercase, a digit, and a symbol. Keep Auth rate limits enabled. Check the current dashboard labels if they differ.
4. This app maps a username to an internal email-shaped identifier like `username@accounts.typinghorse.app`; it does not collect or verify a real email address. **There is no self-service password recovery, and usernames can be claimed without email verification.** Users must keep their passwords safe. Add a verified recovery method and review abuse prevention before depending on this for a public service.
5. Open the project's **Connect** dialog (or **Settings → API Keys**) and copy the Project URL and **publishable** key (`sb_publishable_...`). The publishable key is intentionally visible in browser code; RLS policies protect the data. Never put a secret key, `service_role` key, or database password in any `VITE_` variable, browser code, or Git repository.

## 2. Connect locally

1. Copy `.env.example` to `.env.local` in this folder.
2. Replace the placeholders, for example:

   ```dotenv
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
   ```

   The old `VITE_SUPABASE_ANON_KEY` name remains supported for existing setups, but a publishable key is preferred.
3. Run `npm install` and `npm run dev`. Restart the development server after changing `.env.local`. Open the local address shown by Vite.
4. Create a test account, then finish a lesson, a short test, a drill and a game. Open **Progress**, choose **All runs**, and check that they are there with no message about waiting runs. Change a goal under **My goals** and save it. Reload and sign in again to check they remain. In Supabase **Table Editor**, inspect `profiles`, `lesson_completions`, and `typing_sessions`.
5. Create a second test account. Verify it sees none of the first account's runs. Test the RLS policies directly using two authenticated API sessions: user B must not read or insert records for user A. A local mock cannot verify your actual Supabase configuration. Verify duplicate usernames with different capitalization and weak passwords are rejected. Check the SQL and authentication settings if anything fails.

## 3. Deploy to Vercel

1. Put this project in a Git repository and push it to your Git provider, such as GitHub. Do not commit `.env.local`, secrets, or database passwords.
2. At https://vercel.com/new, import that repository and select the Vite framework preset. The build command is `npm run build` and the output directory is `dist`. Vercel normally detects these automatically.
3. Before deploying, add the same two environment variables in the Vercel project settings: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Select the intended Production and Preview environments. These values are embedded into the public browser build. Use the publishable key only.
4. Deploy. If you add or change environment variables later, redeploy: existing builds do not update automatically.
5. Open the Vercel URL and repeat the signup, save, reload, sign-in, and two-account privacy checks above. Your production site uses the same database as your local app if you configure the same project values. Use a separate Supabase project for previews if you need separate test data.

## 4. Visitors, faults and Google

- **Visitors:** in the Vercel project, open **Analytics** and enable **Web Analytics**, then deploy once more. Visits show per page, so `/games/ride` counts the people who opened Wild Ride.
- **Faults:** run `supabase/error-reports.sql` in the Supabase SQL editor. The last line of that file is the query that lists the reports. Without the table the app works as usual and sends nothing useful.
- **Leaderboards:** run `supabase/leaderboards.sql` in the SQL editor. Until then the site says that the leaderboards are not open. Run it again after every change to it; it is safe to rerun. Its last lines show how to hide someone with a rude name. The script knows the text of each day until the end of 2029. After changing `src/data/passages.ts` or `src/lib/daily.ts`, run `npm test -- --write-rides` and run the script again.
- **Boards:** after changing a level or its name in a game, or `src/data/boards.ts`, run `npm test -- --write-boards` and run the script again.
- **Google:** add `typinghorse.com` at https://search.google.com/search-console, confirm it with the DNS record it gives you, and submit `https://www.typinghorse.com/sitemap.xml`.

Vercel's free Hobby plan is for personal, non-commercial use. Its terms and usage limits can change.

## Free-plan limits and backups

Supabase currently lists 500 MB database size per free project, 50,000 monthly active users, 5 GB egress, and two free projects. Projects may pause after low activity over seven days. The free tier does not include automatic database backups; export your database regularly and keep backups elsewhere. Session history and timelines consume database space, so monitor actual usage. See https://supabase.com/pricing and https://supabase.com/docs/guides/platform/backups for current details.

## Vocabulary

Simple English uses 200 common words. The other levels use frequency-ranked subsets of a bundled 100,000-entry corpus, fetched only when needed. Punctuation tests use the selected word pool too. The corpus includes names and colloquial or uncommon terms, so these sizes measure vocabulary breadth rather than formal English proficiency. See `public/data/ATTRIBUTION.md` for source and CC BY-SA 4.0 attribution.

To rebuild the corpus: download the upstream English 2018 full list as `public/data/english-source.txt`, then run `node scripts/prepare-words.mjs`.

## How the app uses the data

**Loading.** Progress loads short summaries in pages. The full text and timeline of a run load only when it is opened. Games, lessons, Progress and picture export are separate downloads from the first screen.

**Lessons.** Passed lessons are worked out from `typing_sessions` as well as `lesson_completions`, so the course can grow without a database change. Lesson numbers are never reused: new lessons are added at the end of the list and shown in teaching order. The first 36 lessons are kept under **Classic lessons**. With Supabase switched on, guests can take the first eleven lessons and are then asked to make a free account.

**Reviews.** The same runs decide when a passed lesson comes back: after 1, 3, 7, 14, 30 and 60 days. Repeating a lesson on the same day does not count as remembering it.

**Goals.** Minutes a day, accuracy and speed are stored in Supabase Auth user metadata as `learningGoals`.

**Comparisons.** Best runs and averages only compare runs with the same length, text and rules. Failed runs and runs left early are not counted. A key needs ten presses before the key map colours it. Older runs that never recorded a number show it as missing.

**What it cannot see.** Finger guidance is for a US QWERTY keyboard and shows where fingers should go. The app cannot tell which finger was used.

## Online races

Typing Grand Prix can run against steady pace horses, against anyone online, or with friends through a 12-character code or link. The last two need Supabase Realtime with public Broadcast and Presence. No tables are needed. If the connection is blocked, the game says so and solo races still work. See https://supabase.com/docs/guides/realtime/broadcast and https://supabase.com/docs/guides/realtime/presence.

A room shares only the chosen name, a random ID for the tab, whether the rider is ready, the text and race progress. It never shares the account or past runs. Anyone with the code can join, so treat it as an invitation and not a lock. Times are reported by each browser, so these are friendly races without rankings. The clock keeps running if someone switches tabs, and Supabase's normal connection and message limits apply.

## Checks

`npm test` covers the typing engine, the course, reviews, the daily plan, coaching, goals, records, the rules of the games, race rooms and the contrast of every theme. `npm run build` checks the types and builds the app.

With `npm run dev` running, `/scripts/activity-preview.html` shows Progress, Goals and Learn with sample data. It does not sign in or write to Supabase, and it is not part of the production build. It cannot check a live Supabase project, so test saving with a real account as described above.
