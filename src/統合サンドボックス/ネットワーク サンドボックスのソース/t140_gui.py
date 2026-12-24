"""お題 139 をコンソールで：ターゲットグループ・ALB・起動テンプレート・Auto Scaling グループ"""
from harness import H
import json, re
h = H()
h.tpl("odai140")
h.js("""(window.W={ win:()=>document.getElementById('awsWin'), q:(s)=>W.win().querySelector(s),
  click:(s)=>{ const e=W.q(s); if(!e) throw new Error('no element '+s); e.click(); return true; }, go:(p)=>{ awcOpen(p); return true; },
  set:(k,v)=>{ const e=W.q('[data-f="'+k+'"]:not([data-multi])'); if(!e) throw new Error('no field '+k); if(e.type==='checkbox'){ if(e.checked!==!!v) e.click(); } else { e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } return true; },
  multi:(k,vals)=>{ W.win().querySelectorAll('[data-f="'+k+'"][data-multi]').forEach(function(e){ const on=vals.indexOf(e.dataset.multi)>=0; if(e.checked!==on) e.click(); }); return true; },
  row:(key)=>W.click('tr[data-hr="'+key+'"]'), st:()=>JSON.stringify({msg:App.awsw.msg,err:App.awsw.err,form:App.awsw.form,page:App.awsw.page,sel:App.awsw.sel}), text:()=>W.win().innerText },1)""")
def W(e): return h.pg.evaluate("()=>" + e)
def st(): return json.loads(W("W.st()"))
ids = json.loads(h.js("""(function(){ const A=axVpcs(App.net)[0].aws; const s=n=>axSubBy(A,n).sid; return JSON.stringify({vpc:A.id,pa:s('public-a'),pc:s('public-c'),ra:s('private-a'),rc:s('private-c'),web:axSgBy(A,'web-sg').gid}); })()"""))
# alb-sg and web-sg rule
W("W.go('vpc:sgs')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','alb-sg')"); W("W.set('desc','alb')"); W("W.click('[data-h=\"submit\"]')"); albsg = st()["sel"]
W("W.click('[data-h=\"act:rin\"]')"); W("W.set('type','http')"); W("W.set('peer','0.0.0.0/0')"); W("W.click('[data-h=\"submit\"]')")
W("W.row('%s')" % ids["web"]); W("W.click('[data-h=\"act:rin\"]')"); W("W.set('type','http')"); W("W.set('peer','%s')" % albsg); W("W.click('[data-h=\"submit\"]')")
h.ok(not st()["err"], "SGs", st())
# target group
W("W.go('ec2:tgs')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','web-tg')"); W("W.set('path','/health')"); W("W.click('[data-h=\"submit\"]')"); tg = st()["sel"]
h.ok(tg and tg.startswith("arn:aws:elasticloadbalancing"), "target group", st())
# ALB with listener
W("W.go('ec2:lbs')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','web-alb')"); W("W.multi('subs',['%s','%s'])" % (ids["pa"], ids["pc"])); W("W.multi('sgs',['%s'])" % albsg); W("W.set('tg','%s')" % tg); W("W.click('[data-h=\"submit\"]')")
s = st(); h.ok(s["msg"] and "elb.amazonaws.com" in s["msg"], "ALB with HTTP:80 -> web-tg", s)
W("W.click('[data-h=\"act:rule\"]')"); W("W.set('cv','/admin/*')"); W("W.set('fbody','forbidden')"); W("W.click('[data-h=\"submit\"]')")
h.ok("ルール" in (st()["msg"] or ""), "rule /admin/* -> 403", st())
# launch template
ud = "#!/bin/bash\\ndnf install -y httpd\\necho \\\"$(hostname -s)\\\" > /var/www/html/index.html\\necho ok > /var/www/html/health\\nsystemctl enable --now httpd\\n"
W("W.go('ec2:lts')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','web-lt')"); W("W.set('key','minato-key')"); W("W.multi('sgs',['%s'])" % ids["web"]); W("W.set('prof','web-role')"); W("W.set('nm','web-asg')"); W("W.set('ud','%s')" % ud); W("W.click('[data-h=\"submit\"]')")
lt = st()["sel"]; h.ok(lt and lt.startswith("lt-"), "launch template", st())
# ASG
W("W.go('ec2:asgs')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','web-asg')"); W("W.set('lt','%s')" % lt); W("W.multi('subs',['%s','%s'])" % (ids["ra"], ids["rc"])); W("W.multi('tgs',['%s'])" % tg); W("W.set('grace','60')"); W("W.click('[data-h=\"submit\"]')")
s = st(); h.ok(s["msg"] and "web-asg" in s["msg"], "ASG", s)
h.js("new Promise(r=>setTimeout(r,1500))")
W("W.go('ec2:tgs')"); W("W.row('%s')" % tg)
t = W("W.text()"); h.ok(t.count("Healthy") >= 2, "console: 2 healthy targets", t[-600:])
dns = h.js("axLbs(App.net)[0].dns")
o = h.run("ADMIN", ["for i in 1 2; do curl -s http://%s/; done" % dns, "curl -s -o /dev/null -w '%%{http_code}\\n' http://%s/admin/" % dns])
h.ok(len(set(re.findall(r"ip-10-139-1[12]-\d+", o))) == 2 and "403" in o, "ALB answers from both instances, /admin/ -> 403", o)
W("W.go('ec2:asgs')"); W("W.row('web-asg')"); W("W.click('[data-ht=\"act\"]')")
h.ok("Launching a new EC2 instance" in W("W.text()"), "activity history", W("W.text()")[-400:])
for p in ["ec2:lbs", "ec2:tgs", "ec2:lts", "ec2:asgs"]:
    W("W.go('%s')" % p); W("(W.win().querySelector('tr[data-hr]')&&W.win().querySelector('tr[data-hr]').click(),1)")
    for tab in W("JSON.stringify([...W.win().querySelectorAll('[data-ht]')].map(e=>e.dataset.ht))").strip("[]").replace('"', '').split(","):
        if tab: W("(W.win().querySelector('[data-ht=\"%s\"]')&&W.win().querySelector('[data-ht=\"%s\"]').click(),1)" % (tab, tab))
h.ok(True, "pages and tabs render")
h.pg.set_viewport_size({"width": 390, "height": 844})
W("W.go('ec2:lbs')"); W("(W.win().querySelector('tr[data-hr]').click(),1)")
h.pg.screenshot(path="/tmp/claude-0/-home-claude/23e84f21-e29d-5722-9137-e34d3d98a138/scratchpad/m_lb.png")
h.done()
