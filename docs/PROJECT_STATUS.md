# Gather audit and handover

Reviewed the frontend at 27c4e2c and backend at 66353db including the uncommitted Phase 7.5.2 changes. See [product scope](PRODUCT_SPEC.md) and [ordered backlog](ROADMAP.md).

## What works today

| Area | Verified boundary |
| --- | --- |
| Django accounts | UUID accounts, CSRF, sessions, profile, verification, reset and password-change notifications. Tests exercise account and token rules. |
| Email | Encrypted PostgreSQL outbox, retries, leases, cancellation and periodic recovery. A real local worker delivered to a temporary file sink. No external provider was tested. |
| Browser | Responsive home, search, trip creation, RSVP, guests, voting, preferences, rankings, itinerary, expenses, posts, messages, profile and notices use seeded browser state. The AI draft is a sample. |
| Integration | No account UI, working email destination screens, network session lifecycle or server-backed travel data. Browser changes cannot reach another traveler. |
| Product gaps | Private solo workflows, real invitations, Explore, maps, photo catalog, saves, Anywhere, providers, public sharing, journals and billing remain future work. |

## Findings and risk

- Release blocker. Production settings omit GATHER_FRONTEND_URL. Registration and reset issuance depend on it. Validate the trusted HTTPS origin and sender before any external delivery.
- Privacy. The demo stores a shared, unencrypted profile, conversations and trip details under gather-demo-v1. Anyone using the same browser profile can read them. Keep real user data outside this store. Never infer membership or permissions from the client.
- Test isolation. An environment URL overrode the test broker. The first worker attempt may have queued synthetic IDs or recovery tasks on the configured broker. Subsequent runs used a private socket. No external recipient was used.
- Operational limits. Console email can reveal development links. A reset cooldown can survive rollback for 60 seconds. Provider acceptance followed by a worker crash can still duplicate mail.
- Technical debt. Local storage validation is shallow. Invalid JSON falls back to seed data. USD number arithmetic, sample dates and local IDs need replacement before shared accounting. CSS tokens cover some colors and shadows. A full accessibility review and licensed photo inventory remain open.
- Scope. This review covered source, configuration, functional tests and controlled local failures. It did not include a dependency advisory scan, penetration test or production infrastructure assessment.

## Frontend milestone

Fixed nine lint errors and one warning across components/gather-app.tsx, components/trip-workspace.tsx and components/store.tsx. Restored saved data with a hydration-aware client snapshot and surfaced failed writes. Named the native dialog in components/ui.tsx. Added tests/resilience_smoke.py and these three documentation files. Existing visual styling is unchanged.

Lint, TypeScript and production builds passed. The sandbox initially blocked Turbopack port binding. An authorized fresh-cache build passed after warm retries failed. Webpack also passed. All three Chromium scripts passed on the final default build with desktop, tablet, mobile, empty search, keyboard dialog, malformed storage and failed write coverage. The system Playwright driver was missing, so verification used a temporary virtual environment. Loading fallback was inspected in source. No live backend UI was available to test.

For repeat runs install Python Playwright in a virtual environment, build and start Next locally, then run tests/smoke.py, tests/decision_smoke.py and tests/resilience_smoke.py with that Python. Set CHROMIUM_PATH and GATHER_URL for nondefault installations.

Next implement P0.1, then connect browser sessions. See the backend docs/PROJECT_STATUS.md for the worker test procedure.

## Visual review — home and trip workspace

Reviewed browser screenshots before and after two design passes. The home view now uses inline counts, compact filters, editorial typography and original travel images. The workspace shows all eight section links at narrow widths, with an explicit active state. Tablet navigation uses a compact rail. Mobile uses the existing bottom bar without a duplicate menu.

Changed app/globals.css, components/gather-app.tsx, components/trip-workspace.tsx and components/trip-cover.tsx. See [photo provenance](PHOTOGRAPHY.md), public/trips and [review captures](screenshots/). Images are local and illustrative. Newly created trips use color covers. Earlier notes about missing seeded photography are superseded.

Lint, TypeScript, production build and four Chromium scripts passed. tests/visual_review.py captures home and three trip workspaces at 1440, 820, 390 and 320 pixels, checks image decoding, page width, link visibility and Budget navigation. Run it alongside the browser scripts above. Review the output directory it prints before accepting visual changes. The first navigation assertion matched a hidden cached route and was corrected to target visible navigation.

Screenshots cover seeded data and Chromium only. Physical devices, screen readers and cross-browser compatibility remain unverified. Next visual pass should cover messaging, profile and creation forms alongside the authentication roadmap.

## V3 visual audit and checkpoint

Backend b38d5e5 passed 93 tests and the private worker check. Production requires an HTTPS frontend origin and rejects outbound email pending approval. The previous missing-origin finding is resolved in code.

