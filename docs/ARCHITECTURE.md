# Architecture

The App Router renders a browser-local travel demo. Django owns accounts, PostgreSQL transactions and encrypted email jobs. Workers revalidate jobs before sending and Beat recovers pending work. Use same-origin session requests for accounts and keep personal data out of the demo store. Future trip APIs must authorize every operation against membership.
