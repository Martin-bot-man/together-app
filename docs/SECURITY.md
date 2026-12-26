# Security boundaries

Do not put session credentials in local storage, URLs, analytics or logs. Keep browser session cookies HTTP-only and renew CSRF before writes. Consume email fragments only on the client. Use synthetic identities and isolated PostgreSQL for tests. The demo store is shared within a browser profile. Never use it for confidential records.

The account client requests a fresh CSRF mask before writes and does not retry mutations. Email link tokens remain in the mounted component until use or navigation. Expired sessions clear profile state on rejected writes. Production needs an approved mail transport and a review of proxy trust, secure headers and cookie behavior before deployment.
