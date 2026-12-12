"""AWS management console (GUI) smoke test: VPC wizard, IAM role, key pair, launch, EIC connect, IAM user sign-in, CloudTrail."""
from harness import H
import json
h = H()
h.tpl("blank")
h.js("""(window.W={
  win:()=>document.getElementById('awsWin'),
  q:(s)=>W.win().querySelector(s),
  click:(s)=>{ const e=W.q(s); if(!e) throw new Error('no element '+s); e.click(); return true; },
  go:(p)=>{ awcOpen(p); return true; },
  set:(k,v)=>{ const e=W.q('[data-f="'+k+'"]:not([data-multi])'); if(!e) throw new Error('no field '+k); if(e.type==='checkbox'){ if(e.checked!==!!v) e.click(); } else { e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } return true; },
  multi:(k,vals)=>{ W.win().querySelectorAll('[data-f="'+k+'"][data-multi]').forEach(function(e){ const on=vals.indexOf(e.dataset.multi)>=0; if(e.checked!==on) e.click(); }); return true; },
  row:(key)=>W.click('tr[data-hr="'+key+'"]'),
  st:()=>JSON.stringify({msg:App.awsw.msg,err:App.awsw.err,form:App.awsw.form,page:App.awsw.page,sel:App.awsw.sel}),
  text:()=>W.win().innerText,
  run:async function(id,cmds){ const s=App.S[id]; const st=s.buf.length; for(const c of cmds){ s.submit(c); for(let g=0;g<4000&&(s.busy||(s.remote&&s.remote.busy));g++) await new Promise(r=>setTimeout(r,5)); } return s.buf.slice(st).join('\\n'); }
},1)""")
def W(expr):
    return h.pg.evaluate("()=>" + expr)
def st():
    return json.loads(W("W.st()"))

# palette tile opens the console
W("(document.querySelector('.tile[data-type=\"awsconsole\"]').click(),1)")
h.ok(W("!W.win().hidden"), "palette tile opens the console")
W("W.go('vpc:vpcs')")
W("W.click('[data-h=\"create\"]')")
W("W.set('name','minato')"); W("W.set('cidr','10.140.0.0/16')"); W("W.set('nat','1az')")
W("W.click('[data-h=\"submit\"]')")
s = st(); h.ok(s["msg"] and "を作成しました" in s["msg"] and not s["err"], "VPC wizard (VPC など)", s)
r = json.loads(h.js("""(function(){ const N=App.net, v=axVpcs(N)[0], A=v.aws; return JSON.stringify({subs:A.subnets.map(s=>s.name+' '+s.cidr+' '+(s.rt||'main')), rts:A.rts.map(r=>(r.name||'main')+':'+r.routes.map(x=>x.dst+'>'+x.tgt).join(',')), igw:!!N.peerDev(v.id,'igw'), inet:!!axInet(N), igwInet:axGws(N,'igw').map(g=>!!N.linkAt(g.id,'internet')), nat:axGws(N,'nat').length, vpce:(A.vpce||[]).length, dns:A.dns}); })()"""))
print(r)
h.ok(len(r["subs"]) == 4 and r["igw"] and r["inet"] and all(r["igwInet"]) and r["nat"] == 1 and r["vpce"] == 1, "wizard resources", r)
h.ok(any("10.140.128.0/20" in x for x in r["subs"]) and any(":0.0.0.0/0>igw" in x for x in r["rts"]) and sum(1 for x in r["rts"] if "0.0.0.0/0>nat-" in x) == 2, "subnet CIDRs and routes", r)

# key pair (no download target on a blank canvas) and an EC2 role
W("W.go('ec2:keys')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','minato-key')"); W("W.click('[data-h=\"submit\"]')")
h.ok("minato-key" in (st()["msg"] or ""), "key pair created", st())
W("W.go('iam:roles')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','web-role')")
W("W.multi('pols',['arn:aws:iam::aws:policy/AmazonS3ReadOnlyAccess','arn:aws:iam::aws:policy/AmazonEC2ReadOnlyAccess'])")
W("W.click('[data-h=\"submit\"]')")
h.ok(h.js("JSON.stringify(awx(App.net).iam.profiles['web-role'].roles)") == '["web-role"]', "EC2 role + instance profile", st())

