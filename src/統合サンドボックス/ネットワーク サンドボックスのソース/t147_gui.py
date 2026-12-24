"""お題 146 をコンソールで：ACM（Route 53 でレコードを作成）・HTTPS リスナー・WAF（Web ACL・IP セット・ログ）"""
from harness import H
import json, re
h = H()
h.tpl("odai147")
h.js("(async function(){ for(let i=0;i<200;i++){ const L=axInstList(App.net); if(L.length>=2&&L.every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()")
h.js("""(window.W={ win:()=>document.getElementById('awsWin'), q:(s)=>W.win().querySelector(s),
  click:(s)=>{ const e=W.q(s); if(!e) throw new Error('no element '+s); e.click(); return true; }, go:(p)=>{ awcOpen(p); return true; },
  set:(k,v)=>{ const e=W.q('[data-f="'+k+'"]:not([data-multi])'); if(!e) throw new Error('no field '+k); if(e.type==='checkbox'){ if(e.checked!==!!v) e.click(); } else { e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } return true; },
  row:(key)=>W.click('tr[data-hr="'+key+'"]'), st:()=>JSON.stringify({msg:App.awsw.msg,err:App.awsw.err,form:App.awsw.form,page:App.awsw.page,sel:App.awsw.sel}), text:()=>W.win().innerText },1)""")
def W(e): return h.pg.evaluate("()=>" + e)
def st(): return json.loads(W("W.st()"))
ids = json.loads(h.js("""(function(){ const lb=axLbBy(App.net,'web-alb'), tg=axTgBy(App.net,'web-tg'); const A=axVpcs(App.net)[0].aws; return JSON.stringify({lb:lb.arn,tg:tg.arn,albsg:axSgBy(A,'alb-sg').gid}); })()"""))

# ACM: request, Route 53 button, issued
W("W.go('acm:certs')"); W("W.click('[data-h=\"create\"]')"); W("W.set('domain','minato-shop.jp')"); W("W.set('sans','www.minato-shop.jp')"); W("W.click('[data-h=\"submit\"]')")
s = st(); cert = s["sel"]; t = W("W.text()")
h.ok(cert and cert.startswith("arn:aws:acm:") and "検証保留中" in t and ".acm-validations.aws." in t, "console: certificate requested, CNAMEs shown", t[-800:])
W("W.click('[data-h=\"act:r53\"]')"); s = st(); t = W("W.text()")
h.ok("2 件" in (s["msg"] or "") and "発行済み" in t, "console: 'Route 53 でレコードを作成' -> issued", json.dumps(s, ensure_ascii=False) + t[-600:])

# alb-sg 443, HTTPS listener with the certificate
W("W.go('vpc:sgs')"); W("W.row('%s')" % ids["albsg"]); W("W.click('[data-h=\"act:rin\"]')"); W("W.set('type','https')"); W("W.set('peer','0.0.0.0/0')"); W("W.click('[data-h=\"submit\"]')")
W("W.go('ec2:lbs')"); W("W.row('%s')" % ids["lb"]); W("W.click('[data-h=\"act:lis\"]')"); W("W.set('proto','HTTPS')"); W("W.set('port','443')"); W("W.set('cert','%s')" % cert); W("W.set('atype','forward')"); W("W.set('tg','%s')" % ids["tg"]); W("W.click('[data-h=\"submit\"]')")
s = st(); t = W("W.text()")
h.ok(s["err"] is None and "HTTPS:443" in t and "ELBSecurityPolicy-TLS13-1-2-2021-06" in t, "console: HTTPS:443 listener with the ACM certificate", json.dumps(s, ensure_ascii=False) + t[-600:])
o = h.run("ATTACKER", ["curl -s https://www.minato-shop.jp/"])
h.ok(re.search(r"i-[0-9a-f]{17} ap-northeast-1[ac]", o), "the site over HTTPS", o)

# WAF: IP set, web ACL with the wizard, IP set rule, logging
W("W.go('wafv2:ipsets')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','blocklist')"); W("W.set('addrs','192.0.2.10/32')"); W("W.click('[data-h=\"submit\"]')"); ips = st()["sel"]
ipsarn = h.js("axWafIpsetBy(App.net,'%s').arn" % ips)
W("W.go('wafv2:acls')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','minato-web-acl')"); W("W.set('lb','%s')" % ids["lb"]); W("W.click('[data-h=\"submit\"]')")
s = st(); acl = s["sel"]; t = W("W.text()")
h.ok(acl and s["err"] is None and "1102 / 1500 WCU" in t, "console: web ACL with three managed groups and a rate limit, associated", json.dumps(s, ensure_ascii=False) + t[-600:])
W("W.click('[data-h=\"act:addip\"]')"); W("W.set('set','%s')" % ipsarn); W("W.set('pri','0')"); W("W.click('[data-h=\"submit\"]')")
s = st(); t = W("W.text()")
h.ok(s["err"] is None and "block-ip" in t and "IP セット blocklist" in t, "console: IP set rule added (UpdateWebACL)", json.dumps(s, ensure_ascii=False) + t[-900:])
h.run("ADMIN", ["aws logs create-log-group --log-group-name aws-waf-logs-minato"])
W("W.click('[data-h=\"act:log\"]')"); W("W.set('g','aws-waf-logs-minato')"); W("W.click('[data-h=\"submit\"]')")
s = st(); t = W("W.text()")
h.ok(s["err"] is None and "log-group:aws-waf-logs-minato" in t, "console: logging to aws-waf-logs-minato", json.dumps(s, ensure_ascii=False) + t[-500:])
CODE = "curl -s -o /dev/null -w '%{http_code}\\n' "
o = h.run("ATTACKER", [CODE + "https://www.minato-shop.jp/", CODE + "'https://www.minato-shop.jp/?id=1%27%20OR%20%271%27%3D%271'"])
h.ok(re.findall(r"^(\d{3})$", o, re.M) == ["200", "403"], "ATTACKER: normal 200, SQLi 403", o)
# edit the IP set in the console -> ATTACKER blocked
W("W.go('wafv2:ipsets')"); W("W.row('%s')" % ips); W("W.click('[data-h=\"act:edit\"]')"); W("W.set('addrs','192.0.2.10/32\\n203.0.113.66/32')"); W("W.click('[data-h=\"submit\"]')")
o = h.run("ATTACKER", [CODE + "https://www.minato-shop.jp/"])
h.ok(re.findall(r"^(\d{3})$", o, re.M) == ["403"], "console: ATTACKER added to the IP set -> 403", o)
W("W.go('wafv2:acls')"); W("W.row('%s')" % acl); t = W("W.text()")
h.ok("203.0.113.66" in t and "block-ip" in t and "BLOCK" in t, "console: sampled requests", t[-900:])
W("W.click('[data-ht=\"rules\"]')"); W("W.click('[data-h=\"do:cnt|sqli\"]')"); t = W("W.text()")
h.ok(re.search(r"sqli\s+マネージドルールグループ AWSManagedRulesSQLiRuleSet\s+カウントで上書き", t), "console: SQLi group to count", t[-900:])
W("W.go('wafv2:mrg')"); t = W("W.text()")
h.ok("AWSManagedRulesCommonRuleSet" in t and "SQLi_QUERYARGUMENTS" in t, "console: AWS managed rules page", t[-400:])
h.done()
