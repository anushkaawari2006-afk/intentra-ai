"""Local and Render store. All protected data stays here until Intentra authorizes it."""
import os, json, base64, http.client, uuid
from pathlib import Path
from urllib.parse import urlsplit
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

root = Path(__file__).parent
gateway = urlsplit(os.getenv("GATEWAY","http://127.0.0.1:18080"))
public_host = os.getenv("RENDER_EXTERNAL_HOSTNAME")
if public_host:
    if os.getenv("GATEWAY") != "https://intentra-ai-x3nx.onrender.com":
        raise ValueError("Set GATEWAY to the exact Intentra HTTPS URL without a trailing slash")
    allowed_hosts = {public_host, public_host + ":443"}
    listen = ("0.0.0.0", int(os.environ.get("PORT", "10000")))
    transport = http.client.HTTPSConnection
else:
    if gateway.hostname not in ("firewall","localhost","127.0.0.1") or gateway.scheme!="http":
        raise ValueError("Use the local Intentra gateway")
    allowed_hosts = {"localhost:18181","127.0.0.1:18181"}
    listen = ("0.0.0.0" if gateway.hostname=="firewall" else "127.0.0.1",18181)
    transport = http.client.HTTPConnection
auth = "Basic "+base64.b64encode(("bytecart-atlas:"+os.environ["BYTECART_PAIR"]).encode()).decode()
app,key = os.getenv("INTENTRA_APP_ID"),os.getenv("INTENTRA_KEY")
if bool(app)!=bool(key): raise ValueError("Supply both app credentials or neither")
items=[
 ("Aero 14","Laptops",54990,"14″ OLED • 16 GB • 512 GB","violet"),
 ("Vista 27","Monitors",18490,"27″ QHD • 165 Hz • IPS","aqua"),
 ("Pulse 75","Keyboards",4490,"75% • Tactile • Wireless","violet"),
 ("Nova Pro","Laptops",88990,"16″ IPS • 32 GB • 1 TB","ember"),
 ("Canvas 32","Monitors",32990,"32″ UHD • 144 Hz • HDR","violet"),
 ("Switch 96","Keyboards",5990,"96% • Linear • USB-C","aqua")]
catalog=[dict(id=i,name=n,category=c,price=p,spec=s,color=k) for i,(n,c,p,s,k) in enumerate(items)]
def call(path,headers,data=None):
    conn=transport(gateway.hostname,gateway.port,timeout=90 if public_host else 6)
    try:
        conn.request("POST" if data else "GET",path,json.dumps(data) if data else None,headers)
        r=conn.getresponse()
        if r.status in (401,403) and r.getheader("Content-Type","").split(";")[0]!="application/json":
            return r.status,{}
        body=json.loads(r.read(65536))
        if not isinstance(body,dict): raise ValueError()
        return r.status,body
    finally: conn.close()

def authorize(op,total):
    info={"operation":op,"layer":"Atlas","applicationCheck":False}
    # The app policy can only narrow the agent's rights. Checkout always uses Atlas.
    if app and op!="purchase-preview":
        info["layer"]="Application"
        status,v=call("/api/v1/check",{"X-Intentra-Key":key,"Content-Type":"application/json"},
                      dict(appId=app,operation=op,test=False))
        if status==401:return 401,dict(info,outcome="Credentials rejected")
        if status!=200 or v.get("test") is not False or v.get("appId")!=app or v.get("operation")!=op:
            raise ValueError()
        info["applicationCheck"]=True
        if v.get("outcome")!="Allowed":
            if v.get("outcome") in ("Blocked","Limited"):
                return (403 if v["outcome"]=="Blocked" else 429),dict(info,outcome=v["outcome"])
            raise ValueError()
    path="/sample/"+op+("?amount="+str(total) if total else "")
    status,v=call(path,{"Authorization":auth})
    info.update(layer="Atlas",gatewayStatus=status)
    if status==401:return 401,dict(info,outcome="Credentials rejected")
    receipt=str(uuid.UUID(str(v.get("receipt"))))
    info["receipt"]=receipt
    if status==200 and op!="purchase-preview" and isinstance(v.get({"compare":"comparison"}.get(op,op)),list) and "outcome" not in v:
        return 200,dict(info,outcome="Allowed")
    if (status,v.get("outcome")) in [(403,"Blocked"),(202,"Review"),(429,"Limited")]:
        return status,dict(info,outcome=v["outcome"])
    raise ValueError()

class Shop(BaseHTTPRequestHandler):
    def send(self,status,data,mime="application/json"):
        b=data if isinstance(data,bytes) else json.dumps(data).encode()
        self.send_response(status)
        for k,v in {"Content-Type":mime,"Cache-Control":"no-store","Content-Length":str(len(b)),
                    "X-Content-Type-Options":"nosniff","Content-Security-Policy":"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"}.items():
            self.send_header(k,v)
        self.end_headers()
        self.wfile.write(b)
    def do_GET(self):
        files={"/":("index.html","text/html; charset=utf-8"),"/style.css":("style.css","text/css"),"/app.js":("app.js","text/javascript")}
        if self.path not in files:return self.send(404,{})
        file,mime=files[self.path]
        self.send(200,(root/file).read_bytes(),mime)
    def do_POST(self):
        op=self.path.removeprefix("/api/")
        if self.path!="/api/"+op or op not in ("catalog","compare","export","purchase-preview"):return self.send(404,{})
        if self.headers.get("X-ByteCart")!="store" or self.headers.get_content_type()!="application/json" or self.headers.get("Host") not in allowed_hosts or (public_host and self.headers.get("Origin") != "https://" + public_host):
            return self.send(403,{"outcome":"Invalid origin"})
        try:
            length=int(self.headers.get("Content-Length",0))
            if not 1<=length<=2048: raise ValueError()
            ids=json.loads(self.rfile.read(length))["ids"]
            if not isinstance(ids,list) or len(ids)>50 or any(type(i)!=int or not 0<=i<len(items) for i in ids):raise ValueError()
            if op=="compare" and (len(ids)!=2 or len(set(ids))!=2):raise ValueError()
            if op=="purchase-preview" and not ids:raise ValueError()
            if op in ("catalog","export") and ids:raise ValueError()
        except (ValueError,TypeError,KeyError):
            return self.send(400,{"outcome":"Invalid selection"})
        total=sum(items[i][2] for i in ids) if op=="purchase-preview" else 0
        try: status,response=authorize(op,total)
        except (OSError,ValueError,http.client.HTTPException):
            return self.send(503,dict(operation=op,outcome="Unavailable"))
        if total:response["amount"]=total
        if status==200:
            if op=="catalog":response["products"]=catalog
            if op=="compare":response["comparison"]=[catalog[i] for i in ids]
            if op=="export":response["csv"]="id,customer,total\n1,Example Buyer,54990\n"
        self.send(status,response)
if __name__=="__main__":
    ThreadingHTTPServer(listen,Shop).serve_forever()
