# Gather product specification

Long-term goals from the founder brief. See [the roadmap](ROADMAP.md) for sequencing and [the audit](PROJECT_STATUS.md) for verified capabilities. Provider access and billing require separate decisions.

## Product Vision

Gather helps people discover where to go, decide what
to do, find affordable travel options, plan individually
or collaboratively, and turn plans into memorable trips.

Core product modes:
1. Solo travel
2. Group travel
3. Destination discovery
4. AI-powered travel planning
5. Flight, accommodation and activity discovery
6. Travel journals and memories
7. Public, shareable and cloneable itineraries

Build a focused, competitive travel product rather than
an unfocused collection of features.

## Visual Design Direction

Preserve and evolve the existing Gather visual identity.

The experience must feel like a premium, contemporary
consumer travel brand designed by an excellent human
product designer.

Design characteristics:
- Warm off-white and ivory backgrounds
- Deep teal and forest-green accents
- Natural earthy secondary colors
- Strong editorial typography
- Generous whitespace
- Deliberate visual hierarchy
- Beautiful destination photography
- Restrained shadows
- Thoughtful rounded corners
- Accessible color contrast
- Responsive desktop, tablet and mobile layouts

Avoid:
- Generic SaaS dashboard aesthetics
- Excessive gradients
- Excessive glassmorphism
- Random decorative badges
- Oversized AI-generated headings
- Unnecessary cards and borders
- Repetitive layouts
- Decorative text with no purpose
- Copying proprietary software interfaces

Every screen must have a clear user objective.

Create a reusable design system based on CSS variables
for colors, typography, spacing, shadows and radii.

Use Lucide React consistently for interface icons.

## Human-Centered Photography

Photography must be a fundamental part of the product
experience, not an afterthought.

Use authentic, human-centered editorial travel photography.

Image subjects:
- Friends exploring destinations together
- Solo travelers discovering new places
- Couples enjoying meaningful experiences
- Families traveling
- Local markets and street food
- Cultural experiences
- Beautiful coastlines
- Mountain adventures
- Hotels, hostels and cabins
- Authentic African and international destinations

Photography style:
- Candid and documentary-inspired
- Natural expressions
- Realistic lighting
- Warm, considered color grading
- Tasteful compositions
- Diverse people and cultures
- Authentic environments
- Emotionally engaging moments

Include African travelers and destinations naturally,
while maintaining global appeal.

Avoid artificial-looking portraits, staged corporate
stock photos and repetitive smiling faces.

Where appropriate, combine human photography with
beautiful landscape and architectural photography.

Use properly licensed imagery, authorized assets or
original generated photographs.

Do not scrape or hotlink arbitrary copyrighted photos.
Track image sources, permissions and attribution.

Use Next.js Image optimization, appropriate image sizes,
responsive crops, lazy loading and meaningful alt text.

Avoid using decorative images where they distract from
important information, such as flight comparison tables.

## Frontend Information Architecture

Primary mobile navigation:
- Home
- Explore
- Trips
- Messages
- Profile

Desktop navigation should include:
- Home
- Explore
- My trips
- Flights
- Stays
- AI planner
- Messages
- Notifications
- Saved places
- Profile and settings

Maintain working navigation across the entire application.

Home:
- Personalized welcome
- Upcoming trip
- Solo and group trip creation
- Destination discovery
- Relevant travel recommendations
- AI planning entry point

Explore:
- Destination search
- Interactive map
- Beaches, mountains, culture, food and adventure
- Destination photography
- Nearby attractions
- Saved destinations
- Budget-based travel discovery

Destination details:
- Editorial destination hero
- Important destination information
- Things to do
- Suggested itineraries
- Accommodation discovery
- Flight discovery
- Estimated trip budget
- Save destination
- Plan a trip

Trip workspace:
- Trip overview
- Guests
- Invitations and RSVP
- Polls
- Shared itinerary
- Expenses and budget
- Messages
- Saved places
- Booking references
- AI assistance

