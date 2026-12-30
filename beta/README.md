# Gather photo storefront preview

Use Node 24 and npm in the repository root.

```sh
npm ci
npm run beta
```

Open http://127.0.0.1:3286/ for the shop, /?product=hat for headwear or /?memories to resume the current project. Rebuild and restart after edits. The standalone output retains the historical filename build/trip-match.mjs for packaging compatibility. Publishing and GitHub pushes are separate operations.

Set GATHER_URL and BETA_URL to the preview origin. Run tests/landing.py, tests/hat_views.py, tests/studio_catalog.py and tests/memory_maker.py with Python Playwright and Chromium. The former travel flows are retired.

## Phone testing

On trusted Wi-Fi, set GATHER_PREVIEW_HOST to the computer’s LAN address when starting npm run beta. This preview accepts insights and waitlist POSTs but cannot expose owner reports. Avoid real contact details over plain HTTP.

## Storage

Photos stay in IndexedDB. Browser storage contains project metadata and the demo cart. On a shared device use Clear project when finished. This preview does not place print orders.

The Node preview shares SQLite insights with Next. Use /admin in Next to view the shared report. Hosted workers require the waitlist migration in beta/drizzle/0001_public_totals.sql. Never commit secrets, reports or personal captures.