# launch the bastion into public subnet 1 with a new SG (SSH from anywhere)
pub1 = h.js("axVpcs(App.net)[0].aws.subnets[0].sid")
priv1 = h.js("axVpcs(App.net)[0].aws.subnets[2].sid")
W("W.go('ec2:instances')"); W("W.click('[data-h=\"create\"]')")
W("W.set('name','bastion')"); W("W.set('subnet','%s')" % pub1)
h.ok(W("W.q('[data-f=\"pub\"]').value") == "disable", "wizard subnet: auto-assign public IP defaults to disable (like AWS)"); W("W.set('pub','enable')")
W("W.click('[data-h=\"submit\"]')")
s = st(); h.ok(s["msg"] and "起動しました" in s["msg"], "bastion launched", s)
# web SG and web1 in the private subnet with the role
W("W.go('vpc:sgs')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','web-sg')"); W("W.set('desc','web')"); W("W.click('[data-h=\"submit\"]')")
wsg = st()["sel"]
W("W.click('[data-h=\"act:rin\"]')"); W("W.set('type','http')"); W("W.set('peer','10.140.0.0/16')"); W("W.click('[data-h=\"submit\"]')")
bsg = h.js("axVpcs(App.net)[0].aws.sgs.filter(g=>/^launch-wizard/.test(g.name))[0].gid")
W("W.click('[data-h=\"act:rin\"]')"); W("W.set('type','ssh')"); W("W.set('peer','%s')" % bsg); W("W.click('[data-h=\"submit\"]')")
h.ok(h.js("JSON.stringify(axFind(App.net,'%s').o.rules)" % wsg).count("tcp") == 2, "web-sg rules via the console", h.js("JSON.stringify(axFind(App.net,'%s').o.rules)" % wsg))
W("W.go('ec2:instances')"); W("W.click('[data-h=\"create\"]')")
W("W.set('name','web1')"); W("W.set('subnet','%s')" % priv1); W("W.set('sgMode','existing')"); W("W.multi('sgs',['%s'])" % wsg); W("W.set('prof','web-role')")
W("W.set('ud','#!/bin/bash\\ndnf install -y httpd\\nsystemctl enable --now httpd\\necho web1 > /var/www/html/index.html\\n')")
W("W.click('[data-h=\"submit\"]')")
s = st(); h.ok(s["msg"] and "起動しました" in s["msg"], "web1 launched", s)
inst = json.loads(h.js("JSON.stringify(axInstList(App.net).map(d=>({n:d.ec2.tags.Name,id:d.ec2.id,dev:d.id,pub:axInstNet(App.net,d).pub,ip:axInstNet(App.net,d).ip,prof:d.ec2.profile})))"))
print(inst)
B = [x for x in inst if x["n"] == "bastion"][0]; Wb = [x for x in inst if x["n"] == "web1"][0]
h.ok(B["pub"] and not Wb["pub"] and Wb["prof"] == "web-role", "addresses and profile", inst)

# double-click (openConsole) on an EC2 instance -> the connect panel, not a root shell
h.js("openConsole('%s'),1" % B["dev"])
s = st(); h.ok(s["page"] == "ec2:instances" and s["sel"] == B["id"] and not h.js("!!App.S['%s']" % B["dev"]), "openConsole on EC2 shows the connect panel", s)
h.ok("EC2 Instance Connect" in W("W.text()"), "connect panel shown")
W("W.click('[data-h=\"do:eic\"]')")
s = st(); h.ok(not s["err"] and W("W.win().hidden"), "EIC connect succeeds", s)
o = h.pg.evaluate("([id])=>W.run(id,['whoami','pwd','sudo whoami','curl -s http://%s/'])" % Wb["ip"], [B["dev"]])
print(o)
h.ok("ec2-user" in o and "/home/ec2-user" in o and "\nroot" in o, "EIC shell is ec2-user with sudo", o)
h.ok("web1" in o, "bastion -> web1 HTTP (user data ran, SG allows the VPC)", o)
o = h.pg.evaluate("([id])=>W.run(id,['exit'])", [B["dev"]])
h.ok("closed" in o, "exit closes the EIC session", o)
# SG without the EIC range -> connect fails with a hint
h.js("""(function(){ const N=App.net, A=axVpcs(N)[0].aws, g=A.sgs.filter(x=>/^launch-wizard/.test(x.name))[0]; AXOP.sgAuth(N,g.gid,'in',[{proto:'tcp',port:'22',peer:'0.0.0.0/0'}],true); AXOP.sgAuth(N,g.gid,'in',[{proto:'tcp',port:'22',peer:'203.0.113.0/24'}]); return 1; })()""")
h.js("openConsole('%s'),1" % B["dev"])
W("W.click('[data-h=\"do:eic\"]')")
s = st(); h.ok(s["err"] and "3.112.23.0/29" in s["err"], "EIC blocked by the SG names the range", s)
# private instance: EIC has no public IP
W("W.row('%s')" % Wb["id"]); W("W.click('[data-h=\"act:conn\"]')"); W("W.click('[data-h=\"do:eic\"]')")
s = st(); h.ok(s["err"] and "パブリック IPv4" in s["err"], "EIC to a private instance fails", s)