Solo trips:
- Private by default
- Personal itinerary
- Personal budget
- Saved attractions
- Notes and journal
- Optional sharing
- No unnecessary group management interface

## Flagship Differentiated Feature

Build Gather Anywhere.

The user supplies:
- Departure city or airport
- Travel dates or flexible dates
- Maximum total budget
- Trip duration
- Travel interests
- Solo or group travel
- Preferred accommodation type

Gather recommends destinations based on available data
and calculates realistic estimated total trip costs.

For group trips, support multiple departure cities.

Compare destinations by:
- Combined travel cost
- Individual travel cost
- Travel time
- Compatible dates
- Shared accommodation
- Individual budget constraints

Give users the ability to turn recommendations into
destination polls, share them and create trips.

Clearly distinguish live offers, cached indicative prices,
estimates and demonstration data.

Never invent flight prices, hotel availability or bookings.

## External Provider Integrations

Implement provider-independent service interfaces.

Preferred initial providers:

Geoapify:
- Destination geocoding
- Tourist attractions
- Restaurants
- Nearby places
- Map data
- Routing

MapLibre GL JS:
- Interactive maps

Travelpayouts / Aviasales Data API:
- Indicative cached flight prices
- Destination discovery
- Flight price trends

Duffel:
- Flight search sandbox initially
- Commercial flight booking integration later
- Accommodation integration where appropriate

Skyscanner:
- Approved affiliate links and widgets initially
- Full API access only when approved

Booking.com:
- Hotel referral and accommodation integration
- Subject to affiliate and API eligibility

Viator:
- Tourist activities
- Experiences and tours
- Authorized affiliate referrals

AI planning:
- Provider abstraction
- Structured outputs
- Real data through approved tools
- Usage limits
- Cost tracking
- No fabricated availability or prices

Verify current provider terms, quotas and commercial
eligibility before activating integrations.

Store API keys on the backend, never in frontend code.
Respect rate limits, data licensing and cache restrictions.
Add timeouts, bounded retries and graceful failure handling.

Use mock providers for automated tests.

## Viral Product Features

Prioritize features that encourage organic sharing:

- Trip invitation links
- Destination voting links
- Shareable travel itineraries
- Clone another traveler's itinerary
- Public destination guides
- Collaborative bucket lists
- Travel recap cards
- Digital travel passport
- Personal travel journals
- Creator profiles

Allow low-friction guest contributions while preventing
abuse and unauthorized access.

Private trips must remain private by default.

Require explicit consent for publishing photographs,
personal information and itineraries.

## Monetization

Design for several future revenue streams:

- Hotel affiliate commissions
- Flight affiliate referrals
- Experience booking commissions
- Gather Plus subscriptions
- Premium AI planning
- Advanced price alerts
- Premium itineraries
- Clearly disclosed sponsored destinations

Start with referral-based booking.

Do not process real bookings, card payments or monetary
transactions until the necessary provider arrangements
and security requirements are established.

Subscription price experiments:
- Free plan
- Gather Plus: proposed $5.99/month
- Test an optional per-trip premium upgrade

Do not activate billing without my explicit approval.

## Backend Engineering

Use a modular Django monolith.

Introduce modules incrementally:

- accounts
- trips
- destinations
- places
- invitations
- polls
- itinerary
- expenses
- messaging
- notifications
- ai_planner
- integrations
- flights
- accommodations
- experiences
- bookings
- community
- subscriptions

Avoid premature microservices.

Use:
- UUID identifiers where appropriate
- Database constraints
- Proper indexes
- Transaction boundaries
- Object-level permissions
- Pagination
- API versioning
- Idempotency where needed
- Structured logging
- Feature flags
- Environment-specific settings
- Redis caching
- Celery for background operations

Support international currencies, time zones, date formats
and localization from the beginning.

Store monetary amounts using decimal arithmetic,
not floating-point arithmetic.
