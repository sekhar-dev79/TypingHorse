# TypingHorse: Supabase and Vercel setup

The app is prepared for Supabase, but it does not connect until you create a project, run the SQL, and add your project's values. It is not deployed automatically.

## What is saved

For signed-in users, completed or ended tests, practice sessions, learning attempts, lesson mastery, and game rounds are stored as separate private records. Test and practice records include metrics, entered character states, and the sampled speed timeline; game records include scores, settings, and the measurements available for that game. The account panel displays activity history. A session is saved when its result screen is reached; abandoned or restarted sessions are not recorded. Guest sessions are not automatically imported later. Appearance settings and some game bests remain on the current device.

Progress is queued in the current browser if syncing fails and retried when online, every 15 seconds, or using **Retry sync** in the account panel. The queue is specific to each signed-in user, but it is not a backup: clearing browser storage, using a private window, or changing devices before it syncs can lose queued updates. A user must sign back in on the same browser to retry after signing out. Save errors are displayed in the account panel. Data is stored until you delete it or your project reaches its limits; there is no 100-result cap. Individual records prevent normal cross-device updates from overwriting other attempts.

Passwords are managed and hashed by Supabase Auth, not stored in your app's profile or session tables. Row Level Security policies restrict access to each user's rows. Scores are self-reported by the client, so they are not suitable for a trusted competitive leaderboard.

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
4. Create a test account, complete a lesson, a short test, a practice session and a game. Open **Activity** in the header (or **Open activity & progress** in the account panel), confirm the sessions appear and there is no pending sync. Reload and sign in again to check they remain. In Supabase **Table Editor**, inspect `profiles`, `lesson_completions`, and `typing_sessions`.
5. Create a second test account. Verify it sees none of the first account's activity. Test the RLS policies directly using two authenticated API sessions: user B must not read or insert records for user A. A local mock cannot verify your actual Supabase configuration. Verify duplicate usernames with different capitalization and weak passwords are rejected. Check the SQL and authentication settings if anything fails.

## 3. Deploy to Vercel

1. Put this project in a Git repository and push it to your Git provider, such as GitHub. Do not commit `.env.local`, secrets, or database passwords.
2. At https://vercel.com/new, import that repository and select the Vite framework preset. The build command is `npm run build` and the output directory is `dist`. Vercel normally detects these automatically.
3. Before deploying, add the same two environment variables in the Vercel project settings: `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`. Select the intended Production and Preview environments. These values are embedded into the public browser build. Use the publishable key only.
4. Deploy. If you add or change environment variables later, redeploy: existing builds do not update automatically.
5. Open the Vercel URL and repeat the signup, save, reload, sign-in, and two-account privacy checks above. Your production site uses the same database as your local app if you configure the same project values. Use a separate Supabase project for previews if you need separate test data.

Vercel's free Hobby plan is for personal, non-commercial use. Its terms and usage limits can change.

## Free-plan limits and backups

Supabase currently lists 500 MB database size per free project, 50,000 monthly active users, 5 GB egress, and two free projects. Projects may pause after low activity over seven days. The free tier does not include automatic database backups; export your database regularly and keep backups elsewhere. Session history and timelines consume database space, so monitor actual usage. See https://supabase.com/pricing and https://supabase.com/docs/guides/platform/backups for current details.

## Vocabulary

Simple English uses 200 common words. The other levels use frequency-ranked subsets of a bundled 100,000-entry corpus, fetched only when needed. Punctuation tests use the selected word pool too. The corpus includes names and colloquial or uncommon terms, so these sizes measure vocabulary breadth rather than formal English proficiency. See `public/data/ATTRIBUTION.md` for source and CC BY-SA 4.0 attribution.

To rebuild the corpus: download the upstream English 2018 full list as `public/data/english-source.txt`, then run `node scripts/prepare-words.mjs`.

## Activity and performance

The Activity page uses the existing schema; no SQL migration or new environment variable is needed. It includes filters, paginated session history, recorded time by activity, local-date streaks, lesson mastery, records, and comparisons between matching formats. CSV exports include the filtered history; each result also offers its full saved JSON. Open a typing result for its timeline, characters, corrections, settings, and typed-text review.

Time totals include saved results, including failed typing attempts and games ended with their End button. New signed-in attempts left or restarted are saved as abandoned; games ended early are marked stopped. Older history cannot reconstruct attempts that were never recorded. Browser crashes or forced termination may lose an unfinished attempt. Typing time includes gaps between keys; game time follows each game's active timer. Missing measurements in older results remain unknown. Two equal, non-overlapping batches of up to five eligible sessions are compared; different activities, vocabulary, lengths, difficulties, or recorded rules are kept separate. Game scores and accuracy are specific to their game and mode.

