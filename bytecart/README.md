# ByteCart • Local Intentra test store

## Windows setup

1. Start Docker Desktop and wait for its engine. Use the Intentra build that includes AI agent registration and /sample/purchase-preview.
2. In File Explorer extract the ZIP. Copy the bytecart folder next to your existing compose.yaml. You should see D:\intentra-ai\bytecart\start.cmd. Keep your existing .env private.
3. Double-click start.cmd. It uses your existing Compose network, starts Intentra and builds a separate store. If your local firewall image predates agent registration, rebuild it first from updated source using docker compose up -d --build firewall in D:\intentra-ai.
4. Open http://localhost:18181 and your usual Intentra operator dashboard (http://localhost:18080 on your setup). If necessary wait a minute and click Reload catalog.
5. In the store use Firewall tests. In Intentra open Decision log and wait for refresh. Look for Protected sample API and compare the receipt ID and time to Recent decisions.

## What to expect

With Atlas enabled and ordinary traffic, the catalog and laptop comparison return 200. Customer export and purchase preview return 403. A cart total is calculated on the server. No order or payment exists. The sample store uses fictional computers, prices and records. The test store has no user accounts. Keep it bound to loopback.

For a controlled test, use a private development instance with no other Atlas users. In AI agents revoke Atlas AI access. Reload catalog in ByteCart. The catalog should disappear and HTTP 403 should appear. Restore access and reload again. Revocation affects every Atlas client on that instance. If you get Review or Limited, wait a minute for traffic counters to reset.

Filtering an already loaded catalog and editing the cart happen locally. Only Reload catalog, Compare two laptops, Export customer CSV and Preview purchase send checks. Blocked actions return no protected content. A 503 holds access when Intentra is unavailable. A 401 suggests a credential problem. Check your .env and recreate the services if credentials changed. Never share the file. If only compare or preview fails, check that your local Java source includes both sample routes and rebuild the firewall.

## Optional registered application

By default the store authenticates as Atlas over the private Docker network. No domain is needed. Its decisions go to Decision log. For the optional additional Connected Applications check, supply INTENTRA_APP_ID and INTENTRA_KEY for a DNS-verified application in your local private .env, then run start.cmd again. Use only a test application you control. The store sends live application checks before Atlas checks on catalog, compare and export. App denials stop immediately and show in Connected Applications activity without an Atlas receipt. App approval still requires Atlas permission. Purchase preview uses Atlas alone because the application API has no purchase operation. Remove both variables and rerun to return to agent-only mode.

## Manual commands from the Intentra project root

Start or rebuild

    docker compose -f compose.yaml -f bytecart/store.yaml up -d --build bytecart

Stop only the store

    docker compose -f compose.yaml -f bytecart/store.yaml stop bytecart

View logs

    docker compose -f compose.yaml -f bytecart/store.yaml logs --tail 30 bytecart

Optional automated check with Python 3 on the Windows host and the default Atlas permissions

    python bytecart/verify.py

The launcher starts the firewall separately. The store requires the existing project, its MySQL, model, Redis and firewall services, and AGENT_PASSWORD. The separate Compose file leaves the original files and host ports intact. The original Compose command alone may warn about an orphan container. Use the two-file command to include ByteCart. No database reset is needed.
