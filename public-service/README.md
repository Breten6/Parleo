# Parléo public practice

The [public Worker](https://parleo-practice.parleo.workers.dev/) serves only the six files in showcase/. The [static edition](https://breten6.github.io/Parleo/) has a separate gh-pages release. Neither deployment connects to the desktop server.

## Deploy

Use Node 24 and Wrangler 4. From the repository root, run these commands for a new Cloudflare account after verifying the Workers Free plan.

    wrangler login
    wrangler d1 create parleo-practice
    cp public-service/wrangler.jsonc public-service/wrangler.local.json

Replace local-only in the ignored local config with the new database ID. Keep the public asset directory free of credentials and private materials.

    wrangler d1 execute parleo-practice -c public-service/wrangler.local.json --remote --file public-service/schema.sql --yes
    wrangler deploy -c public-service/wrangler.local.json --dry-run
    wrangler deploy -c public-service/wrangler.local.json

The model runs through a Workers AI binding. Do not put API keys in browser files. Model access and free limits can change. The service reserves attempts before inference. At midnight UTC the daily limits reset. Failed attempts count. The network limit is five and the site limit is 100 attempts. This is not a billing cap on paid plans.

## Public data

Guest words remain on the device. Account creation copies saved word indexes and the current lesson to D1. Treat the ordered terms in app.js as stable identifiers. A randomly generated sync key is the credential. Only its digest is stored on the server. Anyone with the key can sign in and erase the account. There is no email recovery. Sign out on shared devices. D1 stores aggregate counters with daily hashed network identifiers. Old counters are pruned on subsequent use.

Cloud AI receives a question, selected text and the previous exchange for the selected word. The application does not save chat logs to D1. The browser handles synthetic speech. Keep sensitive data out of this public service.

## Checks

    node tests/showcase/service.mjs
    node tests/showcase/smoke.cjs https://parleo-practice.parleo.workers.dev/
    node tests/showcase/cloud.cjs https://parleo-practice.parleo.workers.dev/

The browser checks require Chrome, Playwright and a private/p0/screens output directory. The smoke test simulates speech events. The cloud test creates and deletes a test account and makes one real AI request.
