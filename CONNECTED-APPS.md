# Connect a website to Intentra AI

The hosted demo uses fictional websites and simulated keys in this browser. Use the Spring version below for real connections.

## Upgrade on Windows

1. Back up your project and database. Start Docker Desktop and wait for the engine.
2. Extract the update into your existing project folder and merge matching files. Keep your .env and compose.yaml. The update includes the AI agent registration changes.
3. In PowerShell in that folder run `docker compose up -d --build firewall`, then `docker compose ps`. The firewall creates the connected_application table in MySQL on startup.
4. Open your existing local address, such as http://localhost:18080, and press Ctrl+F5. Sign in as operator. Use the port in your Compose settings.

## Connect

1. Choose Developers → Connected Applications → Register application. Enter a name and a hostname you control, such as shop.example.org, without a protocol or path.
2. At your DNS provider create a TXT record at the displayed host with the exact value shown. For shop.example.org under the example.org zone, a provider that adds the zone automatically expects _intentra.shop. Wait for DNS propagation, then verify. Missing records or lookup failures leave the application pending. This is a one-time proof. Revoke the key if you lose control of the domain.
3. Generate a key and save it in your backend secret store immediately. MySQL stores a digest and suffix. Rotating or revoking invalidates the old key immediately. Keep keys out of browser code, logs and source control.
4. Run Test integration with Read catalog, then Export records. The default policy allows catalog and comparison and blocks exports. Change export permission or strictness, save and retest. Test requests use a separate counter and never execute the action.
5. Add a check to your server before each protected operation. Keep your own authentication and authorization. Choose the operation from trusted backend logic. Registration alone cannot intercept requests.

## Example backend check

This Python example runs on the same host as Docker. Set INTENTRA_APP_ID and INTENTRA_KEY privately in your backend environment. Adjust the loopback port to match Compose.

```python
import json, os, urllib.request

def permitted(operation):
    app = os.environ["INTENTRA_APP_ID"]
    body = dict(appId=app, operation=operation, test=False)
    request = urllib.request.Request("http://127.0.0.1:18080/api/v1/check",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json", "X-Intentra-Key": os.environ["INTENTRA_KEY"]})
    try:
        with urllib.request.urlopen(request, timeout=3) as response:
            verdict = json.load(response)
            return (response.status == 200 and isinstance(verdict, dict)
                    and verdict.get("appId") == app and verdict.get("operation") == operation
                    and verdict.get("test") is False and verdict.get("outcome") == "Allowed")
    except (OSError, ValueError):
        return False
```

Supported operations are catalog, compare and export. A successful HTTP response can carry Blocked or Limited. Only proceed if permitted returns True. Keep the service on loopback for development. A remote backend requires a secured HTTPS deployment.

The application limit is 120 minus strictness per fixed minute, across all operations. Redis tracks live and test traffic separately. The policy API evaluates export access and request volume. Agent-specific checks and the ML sample flow are separate. Refresh the dashboard to see current activity. Connected means an authenticated live check arrived within 15 minutes, including a denied decision. It does not measure website uptime.
