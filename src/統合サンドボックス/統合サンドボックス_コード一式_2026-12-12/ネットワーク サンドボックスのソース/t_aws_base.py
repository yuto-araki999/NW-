from harness import H
h=H()
h.tpl("blank")
r=h.js("""(function(){ const N=App.net, B=new Builder(N);
  B.inet("inet","INTERNET",600,40);
  const v=AXOP.createVpc(N,{cidr:"10.139.0.0/16",name:"minato-vpc",x:600,y:330});
  const A=v.A, vid=A.id;
  const pa=AXOP.createSubnet(N,{vpc:vid,cidr:"10.139.1.0/24",az:0,name:"public-a"}).subnet;
  const pc=AXOP.createSubnet(N,{vpc:vid,cidr:"10.139.2.0/24",az:1,name:"public-c"}).subnet;
  const ra=AXOP.createSubnet(N,{vpc:vid,cidr:"10.139.11.0/24",az:0,name:"private-a"}).subnet;
  const g=AXOP.createIgw(N,{name:"minato-igw"}).igw; const at=AXOP.attachIgw(N,g.aws.id,vid);
  const prt=AXOP.createRt(N,{vpc:vid,name:"public-rt"}).rt; AXOP.createRoute(N,prt.rid,"0.0.0.0/0",g.aws.id); AXOP.assocRt(N,prt.rid,pa.sid); AXOP.assocRt(N,prt.rid,pc.sid);
  AXOP.subnetAttr(N,pa.sid,{mapPub:true});
  const e=AXOP.allocEip(N,{name:"nat-eip"}).eip; const nat=AXOP.createNat(N,{subnet:pa.sid,alloc:e.id,name:"nat-a"});
  const rrt=AXOP.createRt(N,{vpc:vid,name:"private-rt"}).rt; AXOP.createRoute(N,rrt.rid,"0.0.0.0/0",nat.nat.aws.id); AXOP.assocRt(N,rrt.rid,ra.sid);
  const bsg=AXOP.createSg(N,{vpc:vid,name:"bastion-sg",desc:"bastion"}).sg; AXOP.sgAuth(N,bsg.gid,"in",[{proto:"tcp",port:"22",peer:"0.0.0.0/0"}]);
  const wsg=AXOP.createSg(N,{vpc:vid,name:"web-sg",desc:"web"}).sg; AXOP.sgAuth(N,wsg.gid,"in",[{proto:"tcp",port:"22",peer:bsg.gid},{proto:"tcp",port:"80",peer:"10.139.0.0/16"}]);
  const k=N.axCreateKey("minato-key");
  AX_IAM.ec2Role(N,"web-role",["AmazonS3ReadOnlyAccess","AmazonEC2ReadOnlyAccess"]);
  const b=N.axRunInstances({ami:"ami-0a6fd4c92fc6ed7d5",type:"t3.micro",key:"minato-key",subnet:pa.sid,sgs:[bsg.gid],name:"bastion"});
  const w=N.axRunInstances({type:"t3.small",key:"minato-key",subnet:ra.sid,sgs:[wsg.gid],name:"web1",profile:"web-role",userData:"#!/bin/bash\\necho hello > /tmp/ud.txt\\n"});
  N.recompute(); scheduleUpdate(); renderCanvas();
  return JSON.stringify({at:at,b:b.err||b.inst[0].label,w:w.err||w.inst[0].label,bip:axInstNet(N,b.inst[0]).pub,wip:axInstNet(N,w.inst[0]).ip,nat:nat.err||nat.nat.aws.id}); })()""")
print(r)
import json, time
R=json.loads(r)
h.ok(R["b"]=="bastion" and R["w"]=="web1", "instances launched", r)
o=h.run("bastion",["hostname","cat /etc/os-release | head -2","curl -s http://169.254.169.254/latest/meta-data/instance-id; echo rc=$?",
 "TOKEN=$(curl -s -X PUT http://169.254.169.254/latest/api/token -H 'X-aws-ec2-metadata-token-ttl-seconds: 21600')","curl -s -H \"X-aws-ec2-metadata-token: $TOKEN\" http://169.254.169.254/latest/meta-data/public-ipv4; echo","curl -s -H \"X-aws-ec2-metadata-token: $TOKEN\" http://169.254.169.254/latest/meta-data/placement/availability-zone; echo"])
