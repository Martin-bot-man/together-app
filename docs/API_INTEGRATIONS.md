# Integration status

Travel integrations are disabled. No provider traffic, checkout or billing is authorized by this implementation. The backend owns secret-bearing adapters. Before activation, verify provider eligibility, attribution, quotas and retention. Use mocks and separate live, indicative and sandbox results.

Order after the private trip milestone is Geoapify with MapLibre, Travelpayouts, Viator and Duffel test mode. Later evaluate Booking.com and Skyscanner. See PRODUCT_SPEC.md for scope.

Django accounts are connected through a same-origin allowlist. Development email uses console output. Automated tests use local sinks. Production sending is disabled. No travel provider account or credential was configured.

Anywhere uses fixed test scenarios only. [Geoapify pricing](https://www.geoapify.com/pricing/) lists 3,000 free credits per day and up to five requests per second with commercial use subject to limits and required attribution. Confirm endpoint costs, source credits, storage rights and account terms again before activation. No API key is needed for the local scenario flow.
