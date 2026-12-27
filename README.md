# Gather

Plan a trip together, from the first suggestion to a group vote and a private itinerary.

**Working on the [public Trip Match beta](https://gather-trip-match.martin-owino-4304.chatgpt.site/)?** Follow the [standalone developer guide](beta/README.md). Run `npm ci` and `npm run beta` with Node 24.

**[Start here for local testing](docs/LOCAL_TESTING.md)**. This client uses the private [Gather backend](https://github.com/Martin-bot-man/gather-backend). GitHub does not host the running service.

- Open / for the introduction and city search. Sign in at /account for personalized discovery and optional on-device AI chat.
- Open /my-trips for your own trips, optional city listings and past-trip reviews.
- Use /anywhere for sample cost comparisons and real destination polls.
- Open /demo for the separate, seeded browser workspace.

Read the [current status](docs/PROJECT_STATUS.md), [product specification](docs/PRODUCT_SPEC.md) and [roadmap](docs/ROADMAP.md).

## Original prototype notes

The sections below describe the seeded demo and its original scope. Use the local testing guide above for current setup.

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

These demo records are illustrative. Demo messages and invitations stay in your browser. Use /account for the connected planner.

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
