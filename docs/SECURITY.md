# Security boundaries

Do not put session credentials in local storage, URLs, analytics or logs. Keep browser session cookies HTTP-only and renew CSRF before writes. Consume email fragments only on the client. Use synthetic identities and isolated PostgreSQL for tests. The demo store is shared within a browser profile. Never use it for confidential records.