h.ok("ip-10-139-1-" in o and "Amazon Linux" in o and R["bip"] in o and "ap-northeast-1a" in o, "bastion IMDSv2", o)
o=h.run("bastion",["cat /etc/resolv.conf","getent hosts "+ "ip-"+R["wip"].replace(".","-")+".ap-northeast-1.compute.internal","ping -c 1 8.8.8.8","curl -s -o /dev/null -w '%{http_code}' https://s3.ap-northeast-1.amazonaws.com/; echo"])
h.ok("10.139.0.2" in o and R["wip"] in o and "\n200" in o, "VPC DNS (.2) resolves the private name", o)
o=h.run("web1",["cat /tmp/ud.txt","dnf install -y httpd","systemctl enable --now httpd","curl -s -o /dev/null -w '%{http_code}' http://localhost/; echo"])
h.ok("hello" in o and "Complete!" in o, "web1 user data and dnf through the NAT gateway", o)
o=h.run("web1",["aws sts get-caller-identity","aws ec2 describe-instances --query 'Reservations[].Instances[].[Tags[?Key==`Name`]|[0].Value,PrivateIpAddress]' --output text","aws s3 ls; echo rc=$?","aws ec2 run-instances --image-id ami-0a6fd4c92fc6ed7d5 --instance-type t3.micro; echo rc=$?"])
h.ok("assumed-role/web-role/i-" in o and "bastion" in o and "UnauthorizedOperation" in o, "aws cli with the instance role", o)
o=h.run("bastion",["aws sts get-caller-identity; echo rc=$?"])
h.ok("Unable to locate credentials" in o, "no role -> no credentials", o)
h.js("App.net.axSaveKey('minato-key',__T.dev('bastion').id,'/root/minato-key.pem'),1")
o=h.run("bastion",["ssh -i minato-key.pem ec2-user@"+R["wip"]],["yes"])
h.ok("UNPROTECTED PRIVATE KEY FILE" in o and "Permission denied (publickey" in o, "pem 644 is ignored", o)
o=h.run("bastion",["chmod 400 minato-key.pem","ssh -i minato-key.pem ec2-user@"+R["wip"]])
o+=h.run("bastion",["whoami","sudo whoami","exit"])
h.ok("ec2-user\n" in o and "\nroot" in o, "ssh -i to web1 as ec2-user, sudo NOPASSWD", o)
# NACL on the private subnet: deny everything except from the VPC, then no return traffic for dnf
h.js("""(function(){ const N=App.net, v=axVpcs(N)[0], A=v.aws, s=axSubBy(A,'private-a'); const n=AXOP.createNacl(N,{vpc:A.id,name:'private-acl'}).acl;
  AXOP.naclEntry(N,n.id,{n:100,proto:'all',cidr:'10.139.0.0/16',act:'allow'}); AXOP.naclEntry(N,n.id,{n:100,egress:true,proto:'all',cidr:'0.0.0.0/0',act:'allow'});
  AXOP.naclAssoc(N,s.sid,n.id); return 1; })()""")
o=h.run("web1",["curl -s -m 5 -o /dev/null -w '%{http_code}\\n' https://s3.ap-northeast-1.amazonaws.com/; echo rc=$?"])
h.ok("rc=28" in o, "NACL without ephemeral ports blocks the return traffic", o)
tr=h.js("(function(){ const N=App.net, w=__T.dev('web1'); const f=N.flow(w.id,ip2n('52.219.68.10'),443,false); return JSON.stringify({ok:f.ok,why:f.why,msg:(f.rv&&f.rv.fwmsg)||(f.fw&&f.fw.fwmsg)}); })()")
h.ok("ネットワーク ACL" in tr, "the reason names the NACL", tr)
h.js("""(function(){ const N=App.net, A=axVpcs(N)[0].aws, n=A.nacls.filter(function(x){ return x.name==='private-acl'; })[0]; AXOP.naclEntry(N,n.id,{n:200,proto:'tcp',port:'1024-65535',cidr:'0.0.0.0/0',act:'allow'}); return 1; })()""")
o=h.run("web1",["curl -s -m 5 -o /dev/null -w '%{http_code}\\n' https://s3.ap-northeast-1.amazonaws.com/; echo rc=$?"])
h.ok("200" in o, "ephemeral ports allowed: works again", o)
h.done()