Reviewed 13 demo routes at 390, 768 and 1440 pixels. Priorities were to distinguish demo records from accounts, replace AI decoration with task icons and make the sample day respect the entered morning activity. Completed in components/gather-app.tsx, decision-center.tsx, trip-workspace.tsx, app/globals.css and tests/{smoke,visual_review}.py. The original /ai trip link still works. Next address the separate browser account lifecycle, then private trips. Further UI work includes reducing repeated headers on trip subsections and improving empty conversations.

Lint, TypeScript, production build and four Playwright scripts passed. The initial development test process ended early. The production suite and route audit completed without runtime errors or viewport overflow. Local screenshots are excluded from commits for privacy.

## V3 account connection

The UI baseline is 17cca89 and the authentication backend is b38d5e5. Added components/account.tsx, account.module.css, lib/accounts.ts and tests/account_browser.py. Updated app/[...screen]/page.tsx, app/globals.css, components/gather-app.tsx and next.config.ts. The preceding audit's missing-account-UI and missing-origin findings are resolved. Travel records are still browser-only.

The isolated browser flow passed twice, covering registration, login, resend cooldown, verification, profile save and reload, logout, password recovery, replacement login, session expiry and incomplete reset links. Fixed a reload failure after verification and randomized test credentials that occasionally failed the real password similarity policy. Verified the normal default-port build, lint, TypeScript, all four demo scripts and a 13-route Chromium pass at 390, 768 and 1440 pixels. Reviewed sign-in at all three widths. No live provider or production test was performed.

Next implement private trip persistence and owner permissions, followed by invitations and RSVP. Do not import the browser demo as private records.

## Anywhere milestone

Backend e082bcd adds transient comparisons and persisted private polls. The additive migration was applied to local gather_db. See GATHER_ANYWHERE.md for the scope and fixed assumptions. Frontend changes cover app/anywhere, app/ballot, lib/anywhere.ts, app/globals.css, components/gather-app.tsx, next.config.ts, tests/account_browser.py and the documentation set. Earlier demo trip data remains separate.

Verified the previous 93 accounts tests and worker outage smoke, then all 104 Django tests on gather_test_db. Django check, migration drift, lint, TypeScript, production build and four demo scripts passed. The integrated Chromium test exercised authentication, solo and group comparisons, exclusion, private invitation, anonymous vote and closure. Reviewed the intro, form, results and home at 390, 768 and 1440 pixels. The browser audit visited 13 existing screens without runtime errors or page overflow.

Visual priorities addressed were duplicate home creation controls, generic entry points and hard-to-read cost trade-offs. No sparkle branding remained in the audited UI. Next reduce repeated trip headers and improve empty conversations. Screen readers, physical devices and non-Chromium browsers are unverified.

All travel inventory is fictional. The organizer enters the constraints. Links are private bearer invitations and require a reachable instance. No production release, analytics or real purchases. Next build private owner membership and confirmed conversion of an agreed result into a trip.

## Local account recovery

Anywhere frontend 3ceaac3 completes backend e082bcd. The session warning came from a missing Django server, confirmed by HTTP 500 via Next. npm run dev now checks the Gather health response and starts the sibling Django server if absent. npm run dev:ui retains frontend-only startup. PostgreSQL and Redis must be running. A managed Django server uses --noreload, so restart development after backend code changes.

Changed package.json, scripts/dev.mjs, components/account.tsx, lib/accounts.ts and tests/account_browser.py. Verified reuse and startup, lint, TypeScript, build, live signed-out browser state, simulated 500 and reconnect, isolated account and ballot flows. Genuine outages show an actionable recovery screen. Next implement confirmed private trips.

## Private trip milestone

Session recovery 7fd8dbd and backend 4025a7a are verified. Added app/my-trips/page.tsx and lib/trips.ts. Updated components/account.tsx, app/anywhere/polls.tsx, next.config.ts and tests/account_browser.py. Sign in and follow My private trips to add or edit destinations, dates, travel mode and notes. Confirming a winner closes an open poll and creates one private group plan. The demo stays separate.

111 backend tests passed. Lint, TypeScript, production build, four demo scripts and integrated Chromium account, voting and trip tests passed. Inspected 390, 768 and 1440 pixel captures and checked the local server at port 3000. No live offers or booking integration. Next implement scoped membership invitations and RSVP with explicit consent. Ballot links do not grant trip access.

## Public pitch and account recovery · 27 December 2026

Starting points were frontend 0b4edbd and backend 4025a7a. Run `npm run dev` in together-app with local PostgreSQL available. The launcher starts Django if needed. Open http://localhost:3000. If a previously running API stops, restart the combined launcher and select Reconnect. For a presentation without dev tools use `npm run build` then `npm run start -- -H 127.0.0.1 -p 3491` while Django is running on 8000.

