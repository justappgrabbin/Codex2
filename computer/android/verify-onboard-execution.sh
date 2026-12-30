#!/usr/bin/env bash
set -euo pipefail
# Disposable GitHub emulator only. Query the same loopback service as the WebView.
adb forward tcp:8765 tcp:8765
trap 'adb forward --remove tcp:8765' EXIT
python - <<'PY'
import json, urllib.request
base = 'http://127.0.0.1:8765'
fixtures = [
    ('onboard-ci.js', 'javascript', 'console.log(6*7)', 'direct-probe-complete'),
    ('onboard-ci.py', 'python', 'print(6 * 7)', 'state-space-runtime-synthesis'),
]
# Exercise the original source-language-independent graph VM as well.
graph = {'schema':'synthia.primitive-program.v1','nodes':[{'id':'a','op':'const','value':6},{'id':'b','op':'const','value':7},{'id':'c','op':'mul','inputs':['a','b']}],'outputs':['c']}
fixtures.append(('onboard-ci.primitive.json','json',json.dumps(graph),'registered-runtime'))
receipts = []
try:
    for name, kind, code, path in fixtures:
        req = urllib.request.Request(base+'/api/execute', data=json.dumps({'name':name,'type':kind,'content':code}).encode(), headers={'Content-Type':'application/json'}, method='POST')
        with urllib.request.urlopen(req, timeout=90) as res:
            receipt = json.load(res)
        receipts.append(receipt)
        assert receipt['ok'], receipt
        if kind == 'json':
            assert receipt['result']['result']['engine'] == 'synthia-primitive-vm', receipt
            assert receipt['result']['result']['returnValue'] == {'c':42}, receipt
            assert receipt['result']['result']['guestEngine'] == 'onboard-quickjs-execution-spine', receipt
        else:
            assert receipt['stdout'] == ['42'], receipt
            assert receipt['result']['result']['engine'] == 'onboard-quickjs-execution-spine', receipt
        assert receipt['primitive']['ok'] and receipt['primitive']['primitiveCount'] > 0, receipt
        assert len(receipt['primitive']['fieldCounts']) == 5, receipt
        assert len(receipt['perspective']['readings']) == 5, receipt
        assert receipt['path'] == path, receipt
        assert len(receipt['stages']) == 11 and all(s['ok'] for s in receipt['stages']), receipt
        assert receipt['address'], receipt
        print(name, 'executed', receipt['path'], receipt['stdout'])
finally:
    with open('/tmp/synthia-execution-check.json','w') as f:
        json.dump(receipts, f, indent=2)
PY

