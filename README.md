# Intentra AI

A local defensive lab with a 3D React console, Java 21 / Spring Boot API, MySQL 8.4, Redis and a FastAPI Isolation Forest model. All test resources are fictional. The downloadable project contains the source and compiled web assets.

## Windows quick start

1. Install Docker Desktop with Compose and start Docker Desktop.
2. Extract the ZIP, open the folder containing compose.yaml in PowerShell and run `./start.ps1`. This creates a local .env with four random secrets on first use, then starts the services.
3. Open http://localhost:8080/ after startup. When prompted, enter **operator** and copy the value of OPERATOR_PASSWORD from .env. Use a private browser window to end the Basic authentication session easily.
4. Open Scenario lab. Choose Authorized assistant, then Evaluate request. Try Permission violation to see why Atlas cannot export. Revoke Atlas in AI agents, lower strictness to 0%, save it and repeat the first scenario. It stays blocked. Restore access and return the policy to 50% when finished.
5. Stop the app with `docker compose down`. MySQL history stays in the named Docker volume. Keep .env private and preserve it for the next launch.

Alternatively create a plain text .env file next to compose.yaml with MYSQL_ROOT_PASSWORD, MYSQL_PASSWORD, OPERATOR_PASSWORD and AGENT_PASSWORD on separate NAME=value lines. Set four distinct random secrets of at least 12 characters. Then run `docker compose up --build -d`. The first build downloads dependencies. If port 3306 is already occupied, remove the mysql service's host port mapping or change its left side to 3307. The app connects internally to mysql:3306.

## What runs where

The hosted public demo has synthetic history, local rules, interactive receipts, a strictness preview and per-browser revocation. The scenario lab never performs an external transaction. The downloadable Spring application starts with an empty MySQL database. Its decision log refreshes every eight seconds and contains up to 4,000 latest receipts. Live and simulated receipts are labeled by source. The visual preview includes a WebGL shield and a reduced-motion option via system settings.

The local operator can simulate built-in and registered identities. Atlas and registered agents use their own credentials for the example resources. In a terminal, run the following commands separately and enter AGENT_PASSWORD when prompted.

```bash
curl -u atlas http://localhost:8080/sample/catalog
curl -u atlas http://localhost:8080/sample/export
```

The catalog returns sample content only on Allow. An export is outside this identity's scope and returns 403. Rate limits return 429. Review returns 202 with a receipt and withholds content. A Redis outage returns 503 for the sample endpoint. The operator may inspect requests at /api/console. POST /api/console requires operator credentials, Content-Type application/json and X-Aithon console. Request types include run, toggle and policy. See tests/check.py for examples.

## Design and limitations

Spring checks identity and scope before anomaly analysis. Redis counts sample API calls in fixed minute windows. The demo treats later calls in the same window as repeats. A FastAPI model flags unusual rate and repetition pairs against a reproducible synthetic reference distribution. The decision combines that flag with a rule score. A model outage routes eligible requests to Review. The displayed risk is a heuristic score. There is no validated accuracy figure, learned intent classifier, production owner approval service or production reverse proxy. The policy preview compares stored scores to the proposed review threshold and does not modify records.

This is a single-operator prototype with HTTP Basic for loopback use. Do not expose it directly to the public internet. Production integration requires protected transport, accountable identities and delegated credentials, durable migrations, reviewed retention settings and external data validation. No external website is automatically protected.

## Development and checks

Use Node 22+ for `npm ci` and `npm run build`. The included dist files let Docker build without Node. For a native test use Java 21 with Maven 3.9, a MySQL database named aithon and Redis. Set MYSQL_USER, MYSQL_PASSWORD, OPERATOR_PASSWORD and AGENT_PASSWORD in the environment. Optionally set MYSQL_URL, REDIS_HOST and MODEL_URL. Install model/requirements.txt and run `python -m uvicorn model.main:app --host 127.0.0.1 --port 8000`. Run `mvn -B package` and `java -jar target/intentra-ai-1.0.jar`. In another terminal with the same secrets run `python tests/check.py` against a fresh test instance. This modifies demo policy and writes decisions.

Verified in development with native MySQL 8.4.13, Redis 7.2.7, Java 21 and FastAPI. The build and all 16 HTTP assertions passed, including unauthorized console access, invalid policy, revocation, all five scenario outcomes, receipt history and the Spring console entry. The React DOM test passed in fallback rendering mode. Docker Compose, Windows PowerShell launch, Redis 8 image and hardware WebGL rendering were not independently verified.

References: [MySQL](https://dev.mysql.com/doc/refman/8.4/en/), [Spring Security](https://docs.spring.io/spring-security/reference/), [Redis](https://redis.io/docs/latest/), [Isolation Forest](https://scikit-learn.org/stable/modules/generated/sklearn.ensemble.IsolationForest.html), [Three.js](https://threejs.org/docs/).

## Public demo walkthrough

Use AI agents to register a fictional alias. Try an order below its per-order limit and choose Approve or Reject. The simulated response is tied to that receipt, amount and five-minute window. It never executes a transaction. Investigation groups new scenarios by agent and application with a 30-minute idle timeout. Historical events and local server decisions use hourly identity buckets. Browser storage keeps up to 4,000 events and 200 change records on this device. Clear site data to reset. Only use fictional inputs.

Policies supports per-application strictness. Automatic mode and emergency pause apply globally in the browser. Browser-issued passports, application aliases, simulated approvals, manual false-positive tags and change history exist in the browser sandbox only. They cannot grant access to the Spring API. Intent and confidence are descriptive rules. No biometric data is required.

To reproduce the evaluation fixture install model/requirements.txt, run python model/evaluate.py and npm run build. The forest and logistic classifier use an independent synthetic test split. Batch timing varies by hardware. Manual review tags do not automatically train models. For the full sandbox on localhost run python -m http.server 8081 --bind 127.0.0.1 --directory dist and open http://localhost:8081.

## Intent lab

Open Explore intent drift on the overview and choose Play full task. The fixed research task has three permitted actions, a cart confirmation and a blocked purchase. The alignment values are illustrative rules. Digital twin computes an independent projected balance and clears simulated consent after amount changes. Privacy budget uses example points and one-time approvals, with no personal data. The network illustrates delegated sharing and averages three heuristic risk values. Minimum access can adjust export and payment settings in the passport form. Verify the form before activation. The intent lab runs in session storage separately from Spring enforcement. Reset session clears its scenario history.

See AGENTS-SETUP.md for MySQL agent registration, sample API access and upgrade instructions.

## Connected Applications

See [CONNECTED-APPS.md](CONNECTED-APPS.md) for the local MySQL registry, DNS verification, key management and policy API. The public browser demo simulates these features. Open Documentation for downloads and Docker setup.
