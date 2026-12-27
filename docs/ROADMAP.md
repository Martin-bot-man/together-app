# Gather engineering backlog

Use the [product specification](PRODUCT_SPEC.md) for scope and the [audit](PROJECT_STATUS.md) for evidence. Finish each row with a regression run and record results before starting the next dependent feature.

| Priority | Milestone | Acceptance criteria |
| --- | --- | --- |
| P0.1 | Authentication configuration | Require a trusted HTTPS frontend origin in production settings. Reject missing, malformed or credential-bearing values. Validate sender and mail transport with a private sink. Check logs for link leakage. |
| P0.2 | Browser sessions | Connect registration, login, logout and profile to Django through a same-origin API path. Exercise cookie rotation, CSRF renewal, throttling and session expiry in Chromium. Keep demo data isolated across sign-ins. |
| P0.3 | Email links | Support verification, resend, forgot and reset screens. Read fragments client-side, clear them from browser history, handle sign-in safely and test expired, reused and superseded links. Verify notification delivery after reset. |
| P0.4 | Release safeguards | Automate lint, builds, browser checks, Django tests and dependency review. Check abuse controls and privacy, worker alerts, key rotation and provider failure handling before enabling external mail. |
| P1.1 | Private trip model | Create versioned UUID trip and membership APIs. Enforce ownership and object permissions with cross-account denial tests. Support time zones, solo mode, group mode and explicit invitations with expiry and revocation. |
| P1.2 | Home and trips | Replace seed data with paginated user trips. Separate solo and group controls. Introduce licensed editorial photos, attribution, responsive Image crops, accessible navigation and loading, empty and retry states. |
| P1.3 | Explore | Add destination search, map, details and saves. Use approved geodata behind adapters and test offline failures with mocks. |
| P2 | Collaboration | Persist polls, itineraries, messages and expenses in that order. Require membership, handle duplicate submissions and concurrent votes, and reconcile decimal amounts per currency. |
| P3 | Gather Anywhere | Compare single and multiple origins, dates and per-person limits. Label estimate sources and freshness. Add provider-backed AI drafts and disclosed referrals only after eligibility and quota review. |
| P4 | Growth | Require explicit publication consent, control guest abuse and test revocation for shared guides, journals, cloning and recap media. |
| P5 | Commercial readiness | Validate accessibility, performance, security, monitoring and restore procedures. Obtain separate authorization for billing, reservations and deployment. |

## V3 sequence

Account queue and production origin guard are implemented. Keep external mail disabled until provider approval. Finish browser accounts, then private trips and invitations, Geoapify discovery, shared itineraries and budgeting, Travelpayouts, Viator, Duffel sandbox, Anywhere, publishing and release controls in order.

V3 status — P0.1 origin checks and P0.2–3 account flows are implemented locally. Provider approval and P0.4 remain release gates. Next implement a private trip model, owner membership and authenticated list/create/detail endpoints with cross-account denial tests. Keep demo trips separate.

## Anywhere vertical slice

Comparison through voting is working on fictional scenarios. Next create private trips with owner membership and a confirmed, idempotent poll-to-trip operation. Cover ties, expired polls, revoked guests and cross-account access. Then add guest preference collection, invitations and RSVP before widening the inventory. Verify commercial data terms before connecting real travel sources. Analytics, public sharing and monetization remain planned.

Owner-only persistence, edits and explicit conversion are implemented. Next add group membership and RSVP with expiring invitations, cross-account access tests and separate private notes. Keep local demo plans isolated.

## Discovery checkpoint

1. Rehearse the local planner with test groups. Record where city suggestions or redemption of badges are unclear and monitor answer accuracy.
2. Validate the optional Travelpayouts fare lookup against an approved account. Improve global city and airport matching, including duplicate city names.
3. Before remote testing, add verified inbox delivery, reporting and moderation for community activity, and review access controls. Hosting requires separate approval.
4. Pending product approval, consider a group swipe shortlist or a surprise destination based on shared interests.

## After homepage discovery

1. Interview mobile testers about finding a place, starting a round and returning via an invite. Collect their own wording before choosing the next layout revision.
2. Expand the East African guides and licensed imagery independently of the five-card ballot. Version decks before changing the destinations in new rounds.
3. Prototype a shared meeting map using the existing Anywhere estimates. Show data sources and distinguish estimates from bookable fares.
4. Evaluate AI planning and live data integrations. Require consent for sharing preferences and moderation controls before introducing public profiles or community trips.

## Memories follow-up

- Usability test the editor and exports with travellers. Evaluate optional local draft recovery and print quality warnings.
- Design consent, access controls, storage limits and deletion for collaborative albums before introducing any server uploads.
- Keep checkout simulated until fulfilment, pricing, delivery coverage and payments receive explicit approval.