1. Introduce the group problem at / and use /#cities to look up Nairobi. Only request device location with consent.
2. Follow Start planning to /register with a fresh test address and a unique password of at least 12 characters. Sign in at /account. For a repeat attempt choose Sign in instead. Registration guidance avoids confirming account membership. Local email is console-only.
3. Create a private plan at /my-trips. Show /anywhere with sample prices, share a poll in a separate local browser context and save the winner. The seeded workspace at /demo is browser-local and separate from real accounts.

Changed the root layout, landing and catch-all pages, demo navigation, account form and client, private trip destination field, city finder, assets and browser tests. No backend schema changes. The proxy returned a signed-out JSON response after restarting a stopped API. Registration reproduced a 201 followed by a generic 400 on repeat submission. This does not establish the cause of any individual report.

111 Django tests passed and no migration drift. After correcting a directory type annotation and reconnecting Django, lint, type check, default production build, isolated account and voting integration, pitch_browser.py, visual_review.py and all three smoke scripts passed. Inspected desktop, tablet and mobile screenshots. Location tests simulated coordinates and denial in Chromium. Physical device accuracy remains unverified.

Next prioritize a verified mail sender and end-to-end inbox test, then an approved travel data provider with freshness labels. Public access requires separate deployment approval and HTTPS. Keep illustrative prices labeled and obtain evidence before adding customer counts or endorsements.

## Local sign-in troubleshooting

Updated components/account.tsx, components/account.module.css and lib/accounts.ts with optional password visibility and retry guidance. Submission hides the password. The response still avoids confirming account existence. tests/account_browser.py covers a rejected password, retry with uppercase email, authenticated session and reset. Chromium integration, lint, TypeScript and default build passed. Inspected sign-in at 390, 768 and 1440 pixels.

Failed registration does not set a new password on an existing account. For your own local development account only, an authorized operator can run `.venv/bin/python manage.py changepassword 'lowercase-email-here'` from gather-backend and enter the new password at the hidden prompts. If no account exists, register and wait for confirmation. No live credentials changed during testing. Real inbox recovery remains pending.

## Account photos and save feedback

The signed-in /account page now shows a circular preview, add, replace and remove controls, unsaved changes and save results beside the button. /profile remains a separate demo. Updated components/account.tsx, account.module.css, profile-photo.tsx, lib/accounts.ts and tests/account_browser.py. Deploy the matching backend field and serializer before using this client.

Chromium submitted a synthetic bio and photo together, verified both after reload, then removed the photo and verified persistence. An unreadable file was rejected. Inspected masked 390, 768 and 1440 pixel screenshots. Session expiry, login, account recovery, voting and trip flows passed. Lint, TypeScript and production build passed after correcting an event target type. The reported failed save was not reproduced. The confirmation had been above the form.

Only a centre-cropped 384px JPEG thumbnail is submitted. PNG, JPEG and WebP inputs up to 8 MB are supported. Profile photos stay on the account and are not published to guest polls. Cropping is automatic. Consider an adjustable crop before upload next.

## Discovery after sign-in and local chat

Backend bc4de60 supports the discovery screen. Sign in at /account, edit your bio or choose a city. Saved interests immediately reorder the recommended destinations. Select a suggestion to ask the local planner about it or carry it to a new trip. Group listings are opt-in and revocable. Reviews consist of a rating and highlight from a self-reported past trip. Earn Rally the crew, Group decision and Local tip through poll votes, confirmed conversion and a published review.

Changed account navigation, discovery and flight components, city finder, trip listing controls, the typed trip client, city guides, local AI startup and Next proxy configuration. Added a Wikimedia landmark handler and licensed Nairobi photo. See [local testing](LOCAL_TESTING.md) and [data sources](API_INTEGRATIONS.md).

The Django suite passed 119 tests. Chromium verified two-turn local inference, account recovery, photo and bio persistence, city selection, absent fare credentials, poll conversion, city listings, review publishing and all three badges. Fixed a duplicate departure input on city changes and added a regression check. Tested the AI offline state separately. Inspected 320, 390, 768 and 1440 pixel layouts. Lint, TypeScript, production build and pitch tests passed. London and Paris returned real Wikipedia results. Some are historical sites.

The model gives suggestions and can be inaccurate. AI answers are temporary. The model files and runtime key stay local. Only the city feed uses actual shared plans and ratings. The demo remains separate. No hosted site, real payments or reservation calls. Next test with consenting local users and verify the fare integration using approved access before showing indicative numbers to testers.

## Trip Match

