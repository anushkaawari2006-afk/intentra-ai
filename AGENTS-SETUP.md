# Intentra AI agent registration

## Upgrade an existing Windows installation

Use the small intentra-agents-update.zip in the existing project folder. Keep a backup of any personal code edits. The update replaces the two frontend assets, main.jsx, style.css, Aithon.java and README.md, and adds the passport entity, tests and this guide. It excludes the .env file, compose.yaml, the start script and database data. Keep the same project directory and Docker volume. If you use the full source ZIP for a new install, follow README.md instead.

From the existing project folder after extracting the update, run

    docker compose up -d --build firewall
    docker compose logs --tail 30 firewall

Wait for "Started Aithon". Open the existing localhost URL and refresh with Ctrl+F5. For a host port mapping of 18080 use http://localhost:18080. The startup script's default 8080 message only applies to the default mapping.

## Register a local agent

1. Sign in as operator and open AI agents. Scroll to Issue a permission passport.
2. Choose a unique name, owner alias, expiry from 1 to 720 hours, maximum uses from 1 to 1000, and a per-order ceiling in whole rupees from 0 to 10000000. Check Allow record exports if needed. The optional recommendation updates the form before submission.
3. Click Register agent. Save the generated ID and password privately. The server stores a bcrypt hash and returns the password once. If lost, revoke this passport and register a new identity.
4. Use the generated curl command in PowerShell. Enter the password only at the prompt. Successful sample API responses consume one use. Blocked, limited, review and operator simulation requests do not. A revoked agent retains its expiry and used count when restored.
5. Refresh AI agents to verify the counters. Decision log records agent activity. Existing browser-only agents stay in the original browser and must be registered separately to receive API credentials.

## What the permissions control

Catalog and comparison are baseline read permissions. Export is optional. Positive caps permit purchase previews, subject to review. A zero cap disables purchase requests. A purchase preview never moves money or grants an approval. The owner is a label assigned by the operator, without identity verification. This local sample uses HTTP Basic on loopback only. Keep it private.

Available sample GET paths are /sample/catalog, /sample/compare, /sample/export and /sample/purchase-preview?amount=500. A 200 response returns sample data, 202 means held for review, 403 means denied, and 429 means limited.

MySQL creates agent_passport automatically and adds a nullable amount field to decision. To verify registration, run the following in the MySQL client.

    SELECT agent_id, name, owner_alias, used, usage_limit, order_cap, revoked, FROM_UNIXTIME(expires_at/1000) AS expiry FROM aithon.agent_passport;

## Testing

tests/passports.py uses Python 3 and OPERATOR_PASSWORD from the environment. It writes fictional test agents and decisions. Use a test instance. TEST_PORT defaults to 8080. The project also includes tests/check.py for the original endpoints.
