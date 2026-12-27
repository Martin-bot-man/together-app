# Integration status

Travel integrations are disabled. No provider traffic, checkout or billing is authorized by this implementation. The backend owns secret-bearing adapters. Before activation, verify provider eligibility, attribution, quotas and retention. Use mocks and separate live, indicative and sandbox results.

Order after the private trip milestone is Geoapify with MapLibre, Travelpayouts, Viator and Duffel test mode. Later evaluate Booking.com and Skyscanner. See PRODUCT_SPEC.md for scope.

Django accounts are connected through a same-origin allowlist. Development email uses console output. Automated tests use local sinks. Production sending is disabled. No travel provider account or credential was configured.

Anywhere uses fixed test scenarios only. [Geoapify pricing](https://www.geoapify.com/pricing/) lists 3,000 free credits per day and up to five requests per second with commercial use subject to limits and required attribution. Confirm endpoint costs, source credits, storage rights and account terms again before activation. No API key is needed for the local scenario flow.

## City lookup

Browser geolocation runs on explicit request over HTTPS or localhost. The client ranks nearby cities in memory. No device coordinates enter URLs, logs or trip submissions. Saving a trip submits the destination text. The public directory is fetched on demand and supports name prefixes. It provides approximate city centres, not live address lookup or inventory.

City data © [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [cities15000 extract](https://download.geonames.org/export/dump/cities15000.zip) retrieved 27 December 2026 was sorted by descending population and reduced to 34,313 rows of name, country code, latitude and longitude rounded to four decimals in public/cities.json. Smaller places may be missing. Free-text destinations remain available.

## Discovery

The authenticated planner uses Qwen via llama.cpp on 127.0.0.1:18086. Only the question, selected destination and last two exchanges are forwarded. The server keeps no conversation database. Turn off the local runtime to exercise the offline state. The assistant cannot make a booking, read account data or change trip records. Profile matching ranks five editorial guides in the browser by interest keywords. Diani Beach is an editorial addition to the directory.

Other city selections can query English Wikipedia via /api/sights. The server resolves the selected label against the local directory, then sends only the city centre to Wikimedia geosearch. It filters for landmarks and links to the articles. Coverage varies and results may include historic sites that no longer exist. Map reviews and Google Flights open externally only when selected.

With approved [Travelpayouts Aviasales Data API access](https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API), set TRAVELPAYOUTS_API_TOKEN in the backend .env and restart Django. Use the Check fares button for supported city or airport codes. This sends only the route and search parameters. Indicative USD one-way prices come from the provider's 48-hour cache and are cached locally for ten minutes. They are not bookable quotes. There are no live payments or reservation calls.
