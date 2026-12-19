"""Tests against running ByteCart and Intentra with the default Atlas policy."""
import urllib.request,urllib.error,json
def test(op,ids,expected):
    req=urllib.request.Request("http://127.0.0.1:18181/api/"+op,json.dumps({"ids":ids}).encode(),{"Content-Type":"application/json","X-ByteCart":"store"})
    try: res=urllib.request.urlopen(req,timeout=16)
    except urllib.error.HTTPError as error:res=error
    data=json.load(res)
    print(op,res.status,data.get("outcome"),data.get("receipt"),flush=True)
    assert res.status==expected
    if expected!=200:assert not ({"csv","products","comparison"} & set(data))
    if expected==200:assert data.get("receipt") and data["outcome"]=="Allowed"
    return data
if __name__=="__main__":
    assert len(test("catalog",[],200)["products"])==6
    assert len(test("compare",[0,3],200)["comparison"])==2
    assert test("export",[],403)["outcome"]=="Blocked"
    assert test("purchase-preview",[0],403)["amount"]==54990
    test("compare",[0,0],400)
    test("purchase-preview",[-1],400)