Added app/match, navigation from the landing and discovery pages, API routing, client errors and browser tests. Backend ada01f2 adds isolated swipe rounds. See [local testing](LOCAL_TESTING.md) for the game and the public preview options. The temporary loopback API started for this rehearsal can be stopped with `systemctl --user stop gather-local-preview-api`. It is not enabled at boot.

All 122 Django tests, lint, TypeScript, standard production build, isolated account flow with one host and two guests, swipe gestures, undo, automatic reveal and revocation, solo and previous pitch, demo, decision and resilience checks passed. Inspected desktop, tablet and mobile screenshots and reduced the card height for narrow phones. A host has one active round at a time. The five-card deck is fixed. Session-based seats do not prove unique people. The current invitation works only locally. Public deployment and a GitHub push of this milestone are pending approval.

## Trip Match redesign

The Next route and the public beta share components/match. The six-question Travel DNA quiz reorders Explore locally. It leaves the five-card voting order unchanged. The new Must go preference breaks ties on likes. Solo shortlists and group results can be exported as JPEGs without invitations or player names. Bookmarks, badges, theme and quiz results belong to the browser profile and can be visible to anyone sharing it.

Verified the Next build, ESLint, isolated account and voting flows, touch and keyboard input, mobile through desktop layouts, and the standalone preview. For repeatable checks see beta/README.md. Next research task is to observe whether invited players discover the star, finish voting and understand the reveal without coaching.

## Discovery homepage

The homepage and public beta share a manually controlled destination gallery, activity search and four mood filters. Searches run in the browser. The five featured guides and ballot order are unchanged. The full app also retains its separate city directory and opt-in location search. The public beta offers practice and group rounds without account registration.

Tested at 320, 390, 768 and 1440 CSS pixels in Chromium. Browser regression checks include carousel navigation, filtering, keyboard submission, clearing an empty search, moving focus to Trip Match, private voting and postcard export.

## 3D postcards and Scout

The homepage renders CSS 3D postcards with pointer tilt, horizontal drag, arrow controls and a reduced-motion fallback. Scout runs in the browser. It preserves direct guide matches, then ranks destinations by cosine similarity to ten hand-written activity examples with inverse document frequency weights. Travel DNA orders ties and personalizes suggestions. No API keys, inference charges or prompt storage. This is English-language retrieval across five guides, with no generative chat, booking, price or availability checks. It can miss synonyms and does not understand negation reliably.

The standalone browser test exercises natural-language matching, empty results, motion preferences, drag interaction and multiplayer voting. Next evaluate relevance against real anonymized examples provided voluntarily by testers before expanding the catalogue.

## 100-guide discovery

Discovery includes 95 new photo guides and the original five destinations. Each additional guide includes two authored activity suggestions. Scout ranks locally with keyword matching, weighted text similarity and a multi-interest bonus. Saved places and Travel DNA influence the default order. Generate my escape opens successive ranked guides. Show me more adds ten at a time. The group ballot remains the original five, with no schema change. Bookmarks use a versioned format with legacy reads.

The managed beta exposed D1 and R2 without a Workers AI binding. This milestone uses offline photo preparation and prewritten text. There is no hosted LLM or live availability lookup. The account biography is not sent to the public beta. Next test the catalogue with real travel prompts and design per-round destination lists with stable versioning.

## Gather Memories studio

The homepage has a weekly destination spotlight and a keepsake studio next to the group game. Catalogue totals and photo counters were removed. Voting progress remains visible.

The studio uses browser memory, Canvas and CSS perspective. Add up to 12 JPEG, PNG or WebP files, each up to 12 MiB and 50 megapixels. It converts the selected image to a JPEG with a maximum side of 1600 pixels. The first photo is the cover, followed by one page per image. Crop, reorder, caption, select colours and export the book as a raster PDF or a flat mug, towel or mat design as JPEG. The curved mug and angled textile views are visual approximations. These files are digital previews with no printer-specific bleed, colour profile or resolution guarantee.

Demo bag items are export snapshots, so removing an editor photo does not remove its bag snapshot. Remove each item or close the studio to discard them. Nothing is uploaded or persisted by Gather. Users retain their original files and any downloaded designs. Closing or reloading loses the current project. No purchases, payment details, printer integrations or fulfilment are enabled.

Run tests/memories_browser.py with the beta preview running. The test uses only project artwork. It checks image validation, editing, downloads, screen widths and absence of HTTP requests while designing. Inspect the generated test book with pdfinfo. Test shared albums, persistence and actual ordering separately if later authorized.

## Pinned navigation and photo calendars

The main homepage puts City Finder and the planning shortcuts before the footer. Both interfaces keep the header pinned, with scroll margins for keyboard focus. The desktop Trip Match buttons size to content.

