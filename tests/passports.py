"""Local integration tests. Adds fictional agents and receipts to a test database."""
from concurrent.futures import ThreadPoolExecutor
from urllib import request,error
from uuid import uuid4
import json,base64,os

url='http://127.0.0.1:'+os.getenv('TEST_PORT','8080')
operator=('operator',os.environ['OPERATOR_PASSWORD'])
def call(path,status=200,body=None,auth=operator):
    headers={'Authorization':'Basic '+base64.b64encode(':'.join(auth).encode()).decode(),
             'Content-Type':'application/json','X-Aithon':'console'}
    req=request.Request(url+path,headers=headers,data=json.dumps(body).encode() if body else None)
    try:
        res=request.urlopen(req, timeout=15)
    except error.HTTPError as ex:
        res=ex
    assert res.status==status,(path,res.status,status)
    raw=res.read()
    return json.loads(raw) if raw else {}
def test():
    form=dict(name='Lab '+uuid4().hex[:10],owner='Demo owner',hours=1,limit=2,cap=500,allowExport=False)
    call('/api/passports',400,dict(form,hours=0))
    issued=call('/api/passports',200,form)
    a=issued['agent']
    creds=(a['id'],issued['secret'])
    call('/api/passports',409,form)
    call('/api/passports',403,form,creds)
    call('/api/console',403,auth=creds)
    call('/sample/catalog',401,auth=(a['id'],'incorrect'))
    def current():
        state=call('/api/console')
        assert creds[1] not in str(state) and 'credentialHash' not in str(state)
        return next(p for p in state['registry'] if p['id']==a['id'])
    assert current()==a
    assert call('/sample/export',403,auth=creds)['outcome']=='Blocked'
    call('/sample/purchase-preview?amount=501',403,auth=creds)
    call('/sample/purchase-preview?amount=500',202,auth=creds)
    call('/api/console',200,dict(type='run',actor=a['actor'],operation=0,rate=1))
    assert current()['used']==0
    def revoke(flag):
        call('/api/console',200,dict(type='toggle',actor=a['actor'],revoked=flag))
        assert current()['revoked']==flag
    revoke(True)
    call('/sample/catalog',403,auth=creds)
    revoke(False)
    call('/sample/compare',auth=creds)
    def use(_):
        try:
            call('/sample/catalog',auth=creds)
            return 200
        except AssertionError as e:
            assert e.args[0][1]==403
            return 403
    with ThreadPoolExecutor(2) as pool:
        assert sorted(pool.map(use,range(2)))==[200,403]
    assert current()['used']==2
    call('/sample/catalog',403,auth=creds)
    other=call('/api/passports',200,dict(form,name='Export '+uuid4().hex[:10],allowExport=True,cap=0))
    export=(other['agent']['id'],other['secret'])
    assert call('/sample/export',auth=export)['export']
    call('/sample/purchase-preview?amount=1',403,auth=export)
    revoke(True)
    print('PASS registration, operator access, secret isolation, scopes, caps, revoke/restore and concurrent usage')
    return a,creds,export
if __name__=='__main__':
    test()
