# Parléo · full application gateway

The public address https://parleo-practice.parleo.workers.dev/ serves the same FastAPI study application, HTML, JavaScript, local models and SQLite databases as the Mac. The Worker forwards requests over HTTPS to a gateway-protected Tailscale Funnel listener. No static app is deployed. The earlier practice-only Worker and D1 data are retired. Their keys do not sign in to the original app.

## Operations

Keep the Mac awake, connected, and running Ollama. Start Mobile.command, then Online.command. These launchers expect the original local installation, a pinned Tailscale owner and the private gateway configuration. Stopping Online.command closes public access and restores the dedicated private listener. Stop it before stopping Mobile.command. Restart both launchers after Python changes.

The private file private/mobile/gateway.json contains ORIGIN_URL (the pinned HTTPS Funnel origin on port 8443) and PARLEO_GATE (a random 32-byte hex secret). Restrict it to the owner. Never include this file, provider credentials, network identity or course files in Git or static assets. Deploy only the gateway with Node 24 and Wrangler:

    wrangler deploy -c public-service/wrangler.jsonc --secrets-file private/mobile/gateway.json

The gateway does not replace app authentication. Public requests must pass normal password login. Registration requires a single-use invitation from the owner. Codes expire after 24 hours. The personal profile alone can read book catalogs, passages, PDFs and course video. Authenticated requests including media pass through Cloudflare. The original local provider consent and limits still apply. Browser-only unsynced drafts and device preferences remain local.

## Checks

    .venv/bin/python -m unittest discover -s tests
    node tests/online.browser.cjs

The browser check uses Chrome and Playwright against the live public login and anonymous access boundaries. Run tests/accounts.browser.cjs separately with tests/account_server.py on port 18766 for disposable account sync checks. Do not run legacy practice-site tests against the live service.
