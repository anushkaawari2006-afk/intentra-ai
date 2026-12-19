"""Integration checks. Run against a fresh local lab. Changes policy and adds lab receipts."""
import os, json, base64
from urllib import request, error

base='http://127.0.0.1:8080'
def call(path, status, body=None, operator=True):
    name,secret=('operator',os.environ['OPERATOR_PASSWORD']) if operator else ('atlas',os.environ['AGENT_PASSWORD'])
    headers={'Authorization':'Basic '+base64.b64encode((name+':'+secret).encode()).decode(),
             'Content-Type':'application/json', 'X-Aithon':'console'}
    req=request.Request(base+path,headers=headers,data=json.dumps(body).encode() if body else None)
    try:
        result=request.urlopen(req, timeout=6)
    except error.HTTPError as problem:
        result=problem
    assert result.status==status,(path,status,result.status)
    data=result.read()
    print('PASS',path,status,body or '')
    if status not in (400,403) and path!='/':return json.loads(data)
    return data

def change(**body):
    return call('/api/console',200,body)

call('/api/console',403,operator=False)
call('/api/console',400,{'type':'policy','level':101})
change(type='policy',level=0)
call('/sample/catalog',200,operator=False)
call('/sample/export',403,operator=False)
change(type='toggle',actor=0)
call('/sample/catalog',403,operator=False)
change(type='toggle',actor=0)
change(type='policy',level=50)
for a,o,r,n,expected in [(0,0,8,1,'Allowed'),(0,1,6,0,'Blocked'),(1,0,72,16,'Review'),(3,2,10,2,'Review'),(2,1,167,58,'Limited')]:
    event=change(type='run',actor=a,operation=o,rate=r,repeats=n)['log'][0]
    assert event['outcome']==expected,event
assert len(call('/api/console',200)['log'])>=8
assert b'content="spring"' in call('/',200)
print('All MySQL, Redis, model, role and policy checks passed.')