History fetches lightweight summaries in pages. Full transcripts and graphs load on demand; history, transcripts, and timeline tables render bounded pages. Timed practice generates words in small batches, and completed/idle tests stop their update timer. Games, lessons, the activity page, and image export load separately from the initial typing screen.

Run `npm test` for engine and analytics checks and `npm run build` for the production build. With the dev server running, `/scripts/activity-preview.html` is a fixture for empty/large histories and long graphs. It uses sample data without signing in or writing to Supabase and is not included in the production build.

## Profile and guided learning

Open **My profile & goals** from the account menu. Set accuracy, speed, daily minutes, and keyboard preferences; these are stored in Supabase Auth user metadata. The learning path includes 36 lessons across nine stages, personal weak-key drills, finger hints, and per-attempt mastery targets. The original twelve lesson identities and completions are preserved. New mastery is derived from passed lesson records in `typing_sessions`, so the existing `lesson_completions` constraint does not need changing. No SQL migration is needed.

Activity has Overview, History, Progress, and Skills views. It separates attempted, completed, failed, stopped, and abandoned sessions and compares matching formats only. Expected-key evidence starts with this update; older results are not used to invent key accuracy. Weak keys need 10 attempts, reliable keys need 20 attempts with at least 97% accuracy, and hand/row zones need 30 attempts.

The development fixture also previews Profile and Learn with in-memory session saving. Test goals with your own signed-in account: change a target, save it, reload, and confirm it remains and applies to a new lesson. The fixture cannot verify live Supabase authentication or persistence.

## Academy expansion (curriculum version 2)

The academy now has 122 new lessons plus the original 36 (158 total). New stages cover pre-typing through optional exceptional-speed challenges; original lesson indices 0–35 and their completions are preserved in “Your original lessons.” New lesson indices are appended, never reassigned. The database needs no SQL change: lesson records remain in `typing_sessions`; mastery is derived from passed records. Auth/session behavior is unchanged.

New typing lessons proceed through explanation, guided practice, recall practice, and two successful independent assessments. Beginners have no speed gate. Accuracy thresholds progress from 95% to 98%; skipped letters prevent mastery. Showing hints during an independent assessment disqualifies that attempt for mastery. Successful practice phases can be resumed after returning. Pre-typing introductions use a comprehension question plus a physical-activity acknowledgement instead of a speed test. The app cannot verify physical finger use or eye gaze.

Structured beginner text uses only introduced keys. Space is introduced after the individual home keys; G and H are explicitly taught before upper-row words. Weak-key practice uses recent sessions and limits words to the current lesson’s allowed keys. Refresher suggestions surface mastered skills with no recorded practice for three days. Advanced lessons include a 15-second burst, 60-second benchmark, and progressively longer endurance exercises; these remain separate formats in activity comparisons.

This release implements the core educational path. Still pending from the broader specification: placement-based skipping, adaptive multi-interval spaced repetition, measured bigram/trigram latency, plateau detection, weekly coaching reports, and alternative keyboard-layout maps. Guidance currently describes US QWERTY only. No claim of guaranteed 200 WPM is made.

Verified locally: orientation rejects an incorrect answer; all six introductions lead to F; guided practice does not grant mastery; the first independent pass does not unlock the next key; the second does. Unit checks cover allowed-key content, absence of premature spaces, all curriculum levels, preserved original lesson identities, and existing engine/analytics/theme behavior. Live Supabase persistence still requires a signed-in save/reload check.

## Interactive hands and keyboard guide

Introductions now show both hands with all ten fingers. Click or keyboard-activate a finger to highlight its assigned US QWERTY keys; choose a key to highlight its finger and home position. Home position highlights all resting fingers and their home keys. Capitals and shifted symbols show the opposite Shift finger. Space shows both thumbs as alternatives, not a requirement to press with both. The guide includes Tab, Enter, Backspace, and both Shift keys.

During guided typing the display follows the expected character and briefly highlights pressed keys. Exploring is available only in explanations and never types an answer. Independent assessments retain their existing hint restrictions. Colors use existing theme tokens; keyboard focus has a visible dashed outline, and reduced-motion preferences disable finger transitions. This is instructional visualization, not sensing of physical finger use.

## Caret, records, and cumulative mastery update

Every engine reset now changes a revision ID. TypingDisplay resets its caret animation instance and viewport measurement for that revision. Caret glides are bounded by their configured duration, and CSS transitions cannot add another transform easing. Vocabulary pools are memoized, including reuse of an already-loaded corpus. This addresses retained animation state after replacing text; exact behavior on the reported device still needs a browser check.

Personal records have a vocabulary selector including all English vocabulary sizes, a sorted table, and ten formats per page. Each matching activity/format/rule combination retains its own record. Empty selections explain that no matching records exist.

