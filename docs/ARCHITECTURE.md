# Architecture

The App Router renders a browser-local travel demo. Django owns accounts, PostgreSQL transactions and encrypted email jobs. Workers revalidate jobs before sending and Beat recovers pending work. Use same-origin session requests for accounts and keep personal data out of the demo store. Future trip APIs must authorize every operation against membership.

## Account integration

The Account link opens /account. Next rewrites the allowlisted /api/v1/auth actions to Django on loopback port 8000, adding Django's trailing slash. Development uses localhost or 127.0.0.1 on port 3000. The account UI uses Django's session and validates profile responses. /verify-email and /reset-password consume fragments in memory and replace the browser history entry with /account. Reloading before submission requires reopening the original email link.

## Browser test

Use an idle migrated gather_test_db. Build with GATHER_DJANGO_PORT=18492 npm run build, then start that build with the same variable on 127.0.0.1 port 3491. Run tests/account_browser.py with Django and Playwright available on Python's import path, setting CHROMIUM_PATH to the local Chromium executable if needed. The script expects sibling repositories, serves Django on 18492, checks the database and proxy before registering, and removes its synthetic user. Restore a normal npm run build afterward. The browser test uses memory mail and eager Celery. The backend worker smoke separately tests Redis and Beat.
