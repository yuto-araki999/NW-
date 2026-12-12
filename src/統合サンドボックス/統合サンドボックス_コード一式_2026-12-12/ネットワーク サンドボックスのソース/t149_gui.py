"""お題 149 をコンソールで：スタックの作成（ADMIN のテンプレート）・イベント・出力・変更セット・ドリフト・削除"""
from harness import H
import json, re, time
h = H()
h.tpl("odai149")
h.js("""(window.W={ win:()=>document.getElementById('awsWin'), q:(s)=>W.win().querySelector(s),
  click:(s)=>{ const e=W.q(s); if(!e) throw new Error('no element '+s); e.click(); return true; }, go:(p)=>{ awcOpen(p); return true; },
  set:(k,v)=>{ const e=W.q('[data-f="'+k+'"]:not([data-multi])'); if(!e) throw new Error('no field '+k); if(e.type==='checkbox'){ if(e.checked!==!!v) e.click(); } else { e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } return true; },
  row:(key)=>W.click('tr[data-hr="'+key+'"]'), st:()=>JSON.stringify({msg:App.awsw.msg,err:App.awsw.err,form:App.awsw.form,page:App.awsw.page,sel:App.awsw.sel}), text:()=>W.win().innerText },1)""")
def W(e): return h.pg.evaluate("()=>" + e)
def st(): return json.loads(W("W.st()"))
W("W.go('cloudformation:stacks')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','minato-network')"); W("W.set('file','/root/cfn/network.yaml')"); W("W.click('[data-h=\"submit\"]')")
s = st(); net = s["sel"]; t = W("W.text()")
h.ok(net and "minato-network" in net and s["err"] is None and "CREATE_IN_PROGRESS" in t, "console: create stack from ADMIN's network.yaml, events in progress", json.dumps(s, ensure_ascii=False) + t[-600:])
time.sleep(7); W("W.click('[data-h=\"refresh\"]')"); W("W.click('[data-ht=\"out\"]')"); t = W("W.text()")
h.ok("minato-network-VpcId" in t and "CREATE_COMPLETE" in t, "console: outputs with exports", t[-700:])
W("W.click('[data-h=\"create\"]')"); W("W.set('name','minato-app')"); W("W.set('file','/root/cfn/app.yaml')"); W("W.set('params','InstanceType=t3.micro')"); W("W.click('[data-h=\"submit\"]')")
s = st(); h.ok(s["err"] and "InsufficientCapabilities" in s["err"], "console: IAM resources need the acknowledgement", json.dumps(s, ensure_ascii=False))
W("W.set('cap',true)"); W("W.click('[data-h=\"submit\"]')"); s = st(); app = s["sel"]
h.ok(app and "minato-app" in app and s["err"] is None, "console: app stack started", json.dumps(s, ensure_ascii=False))
time.sleep(7); W("W.click('[data-h=\"refresh\"]')"); W("W.click('[data-ht=\"res\"]')"); t = W("W.text()")
h.ok("AWS::EC2::Instance" in t and "AWS::IAM::Role" in t and "CREATE_COMPLETE" in t, "console: resources", t[-800:])
W("W.click('[data-h=\"act:cs\"]')"); W("W.set('params','InstanceType=t3.small')"); W("W.set('cap',true)"); W("W.click('[data-h=\"submit\"]')"); t = W("W.text()")
h.ok("Modify Web（置き換え False）" in t, "console: change set shows Web modified without replacement", t[-800:])
cs = h.js("Object.keys(axCfnBy(App.net,'minato-app').changesets)[0]")
W("W.click('[data-h=\"do:exec|%s\"]')" % cs); time.sleep(5); W("W.click('[data-h=\"refresh\"]')"); t = W("W.text()")
h.ok("UPDATE_COMPLETE" in t, "console: change set executed", t[-600:])
sg = h.js("axCfnBy(App.net,'minato-app').res.WebSg.phys")
h.run("ADMIN", ["aws ec2 authorize-security-group-ingress --group-id %s --protocol tcp --port 8080 --cidr 0.0.0.0/0 --output text" % sg])
W("W.click('[data-h=\"act:drift\"]')"); t = W("W.text()")
h.ok("DRIFTED" in t and "MODIFIED" in t and "/SecurityGroupIngress/" in t, "console: drift detection finds the manual rule", t[-700:])
W("W.click('[data-h=\"act:del\"]')"); time.sleep(6); W("W.go('cloudformation:stacks')"); t = W("W.text()")
h.ok("minato-app" not in t.split("説明")[-1] or "DELETE_IN_PROGRESS" in t, "console: app stack deleted", t[-500:])
W("W.go('cloudformation:exports')"); t = W("W.text()")
h.ok("minato-network-PublicSubnets" in t, "console: exports page", t[-400:])
h.done()