Memories now exports a Monday-first January–December calendar as a 12-page PDF. The preview and export share the same UTC date calculations. Select a year and month and tap a thumbnail to assign it. Unassigned months reuse the photo list in order. Crop settings follow the source photo. All work remains in tab memory and the demo bag is simulated.

Run tests/scroll_calendar.py against a running preview with BETA_URL set to its origin. It checks header position down the page, responsive controls, photo assignment and the PDF page count. The 2028 sample covers leap day and a six-row October.

## From destination to departure

Use the full app with backend migration trips 0003. The homepage shows the signed-in traveler’s next trip and first unchecked task. My Trips saves four readiness tasks per private trip. Trip Match winners and Anywhere sample comparisons open a prefilled form, including after signing in. The organizer still enters everyone’s dates and budgets. Copy reminder prepares text for private sharing. It does not contact guests. The demo keeps its own data and collapses secondary sections on mobile.

Memories now supports one optional IndexedDB draft per browser origin. Save again to update it. Restore after reload or delete on a shared device. The demo bag remains temporary. Drafts are accessible to anyone using the browser profile.

Verified lint, TypeScript, production build, isolated account and multiplayer journeys, demo workflows, solo and beta rounds, calendar export and draft save, reload, restore and deletion at four widths. Next steps include separate guest availability input and individually revocable invitations.

## Memories reader

After adding photos, select Open photobook or Open calendar. The reader starts at the cover or January and follows PDF order. Use the on-screen arrows, horizontal swipes, Left and Right, Home or End. Escape or the close button returns to the same edit selection. The reader draws one page at a time locally and respects reduced motion.

Run tests/memories_reader.py with BETA_URL pointing to the main site or the standalone preview. Chromium covered page limits, captions, keyboard navigation, swipes and all twelve months at 320, 390, 768 and 1440 pixels.

## Writing on Memories pages

Try sample photobook opens two editable pages without uploading photos. Add page with this photo creates another page when only one image is available. Both the studio and reader support taps, drags, swipes and buttons. Inside the reader choose Write to edit the current story. Text appears below the photo with independent font, size and color per photo page or calendar month. Stories support 320 characters and up to eleven explicit lines. The rendered size shrinks to fit. Reusing an image on the calendar keeps each month’s story independent.

Save draft stores these settings on the device. PDF export renders the text into the page image. Chromium tests in tests/memories_writing.py cover text styling, page turns, recovery and export. Checked a rendered two-page PDF and touch gestures on both local servers. The standalone preview must be restarted after rebuilding because it loads the bundle at startup.

## Desktop page turns and phone preview

The previous mouse handler discarded drags on mouse leave. Pointer capture now keeps desktop drags active outside the sheet. Both preview sizes also accept horizontal trackpad gestures and calendars support vertical mouse drags. The standalone preview accepts an optional GET-only LAN binding for same-network phone tests.

Reproduced the failed drag before the change. Verified clicks and drags across the page edge for both formats in tests/memories_desktop.py. Chromium checked the LAN preview at four widths on the host computer. Physical phone connectivity depends on the local network. Lint, TypeScript and the production build passed.

## Gather Memories · MemoryMaker

Open /?memories in the app or standalone preview. The React and TypeScript studio uses Tailwind utilities and a locally bundled Inter font. Pick Photos, Layouts, Backgrounds, Text or Decor. Drag from the library or choose a frame and tap a photo. Select a caption to write on the page. Use Preview to flip through book spreads or calendar months and export a PDF. Mugs and totes export one JPEG per side. The cart uses sample USD prices and simulated checkout. Classic studio still opens the earlier editor and its separate draft.

Each browser origin keeps one autosaved project covering all four products. Metadata, view and cart use localStorage. Uploaded images are resized and re-encoded before storage in IndexedDB. The studio accepts up to 48 JPEG, PNG or WebP photos, 12 MB each. Use Clear project to remove local work, including the demo cart. This is device storage shared by the browser profile. There is no account sync or remote printing. Undo and redo cover up to 40 in-session changes. After updating the standalone preview, restart the server to load the compiled bundle.

Verified lint, TypeScript, production and beta builds. Chromium ran tests/memory_maker.py at 320, 390, 768 and 1440 pixels. Checked drag placement, two-page spreads, text, undo and redo, crop controls, smart layout, restored uploads, each product, preview, cart and simulated checkout. Checked five-page book and twelve-month calendar PDFs using pdfinfo. The classic studio tests still pass. Tested touch gestures via Chromium against the local app, desktop preview and LAN preview. No physical phone test or public deployment.

## Studio reliability, checkout and owner reports

