# Integration status

Travel integrations are disabled. No provider traffic, checkout or billing is authorized by this implementation. The backend owns secret-bearing adapters. Before activation, verify provider eligibility, attribution, quotas and retention. Use mocks and separate live, indicative and sandbox results.

Order after the private trip milestone is Geoapify with MapLibre, Travelpayouts, Viator and Duffel test mode. Later evaluate Booking.com and Skyscanner. See PRODUCT_SPEC.md for scope.

Django accounts are connected through a same-origin allowlist. Development email uses console output. Automated tests use local sinks. Production sending is disabled. No travel provider account or credential was configured.

Anywhere uses fixed test scenarios only. [Geoapify pricing](https://www.geoapify.com/pricing/) lists 3,000 free credits per day and up to five requests per second with commercial use subject to limits and required attribution. Confirm endpoint costs, source credits, storage rights and account terms again before activation. No API key is needed for the local scenario flow.

## City lookup

Browser geolocation runs on explicit request over HTTPS or localhost. The client ranks nearby cities in memory. No device coordinates enter URLs, logs or trip submissions. Saving a trip submits the destination text. The public directory is fetched on demand and supports name prefixes. It provides approximate city centres, not live address lookup or inventory.

City data © [GeoNames](https://www.geonames.org/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [cities15000 extract](https://download.geonames.org/export/dump/cities15000.zip) retrieved 27 December 2026 was sorted by descending population and reduced to 34,313 rows of name, country code, latitude and longitude rounded to four decimals in public/cities.json. Smaller places may be missing. Free-text destinations remain available.
