# Gather local testing

Keep both private repositories side by side under their default names. GitHub access only provides source code. This setup uses your own PostgreSQL database and Redis on loopback. Use test identities. Development email is local and won't reach real inboxes.

## Fresh checkout

Use Node 24, Python 3.14, PostgreSQL and Redis. Install PostgreSQL and Redis first and start them. Create an empty development database and a role that owns it. The sample names are gather_db and gather_app.

```bash
gh repo clone Martin-bot-man/together-app
gh repo clone Martin-bot-man/gather-backend
cd gather-backend
python3.14 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
cp -n .env.example .env
chmod 600 .env
```

In the private backend .env set DB_NAME, DB_USER and DB_PASSWORD for your database. For a fresh installation only, generate SECRET_KEY and EMAIL_OUTBOX_KEYS in place using the following command. Never replace existing keys or share this file.

```bash
.venv/bin/python - <<'PY'
from pathlib import Path
from secrets import token_urlsafe
from cryptography.fernet import Fernet
path = Path(".env")
lines = path.read_text().splitlines()
example = Path(".env.example").read_text().splitlines()
for name, value in [("SECRET_KEY",token_urlsafe(50)),("EMAIL_OUTBOX_KEYS",Fernet.generate_key().decode())]:
    lines = [f"{name}={value}" if line.startswith(name+"=") and line in example else line for line in lines]
path.write_text("\n".join(lines)+"\n")
PY
.venv/bin/python manage.py check
.venv/bin/python manage.py migrate
cd ../together-app
npm ci
```

## Optional local AI installation

On Linux x86-64, from together-app, install the [Qwen2.5 1.5B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF) and [llama.cpp b13727](https://github.com/ggml-org/llama.cpp/releases/tag/b13727) runtime. Allow 1.2 GB for downloads and additional RAM for inference. These files are excluded from Git. This setup uses no hosted AI account.

```bash
(
  set -e
  mkdir -p .local-ai
  cd .local-ai
  curl -fL --retry 2 https://github.com/ggml-org/llama.cpp/releases/download/b13727/llama-b13727-bin-ubuntu-x64.tar.gz -o llama.tar.gz
  echo "2b1a813d26d2b869d7064478b5af674b3729c1fe701153999ae7c968cfd16502  llama.tar.gz" | sha256sum -c -
  tar xzf llama.tar.gz
  curl -fL --retry 2 https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf -o chat.gguf
  echo "6a1a2eb6d15622bf3c96857206351ba97e1af16c30d7a74ee38970e434e9407e  chat.gguf" | sha256sum -c -
)
```

## Try the product

Run `npm run dev -- --hostname 127.0.0.1` from together-app and visit http://localhost:3000. This starts the sibling Django server if needed and starts the optional model when installed. Use `npm run planner` separately if the frontend is already running without the model. Restart Django after changing backend code or settings.

1. Register with a new test address. Sign in. Ask Gather for a two-day plan and a follow-up. Check opening times and costs independently. Chat is temporary and clears on a city change.
2. Choose Edit profile. Save a bio like “Weekend walks and coffee”. Check that Nyeri comes first. Recommendations match interests locally.
3. Search a different city. Explore nearby landmarks or use Google Flights. If your approved Travelpayouts token is configured in the backend, try London to Nairobi for indicative prices.
4. Choose Plan a trip here and select Group. After saving, explicitly publish a group listing. Review a past trip only if you actually visited. Check your city feed and the badges. Use Manage city listing to withdraw.
5. Try Gather Anywhere using sample budgets. Vote in a second browser profile on the same computer, then refresh the owner poll and save the winning trip.

For feedback, note the device, steps, what you expected and what you saw. Omit passwords, addresses, personal notes, private invite links and tokens. Keep all testing on localhost.

## Trip Match rehearsal

Open http://localhost:3000/match to try solo. To host, sign in and choose Play Trip Match. Pick the total number of players, including yourself, then start a round. Copy the link to a separate browser profile on this computer for each friend. Two tabs in one profile share the same identity. Keep the invite for returning to a round. Enrollment is limited by browser session or signed-in account. Another session can take another seat.

Swipe right to like or left to skip. The buttons do the same thing. Undo, or change decisions at review, then lock in picks. Wait for all players. The highest like count wins, with ties shown and at least two likes required. Ending a round clears picks and invalidates the link. Access ends after 48 hours.

## Public preview choices awaiting approval

The development server, chat and local database must stay private. Localhost is only accessible on the same computer. There is no public link yet.

- For Reddit, a separate static build of solo play could be hosted on [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). This would require extracting the solo game and assets from the server app. Do not publish the private repository or a real game invitation.
- For full group testing, use an isolated HTTPS preview with a [Next.js server](https://render.com/docs/deploy-nextjs-app), [Django and PostgreSQL](https://render.com/docs/deploy-django), Redis and dedicated test credentials. [Free Render services](https://render.com/docs/free) can sleep and their free Postgres databases expire after 30 days. Review usage limits, budget and data cleanup before deployment. Leave local AI, real email, paid providers and bookings disconnected.
- Share the general game page publicly and send individual group links only in private conversations. An invite grants access to an open seat. Avoid sharing screenshots containing invite URLs.