Open /?memories for the studio and /admin for the Next owner dashboard. Node 24 provides SQLite. The first local insights request creates .gather-data/owner-key and insights.sqlite in the web checkout. Use the key privately in the dashboard. GATHER_OWNER_KEY and GATHER_INSIGHTS_DIR can override these defaults. Back up the directory securely, exclude it from Git and use persistent storage on a deployed Node server. The standalone local preview writes to the same directory when started from gather-web. Its reporting endpoint is disabled. On a standalone deployment without this API, ?owner shows only the current browser’s offline fallback. Local fallback records do not automatically sync.

The waitlist stores name, email, selected interest, time and approximate country. Unique email addresses are counted once. CSV exports quote cells and neutralize formula prefixes. Visit counters reflect page loads, including repeats. Clicks are batched by a fixed event vocabulary. No form values, photo data, session identifiers or raw IP addresses go into event counters. The browser contacts ipapi.co for approximate place names, with no credentials or referrer. That service sees the connection IP. Blocked lookups group under Unknown. Do Not Track and Global Privacy Control disable visit and event tracking. Review consent, retention, access logs, abuse protection and hosting before public release.

The project store migrates page and slot identifiers, retains placement IDs across photo swaps, and snapshots each cart item with its own design, price and identifiers. Autosaves wait 220 ms and flush when closing or leaving. Uploaded photos stay in IndexedDB, including 280-pixel thumbnails. Book turns honor reduced motion. Checkout is a local simulation. It uses estimated shipping of USD 5.99 plus USD 1.50 per additional item, discards delivery details, and does not create a paid or fulfillable order.

Checks passed for lint, TypeScript, Next production build, standalone build and local worker validation. Chromium exercised both versions at 320, 390, 768 and 1440 pixels. tests/studio_upgrade.py requires an isolated server and matching temporary GATHER_INSIGHTS_DIR under /tmp. It checks page isolation, 3D turns, keyboard and edge control, persistent cart edits, shipping, owner access, mocked geographic lookup and CSV. tests/studio_scale.py uses 21 synthetic 3200 × 2400 images and blocked network endpoints to verify resizing and offline recovery. Browser testing does not establish physical device performance or a guaranteed frame rate.

## MemoryMaker physical catalog

The five categories now offer 25 types. The type selector opens a scrollable Designs panel with eight styles rendered against the selected surface. Photos and saved captions stay available across types. Each type retains its own draft. A first switch within a product family carries over matching surfaces, while returning to a type reopens its previous draft. Editing a cart item uses a separate workspace and restores the original draft on update.

Prices in components/memories/maker/catalog.ts are illustrative USD cents. Change the base prices, finish upgrades, included units and fees there before taking real orders. Books charge for inner pages over the allowance. Monthly calendars support 12–24 months and posters show one year. The mockups represent editing zones and proportions. They are not supplier production templates or embroidery digitization files.

Lint, TypeScript, Next production and standalone builds passed. Chromium checked the catalog, header prices, zone and caption recovery, extra units, quantities, cart isolation, reload, large uploads, classic reader and writing flows, and isolated checkout and owner tools. Reviewed catalog screenshots at 390, 768 and 1440 pixels. Use tests/studio_catalog.py with GATHER_URL pointing at a local server.

## Public totals

The home and studio headers show shared waitlist registrations and recorded visits. Repeat opens count as visits, analytics opt-outs are respected, and one normalized email counts once. The totals action exposes only two integers. Visible pages refresh every 30 seconds and after a visit or successful registration. Offline browser records stay separate.

Node previews use the existing SQLite insights store. The standalone worker needs beta/drizzle/0001_public_totals.sql applied to its D1 binding before release. Its waitlist and visit count are separate from local data. The worker accepts registrations and visits and serves totals only. Its private signup records require database access. Review contact data retention and access before publishing.

Lint, type checking and both builds passed. tests/public_totals.py ran against an isolated Next server with two browser contexts at 390, 768 and 1440 pixels. Verified the worker with SQLite and checked both local preview endpoints.

## Travel and photo homepage

The new homepage explains trip planning and photo products together. Discover (?discover), Plan a trip (?plan) and Gather Memories (?shop) are directly linkable views in both builds. The previous ?memories link still opens the editor. The safari image is original generated artwork. Group matching uses the existing five-destination deck and supports two to eight players. The phone preview accepts public insights requests but does not host shared rounds.

The planner saves one draft per browser. My Trips in the full app can import destination, dates and group mode, with the party size in editable notes. Users still confirm before saving a private trip. The standalone build has no account backend. Saved places, recent guides and the photo project remain browser-local and may be visible to other people using the same browser. Pricing and checkout are demonstrations.

The public waitlist count now appears next to signup. Visit totals remain available in the owner UI and the aggregate API. Desktop and mobile Chromium checks covered navigation, planning, draft reload, calendar entry from the storefront, counts, catalog and checkout, voting, and the authenticated trip workflow. The isolated PostgreSQL test database needed the existing trips.0003_trip_completed migration. Lint, type checks and both builds passed.

