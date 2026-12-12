"""お題 148 をコンソールで：EFS（作成・マウントターゲット・ポリシー・アクセスポイント）と AWS Backup（プラン・割り当て・オンデマンド・復元）"""
from harness import H
import json, re, time
h = H()
h.tpl("odai148")
h.js("(async function(){ for(let i=0;i<200;i++){ const L=axInstList(App.net); if(L.length>=3&&L.every(d=>!d.ec2.ud||d.ec2.udDone)) return 1; await new Promise(r=>setTimeout(r,250)); } return 0; })()")
h.js("""(window.W={ win:()=>document.getElementById('awsWin'), q:(s)=>W.win().querySelector(s),
  click:(s)=>{ const e=W.q(s); if(!e) throw new Error('no element '+s); e.click(); return true; }, go:(p)=>{ awcOpen(p); return true; },
  set:(k,v)=>{ const e=W.q('[data-f="'+k+'"]:not([data-multi])'); if(!e) throw new Error('no field '+k); if(e.type==='checkbox'){ if(e.checked!==!!v) e.click(); } else { e.value=v; e.dispatchEvent(new Event('input',{bubbles:true})); e.dispatchEvent(new Event('change',{bubbles:true})); } return true; },
  multi:(k,vals)=>{ W.win().querySelectorAll('[data-f="'+k+'"][data-multi]').forEach(function(e){ const on=vals.indexOf(e.dataset.multi)>=0; if(e.checked!==on) e.click(); }); return true; },
  row:(key)=>W.click('tr[data-hr="'+key+'"]'), st:()=>JSON.stringify({msg:App.awsw.msg,err:App.awsw.err,form:App.awsw.form,page:App.awsw.page,sel:App.awsw.sel}), text:()=>W.win().innerText },1)""")
def W(e): return h.pg.evaluate("()=>" + e)
def st(): return json.loads(W("W.st()"))
ids = json.loads(h.js("""(function(){ const A=axVpcs(App.net)[0].aws; const s=n=>axSubBy(A,n).sid; return JSON.stringify({vpc:A.id,ra:s('private-a'),rc:s('private-c'),web:axSgBy(A,'web-sg').gid,w1:axInst(App.net,'web1').ec2.id}); })()"""))
# efs-sg in the VPC console
W("W.go('vpc:sgs')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','efs-sg')"); W("W.set('desc','efs')"); W("W.click('[data-h=\"submit\"]')"); esg = st()["sel"]
W("W.click('[data-h=\"act:rin\"]')"); W("W.set('type','nfs')"); W("W.set('peer','%s')" % ids["web"]); W("W.click('[data-h=\"submit\"]')")
# EFS
W("W.go('efs:fss')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','minato-efs')"); W("W.multi('subs',['%s','%s'])" % (ids["ra"], ids["rc"])); W("W.multi('sgs',['%s'])" % esg); W("W.set('tag','backup=daily')"); W("W.click('[data-h=\"submit\"]')")
s = st(); fs = s["sel"]; t = W("W.text()")
h.ok(fs and fs.startswith("fs-0") and s["err"] is None and "minato-efs" in t, "console: file system with two mount targets", json.dumps(s, ensure_ascii=False) + t[-500:])
W("W.click('[data-ht=\"net\"]')"); t = W("W.text()")
h.ok("ap-northeast-1a" in t and "ap-northeast-1c" in t and "efs-sg" in t, "console: network tab", t[-700:])
W("W.click('[data-h=\"act:pol\"]')"); W("W.set('tls',true)"); W("W.click('[data-h=\"submit\"]')"); W("W.click('[data-ht=\"pol\"]')"); t = W("W.text()")
h.ok("aws:SecureTransport" in t and "AccessedViaMountTarget" in t, "console: policy that enforces TLS", t[-800:])
W("W.go('efs:aps')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','app-ap')"); W("W.click('[data-h=\"submit\"]')"); ap = st()["sel"]
h.ok(ap and ap.startswith("fsap-0"), "console: access point", json.dumps(st(), ensure_ascii=False))
o = h.run("web1", ["dnf install -y amazon-efs-utils >/dev/null", "mkdir -p /mnt/efs /mnt/app /mnt/plain", "mount -t efs -o tls %s:/ /mnt/efs; echo rc=$?" % fs, "mount -t nfs4 %s.efs.ap-northeast-1.amazonaws.com:/ /mnt/plain; echo rc=$?" % fs,
 "mount -t efs -o tls,accesspoint=%s %s:/ /mnt/app; echo rc=$?" % (ap, fs), "echo hello > /mnt/efs/hello.txt", "touch /mnt/app/a; ls -l /mnt/efs /mnt/app"])
h.ok(re.findall(r"^rc=\d+", o, re.M) == ["rc=0", "rc=32", "rc=0"] and "access denied" in o and re.search(r"ec2-user\s+ec2-user\s+0 .* a$", o, re.M), "TLS mount ok, plain NFS refused, access point writes as 1000", o)
# AWS Backup: plan, assignment by tag (default role), on-demand backup, restore of one file
W("W.go('backup:vaults')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','minato-vault')"); W("W.click('[data-h=\"submit\"]')")
W("W.go('backup:plans')"); W("W.click('[data-h=\"create\"]')"); W("W.set('name','minato-daily')"); W("W.set('vault','minato-vault')"); W("W.click('[data-h=\"submit\"]')"); plan = st()["sel"]
W("W.click('[data-h=\"act:sel\"]')"); W("W.click('[data-h=\"submit\"]')"); s = st(); t = W("W.text()")
h.ok(plan and s["err"] is None and "EFS:minato-efs" in t and "cron(0 17 * * ? *)" in t, "console: plan (02:00 JST) and tag assignment (finds minato-efs)", json.dumps(s, ensure_ascii=False) + t[-800:])
role = h.js("(awx(App.net).iam.roles.AWSBackupDefaultServiceRole||{}).arn||''")
h.ok(role.endswith(":role/service-role/AWSBackupDefaultServiceRole"), "console: default backup role created", role)
W("W.go('backup:jobs')"); W("W.click('[data-h=\"act:od\"]')"); W("W.set('res','arn:aws:elasticfilesystem:ap-northeast-1:123456789012:file-system/%s')" % fs); W("W.set('vault','minato-vault')"); W("W.click('[data-h=\"submit\"]')")
h.ok(st()["err"] is None, "console: on-demand backup", json.dumps(st(), ensure_ascii=False))
time.sleep(5)
h.run("web1", ["rm -f /mnt/efs/hello.txt"])
rp = h.js("axBkRps(App.net,'minato-vault')[0].arn")
W("W.go('backup:vaults')"); W("W.row('minato-vault')"); W("W.click('[data-h=\"do:rst|%s\"]')" % rp); W("W.set('items','/hello.txt')"); W("W.click('[data-h=\"submit\"]')")
h.ok(st()["err"] is None, "console: restore /hello.txt", json.dumps(st(), ensure_ascii=False))
o = h.run("web1", ["ls /mnt/efs", "cat /mnt/efs/aws-backup-restore_*/hello.txt"])
h.ok("aws-backup-restore_" in o and re.search(r"^hello$", o, re.M), "the file is back under aws-backup-restore_*", o)
W("W.go('backup:rjobs')"); time.sleep(5); W("W.click('[data-h=\"refresh\"]')"); t = W("W.text()")
h.ok("完了" in t and "EFS" in t, "console: restore job completed", t[-500:])
W("W.go('backup:res')"); t = W("W.text()")
h.ok("minato-efs" in t, "console: protected resources", t[-300:])
h.done()
