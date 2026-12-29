# Trip Match developer preview

[Play the public beta](https://gather-trip-match.martin-owino-4304.chatgpt.site/). Use this directory to change the standalone game. The full Gather application shares the same UI and supports signed-in hosting at `app/match` with a Django API.

## Run locally

From the repository root, use Node 24 and npm.

```sh
npm ci
npm run beta
```

Open http://127.0.0.1:3286. Start a round and copy the invitation into a different browser profile for each guest. Check that the results appear after the last ballot, then end the round and verify the invite no longer works. Stop with Ctrl+C. The preview uses an in-memory SQLite database that resets each time. No hosting credentials or backend checkout are needed.

## Edit and verify

- `client.js` mounts the shared React interface in `components/match`. `page.html` provides the shell.
- `server.mjs` handles the HTTP API and expects a D1 binding named DB. `preview.mjs` implements the subset it uses locally.
- `drizzle/0000_rounds.sql` defines the initial schema. Keep existing migrations unchanged.
- `build.mjs` uses the fixed five-card deck and the separate discovery catalogue of 100 guides. Keep card order stable across active rounds. Photo credits are in the game footer and [photography notes](../docs/PHOTOGRAPHY.md).

Restart the preview after edits. Run `npm run beta:build` to generate the standalone Worker at `build/trip-match.mjs`. The Sites deployment is managed separately. GitHub pushes do not publish to the live database or change the public site.

Keep invitation links, visitor IDs, databases and credentials out of commits and bug reports.

With the preview running, use Python with Playwright installed and Chromium at /usr/bin/chromium to run `python tests/beta_browser.py`. This creates a three-player round, verifies discovery filters, search, the quiz, saved places, tie breaking and a downloadable postcard, then closes the test round. Leave BETA_URL unset for local checks.

With the same local preview, run `python tests/memories_browser.py` to check the photo editor, exports and checkout simulation. The test uses Gather sample images and checks that image processing never sends photos to a server. The studio is client-only. Image data URLs are allowed by the image policy for local thumbnails, while scripts remain same-origin.

## Phone testing

On a trusted Wi-Fi network set GATHER_PREVIEW_HOST to this computer’s private IPv4 address when starting npm run beta. Open the printed HTTP address on the phone while the server stays running. This mode serves the preview and pictures and accepts only insights and waitlist POSTs. It never serves shared reports. Use sample artwork to try Memories. Multiplayer requires the normal preview. Browser drafts belong to each device and origin. Restart after rebuilding the standalone bundle.

## MemoryMaker

Open /?memories for a direct studio link. With the preview running, run tests/memory_maker.py with BETA_URL set to its origin. The new studio automatically keeps photo data in IndexedDB and project details in localStorage for this browser profile. On shared devices choose Clear project when you finish. The earlier photo editor and saved draft remain accessible from Classic studio. The demo checkout gathers example delivery details locally and never charges a customer or submits a print order.

## Owner reports

The local Node preview shares the web project’s SQLite store for waitlist submissions and aggregate counts. Open /admin in the Next app and use the private key from .gather-data/owner-key. Do not send real contact details over a plain HTTP LAN preview. If a standalone host does not supply the insights API, open /?owner on the same device and origin to view offline browser records. See docs/PROJECT_STATUS.md for storage and privacy details.