## Family stories and headwear

The Gather wordmark remains unchanged. The homepage has a manual trip and family album photo switch, larger controls and wrapping destination filters. The family scene and product shots are generated illustrations. Headwear uses 11 photos across six products, plus a storefront collection. Print zones in components/memories/maker/hat.tsx position the artwork on each view. Download mockup saves a JPEG of the current hat view. Download side keeps the standalone artwork. These are visual approximations pending supplier samples.

Checked lint, TypeScript, Next and standalone builds, the 25-type catalog test and landing flows at 320, 390, 768 and 1440 pixels. tests/hat_views.py verified shots, blank backs, mockup downloads and cart previews in Chromium at 390, 768 and 1440 pixels. Reviewed screenshots and the cap export. No age-specific participant study was conducted.

## Photo-only Gather

The Next and standalone homepages now share components/memories/shop.tsx. The old planner, match, demo, ballot and private-trip links return to the shop. Prior travel modules and private data have been preserved off the public navigation. Existing travel-specific browser scripts describe retired flows. Account editing, waitlist, owner reporting, local projects and simulated checkout remain. /?product=hat opens the last hat design and /?memories resumes the studio.

The six storefront product shots are generated mockups. Cap positions, sizes, rotations and finishes are stored per surface. The editor and JPEG mockup use the same crown projection. The direct-print artwork download uses PNG to retain transparency. Product geometry is illustrative and requires supplier verification before printing.

Checked the shop, editor, mouse and emulated touch manipulation, browser persistence, 25-type catalog, all hat zones, mockup downloads, waitlist and cart isolation with Chromium. Reviewed desktop, tablet and mobile screenshots. The standalone and Next builds, ESLint and TypeScript checks passed.

## Photo-first gifting and resizing

The storefront tries one image on seven default products. An occasion supplies an editable English or Kiswahili caption. Selecting a preview replaces the first surface in the active variant with undo available. Photo size changes the centred frame within each layout cell, Fit whole photo preserves the original aspect ratio, and Scale adjusts the crop. Caps keep their separate patch handles. Creative tools include three book layouts, a side-by-side layout, theme cycling, handwriting and photo effects, and an on-page QR for an externally hosted HTTPS link. Plain-background removal samples the upper left corner. It is not portrait segmentation.

The local Node preview and Next route share a temporary in-process contribution inbox, limited to one hour, 12 images per link and 48 pending images per process. Guests get a write-only link. The organiser retains a separate read token in session storage. Use a reachable HTTPS origin for sharing. The static worker has no collection storage. Before public release provision durable private storage, abuse controls, deletion and retention workflows, and test multi-instance access. QR destinations must remain accessible and are visible to anyone with the book.

KSh is an illustrative conversion at 130 per USD. Matching pairs set quantity to two. Pickup, M-Pesa, card and group costs are demo flows. Orders, live payment collection, automated updates and supplier fulfilment remain disconnected. Real 360-degree headwear views, worn previews and additional fabric choices need corresponding assets and supplier specs.

Verified with ESLint, TypeScript through the Next production build with Webpack, standalone beta build and Chromium tests photo_first, landing, hat_views, studio_catalog and memory_maker. Reviewed 390, 768 and 1440 screenshots. Turbopack could not bind its compiler port in this environment. Run npm run build -- --webpack as a fallback.

## Waitlist visibility

The shop shows the waitlist button and shared count below navigation. The lower print section links to #waitlist. Verified the standalone build, lint, type checking, isolated signup and duplicate handling, and initial visibility and dialog opening at 390, 768 and 1440 pixels.

## Account recovery

Set GATHER_ACCOUNT_ORIGIN to the hosted Django HTTPS origin at Next build time. Without it account rewrites use the local Django port. Configure Django ALLOWED_HOSTS and GATHER_FRONTEND_URL for the deployment. The account outage screen offers guest design and print waitlist links while keeping Reconnect available. Verified production Webpack build, lint, types and Chromium at 390, 768 and 1440 with mocked unavailable and signed-out responses. Live authentication remains unverified.

## Meet Gather and the book logo

The shop header and footer link to /welcome on Next and the standalone preview. This public introduction works independently of the account service. The shared Brand component uses the book tab icon with the wordmark and collapses to the icon on compact editor bars. Webpack now compiles the studio utility list alongside the existing Turbopack and standalone support. Run tests/welcome.py with GATHER_URL set to a local origin to check navigation, signup access, the guest return path and the editor header at 320, 390, 768 and 1440 pixels.

## Mats, availability and business estimates

The main shop and Classic studio now offer neoprene, coir, rubber and microfiber mats. Confirm the example sizes, prices, print processes and finishes with suppliers before selling. The business section at /#business produces text estimates using base prices only. Company and delivery fields stay in the browser.

