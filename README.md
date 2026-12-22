# Gather — Group travel, without the group-chat chaos

**Status:** Interactive frontend prototype · Next.js 16 / TypeScript / CSS

Gather helps friends decide what to do together, compare each person’s priorities and convert the decision into a shared plan.

An original, responsive travel and group coordination prototype. Gather is a temporary brand name. Its mint background, teal accents, purple/green invitation cards, and mobile navigation draw on the supplied visual direction without copying the RSVP product's interface.

## Start in your existing Linux project

1. Stop your current dev server (Ctrl+C).
2. Extract this archive.
3. From the extracted `gather-frontend` folder:

   ```bash
   bash integrate.sh "$HOME/together-app"
   cd ~/together-app
   npm install lucide-react
   npm run dev
   ```

4. Open http://localhost:3000.

The integration script creates a timestamped backup of app/, components/, and lib/ before copying the source. It also copies the project README and optional tests, preserving prior versions in the backup. It does not replace your package.json, tsconfig.json, Next config, Git directory, or dependencies. If you had other implemented routes under app/, inspect them for conflicts with the catch-all screen route; static routes take priority. The old default Next favicon may remain; remove or replace it later if desired.

To restore, stop the server and restore the original directories from the backup path printed by the script. New source files are not removed by copying a backup over an existing directory; rename the current directories first.

## Run the source as a separate project

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

The included standalone package is pinned to Next.js 16.5.3, matching your local project. No environment variables, backend or API keys are needed. CSS is plain CSS and does not rely on Tailwind utilities or externally hosted fonts.

## What is implemented

- Home: trip search, status filters, accept/decline invitations, create trip dialog, outstanding actions.
- Decision centre: record guest budgets, pace and interests; compare proposals with transparent ranking; convert them to a group poll.
- Trip overview: stats, tasks, recent polls and posts, links to all workspace modules.
- Polls: new poll, options, voting and changing a vote, local results.
- Posts: publish an update and like/unlike.
- Messaging: group and direct threads, search, filters, unread indicators, compose and send.
- Itinerary: dated activities, times, places and confirmed/tentative status.
- Guests: add guest, filter and edit RSVP, copy local trip URL.
- Budget: expense records, remove expense, edit budget, remaining funds and equal-split estimate.
- Notifications: read status and deep links.
- Profile: edit local name/email/bio, reset demo state.
- AI planning: a clearly labelled mock plan generator that adds sample itinerary activities and a task.
- Responsive desktop sidebar and mobile bottom navigation; keyboard focus styles; native dialogs.
- Browser localStorage persistence (key gather-demo-v1).

All records are illustrative. No messages or invitations are actually delivered, the share link does not sync data across users, and there is no backend authentication, real AI, live pricing, reservation or payments.

## Source structure

```
app/
  layout.tsx                 Root layout, provider, metadata
  page.tsx                   Home entry
  [...screen]/page.tsx        Next.js App Router dynamic screen routes
  globals.css                Responsive visual system
components/
  gather-app.tsx             Home, navigation, invitations, messaging, notifications, profile
  trip-workspace.tsx         Overview and trip-specific modules
  decision-center.tsx        Group preference and proposal workflow
  store.tsx                  Shared client context and persistence
  ui.tsx                     Reusable avatar, tabs, brand, dialogs, empty states
lib/
  model.ts                   Typed domain records, sample data and formatting helpers
  consensus.ts               Deterministic option scoring (affordability first)
```

Routes: /, /messages, /messages/:id, /notifications, /profile, /trips/:id,
 /trips/:id/decisions, /polls, /posts, /itinerary, /guests, /budget and /ai (all trip subsections are nested under /trips/:id).

## Resume development — handover

Project: Gather (formerly Relay), global consumer AI group coordination. Bootstrapped, initial market group travel. Developer Martin uses Linux and already has ~/together-app, Next 16.5.3, App Router (app/ at root, no src/), TypeScript and lucide-react.

The product thesis is to turn group conversations into decisions and action. Main differentiator to validate: the group consensus engine. Viral hypothesis: creators invite participants; participants later create their own groups. Begin with a simple trip-planning workflow, not a generic assistant.

Current milestone: complete mock frontend with responsive screens, persisted state, and prototype consensus scoring. The store always renders route children to avoid dropping navigation segments. Next:

1. Integrate into Martin's local project and inspect desktop/mobile screenshots.
2. Validate with 10 real groups; improve the creation, joining and voting flow.
3. Build Django + Django REST Framework and PostgreSQL backend with users, trips, membership and secure invitation tokens.
4. Replace local store operations with typed API client and real authenticated state. Add validation and per-trip authorisation, then implement polls, posts, guests, itinerary, tasks and expenses.
5. Add real chat/notifications with durable message storage and suitable realtime transport.
6. Replace mock AI planner with server-side LLM structured outputs, permissions, cost limits, and user confirmation before modifying shared plans.
7. Instrument invitation activation, decisions completed, retention and conversion; test a one-off group pass.

Avoid premature payments, booking APIs, native mobile apps and autonomous actions. Brand name availability is unverified.

## Manual verification checklist

- Create a trip; reload and confirm it persists.
- Accept an invitation and switch filters.
- Vote, then change vote; check totals.
- Publish a post and like it.
- Add/confirm an itinerary activity, invite a guest and edit their RSVP.
- Add/remove an expense and edit budget; check arithmetic.
- Send a local message; refresh chat.
- Mark notifications read and edit profile.
- Generate and apply an AI sample plan.
- Inspect at 390px, 768px and 1440px; ensure no unintended horizontal scroll.

## Verification performed

Next.js 16.5.3: TypeScript typecheck and optimized production build passed.
Chromium browser smoke checks passed at 1440×1000 and 390×844, including trip
creation, invitation acceptance, navigation, vote submission, new expense and
persistence, itinerary creation, guest creation, posting, mock AI draft, sending
a message, mark-all-read and profile editing. No runtime page errors were
observed during desktop checks. No horizontal overflow was observed on mobile
home and chat.

Optional repeatable test (install Playwright separately, and run while dev server is active):

```bash
python3 -m venv .test-venv
source .test-venv/bin/activate
pip install playwright
python -m playwright install chromium
python tests/smoke.py
```

The test uses a fresh browser context and therefore does not modify your normal browser's local demo state.

## GitHub workflow

Run from your existing project: git status --short, npx tsc --noEmit, npm run build. Review files and keep .env*, dependencies and build outputs ignored. Then git add app components lib tests README.md package.json package-lock.json, git commit -m "feat: build Gather travel planning frontend". Create an empty GitHub repository via GitHub CLI (gh repo create gather-frontend --private --source=. --remote=origin --push) if no origin exists, or push to your verified existing origin. Do not commit credentials.

### Version 2 — competitive prototype
- Home search and outstanding actions help users resume planning.
- New decision centre compares proposals against guest budget, pace and interests. Budget-fit count is the primary ranking criterion, then the weighted match score (60% affordability, 20% pace, 20% interests).
- The ranking is deterministic, based only on submitted preferences and entered costs; no live prices or AI inference.
- Root provider now renders route children while restoring local data, rather than withholding all route content. This addresses a likely cause of the dropped-segment validation warning; the exact local developer configuration has not been reproduced.
- Verified Next production build and both the prior workflow smoke test and new decision-centre smoke test. Run the latter with python tests/decision_smoke.py while the server is running.