56 appended mastery lessons bring the curriculum to 214 entries. Existing indices are unchanged. Row stages add isolated keys, neighbor connections, reverse-pattern challenges, words, constrained passages, and cumulative assessments. Upper and lower row stages include earlier rows only after their isolated drills. Later topics add consolidation, precision, and extended mastery. New items appear in stage order without rewriting saved IDs. Original uncompleted lessons no longer bypass prerequisites; earned lessons remain accessible for review. Challenges use the existing guided/recall/independent lesson flow, not a separate arcade game.

Validation: content checks enforce learned-key constraints; progression tests verify prerequisite locks and preserved review access; engine checks verify new reset identities; production build passes. Browser verification for this update was unavailable because local browser use is disabled in Work settings.

## Purposeful arcade and workspace update

- New visitors and invalid stored theme names default to Gruvbox Dark. Existing valid theme choices remain saved.
- Test and practice share labelled, keyboard-accessible configuration controls. Short viewports hide introductory copy; the controls retain their space when live statistics appear.
- The arcade now offers eight distinct activities. The former Word Quest sprint/recall entry is replaced by Kingdom Trail; historical results remain available.
- Typing Grand Prix now supports guest/solo computer rivals, online matching, and friend rooms. Format, content and length are configurable; see the racing update below. Correct characters advance the car; rounds stop after 180 seconds.
- Kingdom Trail has five worlds and twenty missions. Earlier worlds restrict text to introduced rows. All four missions and at least 95% accuracy unlock the next world. Wins are retained per account/device and recovered from signed-in session history. Guest wins remain on that browser.
- Keyboard Defender combines letter defense, word blasting and signal recognition. Letter mode supports home, upper, lower and all-letter sets with finger hints.
- New games record active time, correct WPM, accuracy, incorrect-key evidence, configuration and outcomes through the existing session sync. They pause on window blur, hidden tabs, and header dialogs. Result charts retain at most 300 samples. No database migration is required.
- Validation: `npm test` checks row boundaries, advancement, mastery gates, computer pace, evidence and existing engine/theme behavior. `npm run build` checks TypeScript and production bundling. Browser play-through could not run because local browser use is disabled in Work settings.


## Racing and Kingdom Trail: visible typing and multiplayer

The shared game input previously inherited a mobile-only CSS class, which hid it on desktop and prevented focus. Both games now use TypingPassage, a visible input with an automatically focused field, full readable passage, highlighted next character, explicit space indicator, finger hint and the existing caret settings. Kingdom Trail stops at each completed mission for a Continue checkpoint; those reading breaks do not count as active typing time. All four missions and 95% accuracy still gate the next world.

Race configuration includes Words, Characters or Paragraph; letters/words, numbers, alphanumeric or punctuation; and lengths of 10, 25, 50 or 100. A generated seed gives every player the same text. Solo racing uses two labelled computer rivals and a three-second countdown. Online racing matches guests with identical filters and starts automatically with two to four ready racers. Friend rooms use a shareable 12-character code/link and a host-controlled starting grid. Hosts' text settings apply to joining friends. All modes allow guests; signing in enables the existing private activity sync.

Multiplayer uses the existing Supabase URL and publishable/anon key with Realtime public Broadcast and Presence. No new tables or SQL migration are required. Realtime public-channel access must be available in the project; a blocked connection produces an error and leaves solo racing usable. Never add a service-role/secret key to the frontend. See https://supabase.com/docs/guides/realtime/broadcast and https://supabase.com/docs/guides/realtime/presence for transport setup. Only the chosen driver alias, random per-tab ID, readiness, course and race telemetry are shared in the room, not account identifiers or private activity history. Anyone with a friend-room code can join; it is an invite-only convention, not an authenticated private room. Rooms are ephemeral.

Online clocks keep running when a participant changes tabs; solo races and adventures can pause. Cars receive throttled progress broadcasts with monotonically increasing sequence numbers. Late players wait for the next grid, replayed starts and regressive updates are ignored, and host selection allows fresh ready guests to play while previous racers view results. Multiplayer times are peer-reported: these are casual, unranked races without server-side anti-cheat or global rankings. Normal Supabase Realtime connection/message quotas still apply.

Validation: npm test covers all 48 format/content/length combinations, deterministic text, packet bounds, progress delivery, matching, host changes, late joiners and rematches. A real browser play-through completed all four Home Grove missions and verified the next-world unlock. A solo numeric-character race verified errors, movement and completion. Two guest browser tabs connected to the configured Supabase project, received identical friend-race text/countdowns, completed with matching standings, and started a rematch; disconnect labels also worked. The online queue joined both guests live; its final automatic-start and later host-selection fixes were verified by the simulated transport tests after browser tooling became unavailable. Tablet viewport overrides did not take effect in the browser tool, so tablet sizing remains a manual visual check. Signed-in save/reload was not exercised by these guest tests.
