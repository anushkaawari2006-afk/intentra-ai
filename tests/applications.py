"""Run against a verified local application with default policy. Uses test traffic only."""
import json, os, uuid, urllib.request, urllib.error
app = os.environ["INTENTRA_APP_ID"]
key = os.environ["INTENTRA_KEY"]
port = int(os.getenv("INTENTRA_PORT", "18080"))
def check(operation, target=app):
    req = urllib.request.Request(f"http://127.0.0.1:{port}/api/v1/check",
        data=json.dumps(dict(appId=target, operation=operation, test=True)).encode(),
        headers={"Content-Type": "application/json", "X-Intentra-Key": key})
    with urllib.request.urlopen(req, timeout=5) as response:
        data = json.load(response)
        assert data["appId"] == target and data["test"] is True and data["operation"] == operation
        return data["outcome"]

assert check("catalog") == "Allowed"
assert check("compare") == "Allowed"
assert check("export") == "Blocked"
try:
    check("catalog", str(uuid.uuid4()))
except urllib.error.HTTPError as error:
    assert error.code == 401
else:
    raise AssertionError("Unexpected cross-application access")
print("PASS default application policy and key isolation")