# IAM user with read-only EC2, console sign-in, denied write
W("W.go('iam:users')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','tanaka')"); W("W.set('con',true)"); W("W.set('pw','Passw0rd!')")
W("W.multi('pols',['arn:aws:iam::aws:policy/AmazonEC2ReadOnlyAccess'])"); W("W.click('[data-h=\"submit\"]')")
h.ok("tanaka" in (st()["msg"] or ""), "user created", st())
W("W.go('account')"); W("W.set('signin','tanaka')"); W("W.set('signpw','Passw0rd!')"); W("W.click('[data-h=\"signin\"]')")
h.ok("tanaka でサインイン" in (st()["msg"] or ""), "sign in as tanaka", st())
W("W.go('vpc:vpcs')"); h.ok("API エラー" not in W("W.text()"), "tanaka can list VPCs")
W("W.click('[data-h=\"create\"]')"); W("W.set('mode','vpc')"); W("W.set('cidr','10.99.0.0/16')"); W("W.click('[data-h=\"submit\"]')")
s = st(); h.ok(s["err"] and "ec2:CreateVpc" in s["err"] and s["form"] == "create", "CreateVpc denied for tanaka", s)
W("W.go('cloudtrail:events')"); h.ok("cloudtrail:LookupEvents" in W("W.text()"), "event history denied for tanaka")
W("W.go('account')"); W("W.set('signin','')"); W("W.click('[data-h=\"signin\"]')")
W("W.go('cloudtrail:events')"); W("W.set('ro','err')")
t = W("W.text()"); h.ok("CreateVpc" in t and "tanaka" in t, "CloudTrail shows the denied CreateVpc", t[:600])

# stop / start the bastion: public IP changes
W("W.go('ec2:instances')"); W("W.row('%s')" % B["id"]); W("W.click('[data-h=\"act:stop\"]')")
p1 = h.js("axInstNet(App.net,axInst(App.net,'%s')).pub||''" % B["id"])
W("W.click('[data-h=\"act:start\"]')")
p2 = h.js("axInstNet(App.net,axInst(App.net,'%s')).pub||''" % B["id"])
h.ok(p1 == "" and p2 and p2 != B["pub"], "stop drops the public IP, start gets a new one", [p1, p2, B["pub"]])
# terminate web1
W("W.row('%s')" % Wb["id"]); W("W.click('[data-h=\"act:term\"]')"); W("W.click('[data-h=\"submit\"]')")
h.ok(h.js("!axInst(App.net,'%s')" % Wb["id"]) and "終了済み" in W("W.text()"), "terminate", st())
# render every page once (no exceptions)
for p in ["vpc:vpcs", "vpc:subnets", "vpc:rtbs", "vpc:igws", "vpc:eips", "vpc:endpoints", "vpc:nats", "vpc:nacls", "vpc:sgs", "ec2:instances", "ec2:amis", "ec2:volumes", "ec2:keys", "ec2:enis", "iam:users", "iam:groups", "iam:roles", "iam:policies", "cloudtrail:events", "home"]:
    W("W.go('%s')" % p)
    rows = W("W.win().querySelectorAll('tr[data-hr]').length")
    if rows:
        W("W.win().querySelector('tr[data-hr]').click()")
h.ok(True, "all pages render")
h.pg.screenshot(path="/tmp/claude-0/-home-claude/23e84f21-e29d-5722-9137-e34d3d98a138/scratchpad/awc.png")
h.done()