On a Next server with persistent writable storage, open /admin with the owner key and use Stock availability. The stock table shares the insights database. The public API returns unavailable type IDs only. For a read-only deployment set GATHER_OUT_OF_STOCK to comma-separated IDs such as coir,rubber. The standalone worker also accepts this environment variable. Dynamic updates on serverless infrastructure require persistent shared storage. Stock controls are manual and do not reserve or decrement quantities.

Verified the production Webpack and beta builds, lint, TypeScript, all 29 types, owner permissions and separate shopper sessions, Classic mat rendering, corporate downloads, checkout blocking and responsive layouts at 390, 768 and 1440. Use tests/materials.py on an isolated Next server with GATHER_TEST_ORIGIN and GATHER_TEST_KEY only.

## Public waitlist count

The production totals endpoint returned 503. For Next on Vercel configure TURSO_DATABASE_URL and TURSO_AUTH_TOKEN as server-only variables for a persistent libSQL database, plus GATHER_OWNER_KEY for admin access, then redeploy. Tables initialise on first use. Local development continues to read .gather-data/insights.sqlite. Local records and browser-only registrations are not automatically uploaded. The counter displays loading, current, last known or unavailable states. Verified local counts, isolated signups, duplicate protection, 503 states, layout at three widths, lint, beta and production Webpack builds. Hosted database credentials were unavailable for production verification.

## Book lengths

The main photo book editor offers 25, 50 and 100 interior pages plus a separate cover. The existing starter and custom lengths remain available. Shrinking keeps excess interiors in savedPages for later restoration. Pricing follows each binding’s included pages and extra-page rate. The shared tray allows 101 uploads. Business estimates include the chosen length. Verified lint, standalone and production Webpack builds, the 29-type catalog, book pricing, final-page navigation, caption restoration after reload, and cart labels at 320, 390, 768 and 1440 pixels. The 100-page export contained 101 PDF pages including the cover.

The public waitlist widget caches only the last verified aggregate and timestamp for up to 24 hours on failure. Verified 503 handling, reload, a fresh browser without a count, recovery and duplicate prevention in the standalone preview. Production returned 503 and requires checking Vercel settings and logs.

## Shirt collection and demo order terms

The shop and studio include front and back shirt mockups, eight colours, a garment measurement guide and matching cart items. Confirm supplier sizes, pricing, fabric colours and policy terms before paid orders. TypeScript, targeted ESLint and the beta build passed. Direct Chromium checks covered desktop and mobile, including a 53 × 73 cm fit match and separate Pine L and Rose S cart lines. The system Playwright driver was unavailable for tests/shirts.py.

## Photo placement and editing

Position photo opens a flat frame preview across the nine collections. Drag, zoom, fit, rotate or mirror, then apply one edit or fit and colour adjustments across a design. The Photos panel can hide used images. Crop percentages describe rectangular frame coverage. The enlargement warning compares source pixels to the design canvas. Physical print DPI and product trim still need supplier specifications.

TypeScript, targeted lint, beta build and Playwright photo checks passed. Chromium also verified hiding and restoring used photos. Playwright installed in a temporary directory enabled the shirt tests and exposed an opening-event race in matching-shirt colour selection. Fixed and verified at 390, 768 and 1440 pixels.

## Production storefront sync

Merged the shirt and photo editing branch with the local install experience. The compact navigation keeps account, business, caps and product links under the mobile menu. Unavailable public totals stay hidden when there is no verified count. Failed signups keep their form data for retry and distinguish browser-only saves from confirmed registrations.

Clean Next.js production build, lint and standalone build passed. Chromium verified the landing page, photo-first flow, nine editors, shirt options, cap views, install controls, duplicate signups and simulated outage recovery. Test records used isolated storage. On Vercel, an insights response with reason storage_unconfigured indicates missing or invalid database configuration. Check production TURSO_DATABASE_URL and TURSO_AUTH_TOKEN, plus GATHER_OWNER_KEY for owner access. Redeploy after configuration changes and confirm the shared report before promoting signups.

## Waitlist display and recovery

The owner confirmed at least 5,000 external registrations. The public badge uses this minimum, never adds potentially overlapping lists, and keeps the last verified higher website count for up to 24 hours during outages. The four decorative portraits use existing sample scenes. Owner reports and exports remain database-only. Pending browser records survive reload. Visitors can retry with the same email and the browser removes the pending entry only after confirmation.

For a production storage_unconfigured response, set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN for the same database in the Vercel Production environment. Use a token with write and schema permissions. Set a private GATHER_OWNER_KEY for /admin and redeploy. Check totals and verify a consented signup appears in the shared dashboard. Do not clear browser storage before retrying unsent records.
