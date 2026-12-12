/* =====================================================================
   Phase 47: AWS（土台 2）— 名前解決（VPC+2・インターネットの DNS）、IMDS、AWS のサービスへの HTTP、
   Amazon Linux 2023、EC2（起動・停止・終了・キーペア・ユーザーデータ）、ssh -i
   ===================================================================== */
/* ---------- 名前解決 ---------- */
var AX_DNS=[];      /* function(net,{vpc,name,type,inside,from}) -> [{type,data,ttl}] | null   （ELB・RDS などが足す） */
var AX_DNS_PRE=[];  /* function(net,ctx) -> {rcode,ans,...} | null  （Resolver のルール・プライベートホストゾーン） */
var AX_NETNAMES={"www.example.com.":"93.184.215.14","example.com.":"93.184.215.14","checkip.amazonaws.com.":"54.239.96.99"};
function axFq(n){ n=String(n||"").toLowerCase(); return /\.$/.test(n)?n:n+"."; }
function axRr(name,type,data,ttl){ return {name:axFq(name),ttl:ttl==null?60:ttl,type:type,data:data}; }
function axVpcDnsIp(A){ const q=cidrParse(A.cidr); return q?n2ip(q.ip+2):null; }
function axPrivName(ip){ return "ip-"+ip.replace(/\./g,"-")+".ap-northeast-1.compute.internal"; }
function axPubName(ip){ return "ec2-"+ip.replace(/\./g,"-")+".ap-northeast-1.compute.amazonaws.com"; }
function axResolve(net,vpc,qname,qtype,from,depth){ const nm=axFq(qname), type=qtype||"A", inside=!!vpc, ctx={vpc:vpc,name:nm,type:type,inside:inside,from:from,depth:depth||0};
  if((depth||0)>8) return {rcode:"SERVFAIL",ans:[],auth:[]};
  for(let i=0;i<AX_DNS_PRE.length;i++){ const r=AX_DNS_PRE[i](net,ctx); if(r) return r; }
  let ans=null;
  /* EC2 の名前 */
  let m=/^ip-(\d+)-(\d+)-(\d+)-(\d+)\.ap-northeast-1\.compute\.internal\.$/.exec(nm);
  if(m){ if(!inside) return {rcode:"NXDOMAIN",ans:[],auth:[]}; const ip=m.slice(1,5).join("."); const hit=axVpcs(net).some(function(v){ return !!axEniByIp(v.aws,ip2n(ip)); }); ans=hit?[axRr(nm,"A",ip)]:[]; if(!hit) return {rcode:"NXDOMAIN",ans:[],auth:[]}; }
  m=!ans&&/^ec2-(\d+)-(\d+)-(\d+)-(\d+)\.ap-northeast-1\.compute\.amazonaws\.com\.$/.exec(nm);
  if(m){ const pub=m.slice(1,5).join("."), E=net.awsEips()[pub]; if(!E) return {rcode:"NXDOMAIN",ans:[],auth:[]}; ans=[axRr(nm,"A",inside&&vpc&&E.vpc===vpc.id&&vpc.aws.dns.hostnames?E.ip:pub)]; }
  /* AWS のサービスの名前（インターフェース型エンドポイントの名前は AX_DNS の先頭で） */
  if(!ans){ for(let i=0;i<AX_DNS.length&&!ans;i++){ const r=AX_DNS[i](net,ctx); if(r&&r.length) ans=r; } }
  if(!ans){ const ks=Object.keys(AX_SVC); for(let i=0;i<ks.length&&!ans;i++){ const h=axSvcHost(ks[i]); if(!h) continue; if(nm===axFq(h)||(ks[i]==="s3"&&(/\.s3\.ap-northeast-1\.amazonaws\.com\.$/.test(nm)||/\.s3\.amazonaws\.com\.$/.test(nm)||nm==="s3.amazonaws.com."||/\.s3\.dualstack\.ap-northeast-1\.amazonaws\.com\.$/.test(nm)))) ans=[axRr(nm,"A",AX_SVC[ks[i]].ip,60)]; } }
  if(!ans&&AX_NETNAMES[nm]) ans=[axRr(nm,"A",AX_NETNAMES[nm],300)];
  if(!ans) return {rcode:"NXDOMAIN",ans:[],auth:[{name:"amazonaws.com.",ttl:60,type:"SOA",data:"ns-1.awsdns.example. hostmaster. 1 7200 900 1209600 86400"}]};
  /* CNAME を追う */
  const out=ans.slice(); if(type==="A"){ const c=out.filter(function(r){ return r.type==="CNAME"; }).slice(-1)[0]; if(c&&!out.some(function(r){ return r.type==="A"; })){ const r2=axResolve(net,vpc,c.data,"A",from,(depth||0)+1); return {rcode:r2.rcode,aa:false,ans:out.concat(r2.ans),auth:r2.auth}; } }
  const want=out.filter(function(r){ return r.type===type||r.type==="CNAME"||type==="ANY"; });
  return {rcode:"NOERROR",aa:false,ans:want,auth:[]}; }
/* which VPC resolver an address is (VPC+2 or 169.254.169.253), as seen from a device */
function axDnsTarget(net,from,sip){ if(sip==null||!from) return null; const v=axVpcOfDev(net,from.id); const s=n2ip(sip);
  if(s==="169.254.169.253") return v?{vpc:v.vpc}:{err:true};
  const vs=axVpcs(net); for(let i=0;i<vs.length;i++){ if(axVpcDnsIp(vs[i].aws)===s){ if(!v||v.vpc.id!==vs[i].id) return {err:true}; if(!vs[i].aws.dns||vs[i].aws.dns.support===false) return {err:true}; return {vpc:vs[i]}; } } return null; }
(function(){ const q0=svDnsQuery; svDnsQuery=function(net,from,sip,qname,qtype,depth,tcp){
  const T=axDnsTarget(net,from,sip); if(T){ if(T.err) return {status:"timeout"}; return {status:"ok",resp:axResolve(net,T.vpc,qname,qtype||"A",from,depth||0),srv:null,aws:true}; }
  const r=q0.apply(this,arguments);
  if(r&&r.status==="refused"&&r.srv){ const sd=net.dev(r.srv); if(sd&&sd.inet&&AX_PUBDNS.indexOf(n2ip(sip))>=0) return {status:"ok",resp:axResolve(net,null,qname,qtype||"A",from,depth||0),x:r.x,srv:r.srv}; }
  if(r&&r.status==="refused"&&r.srv&&typeof axDnsSvcNode==="function"){ const sd=net.dev(r.srv); const a=sd&&sd.axs?axDnsSvcNode(net,sd,qname,qtype||"A",from,depth||0):null; if(a) return {status:"ok",resp:a,x:r.x,srv:r.srv}; }
  return r; }; })();

/* ---------- AWS のサービスへの HTTP（S3 のリポジトリなど。中身はサービスごとのモジュールが AX_HTTP に足す） ---------- */
var AX_HTTP=[];     /* function(net,from,q,svc) -> {code,body,...} | null */
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments);
  if(r&&r.ok&&r.generic&&r.dst==null){ const h=String(q.host); r.dst=ip2n(h)!=null?ip2n(h):(from&&from.lx?lxResolve(net,from,h):null); }
  if(r&&r.ok&&r.generic&&r.dst!=null){ const svc=axSvcOfIp(r.dst); if(svc){ for(let i=0;i<AX_HTTP.length;i++){ const x=AX_HTTP[i](net,from,q,svc,r); if(x) return Object.assign({ok:true,f:r.f,end:r.end,dst:r.dst},x); }
      if(svc==="s3"||svc==="amazonlinux") return {ok:true,f:r.f,end:r.end,dst:r.dst,code:200,body:["<?xml version=\"1.0\" encoding=\"UTF-8\"?>","<repomd/>"],server:"AmazonS3",ctype:"application/xml"};
      return {ok:true,f:r.f,end:r.end,dst:r.dst,code:404,body:["<UnknownOperationException/>"],server:"Server",ctype:"application/xml"}; } }
  return r; }; })();
/* reachability of an AWS API from a device: DNS through its own resolver, then TCP 443 */
function axApiReach(net,dv,svc){ const host=axSvcHost(svc)||svc+".ap-northeast-1.amazonaws.com"; let ip=null;
  if(dv.lx){ ip=lxResolve(net,dv,host); } else ip=ip2n(AX_SVC[svc]?AX_SVC[svc].ip:"54.239.96.10");
  if(ip==null) return {ok:false,host:host,why:"resolve"}; net.recompute(); const f=net.flow(dv.id,ip,443,true); return {ok:f.ok,host:host,ip:ip,f:f,why:f.ok?null:(f.why==="acl"?"acl":f.why==="refused"?"refused":"timeout")}; }

/* ---------- Amazon Linux 2023 ---------- */
var AL_OSREL='NAME="Amazon Linux"\nVERSION="2023"\nID="amzn"\nID_LIKE="fedora"\nVERSION_ID="2023"\nPLATFORM_ID="platform:al2023"\nPRETTY_NAME="Amazon Linux 2023.6.20241121"\nANSI_COLOR="0;33"\nCPE_NAME="cpe:2.3:o:amazon:amazon_linux:2023"\nHOME_URL="https://aws.amazon.com/linux/amazon-linux-2023/"\nDOCUMENTATION_URL="https://docs.aws.amazon.com/linux/"\nSUPPORT_URL="https://aws.amazon.com/premiumsupport/"\nBUG_REPORT_URL="https://github.com/amazonlinux/amazon-linux-2023"\nVENDOR_NAME="AWS"\nVENDOR_URL="https://aws.amazon.com/"\nSUPPORT_END="2029-06-30"\n';
var AL_KERNEL="6.1.115-126.197.amzn2023.x86_64";
var AL_REPO="[amazonlinux]\nname=Amazon Linux 2023 repository\nmirrorlist=https://al2023-repos-$awsregion-de612dc2.s3.dualstack.$awsregion.$awsdomain/core/mirrors/$releasever/$basearch/mirror.list\npriority=10\nenabled=1\nrepo_gpgcheck=0\ntype=rpm\ngpgcheck=1\ngpgkey=file:///etc/pki/rpm-gpg/RPM-GPG-KEY-amazon-linux-2023\nmetadata_expire=48h\nskip_if_unavailable=False\n\n[kernel-livepatch]\nname=Amazon Linux 2023 Kernel Livepatch repository\nmirrorlist=https://al2023-repos-$awsregion-de612dc2.s3.dualstack.$awsregion.$awsdomain/kernel-livepatch/mirrors/$releasever/$basearch/mirror.list\nenabled=0\ngpgcheck=1\n";
var AL_EXTRA_PKGS=["amazon-ssm-agent","awscli-2","cloud-init","ec2-utils","ec2-instance-connect","amazon-linux-repo-s3","chrony","openssh-server","openssh-clients","sudo","tar","curl","python3","bash","coreutils","iproute","iputils","systemd","dnf","less","vim-minimal"];
["amazon-ssm-agent","awscli-2","cloud-init","ec2-utils","ec2-instance-connect","amazon-linux-repo-s3"].forEach(function(n){ if(!LX_PKG[n]) LX_PKG[n]={v:{"amazon-ssm-agent":"3.3.987.0-1.amzn2023","awscli-2":"2.17.18-1.amzn2023.0.2","cloud-init":"22.2.2-1.amzn2023.1.13"}[n]||"2.0.0-1.amzn2023",r:"amazonlinux",sum:n}; });
(function(){ const AL={"mariadb105-server":["mariadb-server","10.5.25-1.amzn2023.0.1","MariaDB 10.5 server"],"mariadb105":["mariadb","10.5.25-1.amzn2023.0.1","MariaDB 10.5 client"],
  "postgresql15-server":["postgresql-server","15.8-1.amzn2023.0.1","PostgreSQL 15 server"],"postgresql15":["postgresql","15.8-1.amzn2023.0.1","PostgreSQL 15 client"],"amazon-efs-utils":["nfs-utils","2.1.0-1.amzn2023","EFS mount helper"],"amazon-cloudwatch-agent":[null,"1.300049.1-1.amzn2023","Amazon CloudWatch Agent"]};
  Object.keys(AL).forEach(function(n){ const x=AL[n]; if(!LX_PKG[n]) LX_PKG[n]={v:x[1],r:"appstream",deps:n==="amazon-efs-utils"&&LX_PKG[x[0]]?[x[0]]:[],sum:x[2],prov:x[0]}; }); })();
/* Amazon Linux の名前付きパッケージ（postgresql15・mariadb105…）は元の名前の機能を持つ */
(function(){ const h0=lxHas; lxHas=function(L,pkg){ if(h0(L,pkg)) return true; if(!L||!L.pkgs) return false; const alt={"postgresql":"postgresql15","postgresql-server":"postgresql15-server","mariadb":"mariadb105","mariadb-server":"mariadb105-server"}[pkg]; return !!alt&&h0(L,alt); }; })();
Net.prototype.axMakeAl2023=function(id,host){ const dv=this.dev(id); if(!dv||!dv.lx) return null; const L=lxOf(dv); dv.lx.os="al2023"; L.distro="al2023"; if(host) L.host=host;
  ["/etc/redhat-release","/etc/rocky-release","/root/anaconda-ks.cfg","/etc/yum.repos.d/rocky.repo","/etc/yum.repos.d/rocky-extras.repo","/etc/yum.repos.d/rocky-addons.repo","/etc/yum.repos.d/rocky-devel.repo"].forEach(function(p){ delete L.fs[p]; });
  L.fs["/etc/os-release"]=AL_OSREL; L.fs["/etc/system-release"]="Amazon Linux release 2023.6.20241121 (Amazon Linux)\n"; L.fs["/etc/amazon-linux-release"]=L.fs["/etc/system-release"];
  L.fs["/etc/yum.repos.d/amazonlinux.repo"]=AL_REPO; L.fs["/etc/dnf/vars/awsregion"]="ap-northeast-1\n"; L.fs["/etc/dnf/vars/awsdomain"]="amazonaws.com\n";
  L.pkgs=L.pkgs.filter(function(p){ return !/^(firewalld|cronie|cockpit|rocky-)/.test(p); }); AL_EXTRA_PKGS.forEach(function(p){ if(L.pkgs.indexOf(p)<0) L.pkgs.push(p); });
  L.tz="UTC"; L.en={sshd:true,rsyslog:false,chronyd:true,"amazon-ssm-agent":true,NetworkManager:false}; L.fw={rt:{svc:[],port:[]},pm:{svc:[],port:[]}};
  ["/var/lib/cloud","/var/lib/cloud/instance","/var/lib/cloud/instance/scripts","/etc/cloud","/etc/sudoers.d","/home"].forEach(function(d){ if(L.dirs.indexOf(d)<0) L.dirs.push(d); });
  const S=svOf(L); S.se.mode="permissive"; L.fs["/etc/selinux/config"]="SELINUX=permissive\nSELINUXTYPE=targeted\n";
  lxBootState(L); return dv; };
function axIsAl(dv){ const L=dv&&dv.lx?lxOf(dv):null; return !!L&&L.distro==="al2023"; }
(function(){ const v0=dnfVars; dnfVars=function(s){ return v0(String(s||"").replace(/\$awsregion/g,"ap-northeast-1").replace(/\$awsdomain/g,"amazonaws.com")).replace(/\/9\/x86_64\/mirror\.list/,"/latest/x86_64/mirror.list"); }; })();
(function(){ const u0=LX_CMDS.uname; lxCmd("uname",function(sh,a,io){ if(!axIsAl(sh.dv)) return u0.apply(this,arguments); const o=lxOpts(a);
  if(o.a) io.out("Linux "+sh.L.host+" "+AL_KERNEL+" #1 SMP PREEMPT_DYNAMIC Tue Nov  5 21:26:39 UTC 2024 x86_64 x86_64 x86_64 GNU/Linux"); else if(o.r) io.out(AL_KERNEL); else if(o.n) io.out(sh.L.host); else io.out("Linux"); return 0; }); })();
/* a user that exists from the image (ec2-user, ubuntu) with sudo NOPASSWD */
function axImgUser(net,dv,user,pub){ const L=lxOf(dv), S=svOf(L); if(!S.users[user]){ const uid=1000; S.users[user]={uid:uid,gid:uid,home:"/home/"+user,shell:"/bin/bash",groups:["adm","wheel","systemd-journal"],pw:null,lock:true,comment:"EC2 Default User"}; S.groups[user]={gid:uid}; S.nuid=Math.max(S.nuid||1000,1001); }
  const home="/home/"+user; [home,home+"/.ssh"].forEach(function(d){ if(L.dirs.indexOf(d)<0) L.dirs.push(d); }); svSetMeta(L,home,{o:user,g:user,m:"700"}); svSetMeta(L,home+"/.ssh",{o:user,g:user,m:"700"});
  if(pub){ L.fs[home+"/.ssh/authorized_keys"]=pub.trim()+"\n"; svSetMeta(L,home+"/.ssh/authorized_keys",{o:user,g:user,m:"600"}); }
  L.fs["/etc/sudoers.d/90-cloud-init-users"]="# Created by cloud-init v. 22.2.2 on "+new Date().toUTCString()+"\n\n# User rules for "+user+"\n"+user+" ALL=(ALL) NOPASSWD:ALL\n"; svSetMeta(L,"/etc/sudoers.d/90-cloud-init-users",{o:"root",g:"root",m:"440"});
  let sd=L.fs["/etc/ssh/sshd_config"]||""; if(!/^PasswordAuthentication no/m.test(sd)) L.fs["/etc/ssh/sshd_config"]=sd.replace(/^#?PasswordAuthentication yes\s*$/m,"PasswordAuthentication no")+(/^PasswordAuthentication/m.test(sd)?"":"\nPasswordAuthentication no\n");
  if(!/^PermitRootLogin/m.test(L.fs["/etc/ssh/sshd_config"])) L.fs["/etc/ssh/sshd_config"]+="PermitRootLogin forced-commands-only\n";
  if(L.run&&L.run.sshd&&LX_SVC.sshd) L.run.sshd.conf=lxConfFiles(L,LX_SVC.sshd.conf); }

/* ---------- AMI・インスタンスタイプ ---------- */
var AX_AMIS=[
  {id:"ami-0a6fd4c92fc6ed7d5",name:"al2023-ami-2023.6.20241121.0-kernel-6.1-x86_64",os:"al2023",user:"ec2-user",desc:"Amazon Linux 2023 AMI 2023.6.20241121.0 x86_64 HVM kernel-6.1",plat:"Linux/UNIX",owner:"137112412989"},
  {id:"ami-0b20f552f63953f0e",name:"ubuntu/images/hvm-ssd-gp3/ubuntu-noble-24.04-amd64-server-20241109",os:"ubuntu",user:"ubuntu",desc:"Canonical, Ubuntu, 24.04, amd64 noble image",plat:"Linux/UNIX",owner:"099720109477"},
  {id:"ami-0c3a6e4b4d0f5a7d1",name:"RHEL-9.4.0_HVM-20240605-x86_64-82-Hourly2-GP3",os:"rocky",user:"ec2-user",desc:"Provided by Red Hat, Inc.",plat:"Red Hat Enterprise Linux",owner:"309956199498"}];
var AX_TYPES={"t3.nano":[2,0.5],"t3.micro":[2,1],"t3.small":[2,2],"t3.medium":[2,4],"t3.large":[2,8],"m5.large":[2,8],"m5.xlarge":[4,16],"c5.large":[2,4],"r5.large":[2,16],"t4g.micro":[2,1]};
function axAmi(net,id){ const X=awx(net); return AX_AMIS.filter(function(a){ return a.id===id||a.name===id; })[0]||X.ec2.amis[id]||Object.keys(X.ec2.amis).map(function(k){ return X.ec2.amis[k]; }).filter(function(a){ return a.name===id; })[0]||null; }
function axInstList(net){ return net.data.devs.filter(function(d){ return d.ec2; }); }
function axInst(net,key){ return axInstList(net).filter(function(d){ return d.ec2.id===key||d.id===key||(d.ec2.tags&&d.ec2.tags.Name===key)||d.label===key; })[0]||null; }
function axInstState(dv){ return dv.ec2.state||(dv.off?"stopped":"running"); }

/* ---------- キーペア ---------- */
function axKeyBlob(net,name,type){ return (type==="ed25519"?"AAAAC3NzaC1lZDI1NTE5AAAAI":"AAAAB3NzaC1yc2EAAAADAQABAAABAQ")+btoa(axHex(net,24,"k"+name)).replace(/=+$/,"")+btoa(axHex(net,24,"k2"+name)).replace(/=+$/,""); }
Net.prototype.axCreateKey=function(name,type){ const X=awx(this); if(X.ec2.keys[name]) return {err:"InvalidKeyPair.Duplicate",msg:"The keypair already exists"}; type=type||"rsa";
  const blob=axKeyBlob(this,name,type), fp=Array.from({length:20},function(_,i){ return hex(h32(blob+i)&255,2); }).join(":");
  const K={name:name,id:"key-0"+axHex(this,16,"key"),type:type,fp:fp,pub:(type==="ed25519"?"ssh-ed25519 ":"ssh-rsa ")+blob+" "+name,t:axNow(),tags:{}};
  K.pem=type==="ed25519"?"-----BEGIN OPENSSH PRIVATE KEY-----\nb3BlbnNzaC1rZXktdjEAAAAABG5vbmUAAAAEbm9uZQAAAAAAAAABAAAAMwAAAAtzc2gtZWQyNTUxOQAAACD\n"+blob+"\n"+btoa(axHex(this,30,"p"))+"\n-----END OPENSSH PRIVATE KEY-----\n":"-----BEGIN RSA PRIVATE KEY-----\nMIIEowIBAAKCAQEA"+btoa(axHex(this,30,"p")).replace(/=+$/,"")+"\n"+blob+"\n"+btoa(axHex(this,45,"q"))+"\n-----END RSA PRIVATE KEY-----\n";
  X.ec2.keys[name]=K; return {key:K}; };
/* the browser "downloads" the .pem to a work terminal: /root/<name>.pem (mode 644 like a download) */
Net.prototype.axSaveKey=function(name,devId,path){ const K=awx(this).ec2.keys[name], dv=this.dev(devId); if(!K||!K.pem||!dv||!dv.lx) return false; const L=lxOf(dv), p=path||"/root/"+name+".pem"; L.fs[p]=K.pem; svSetMeta(L,p,{o:"root",g:"root",m:"644"}); return p; };
/* ssh -i：鍵ファイルを使う。644 などは「UNPROTECTED PRIVATE KEY FILE」で無視される */
(function(){ const s0=LX_CMDS.ssh; lxCmd("ssh",function(sh,a,io,nm){ const i=a.indexOf("-i"); if(i<0){ sh._axIdent=null; return s0.apply(this,arguments); } const f=a[i+1]; if(!f){ io.err("option requires an argument -- i"); return 255; }
  const b=a.slice(0,i).concat(a.slice(i+2)), p=sh.path(f), L=sh.L, t=lxRead(sh.net,sh.dv,p);
  if(t==null){ io.err("Warning: Identity file "+f+" not accessible: No such file or directory."); return s0.call(this,sh,b,io,nm); }
  const M=svMeta(L,p,false), mode=parseInt(M.m||"644",8);
  if((mode&63)&&svEff(sh)!=="root"||(mode&63)){ io.err(["@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@","@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @","@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@","Permissions 0"+(mode&511).toString(8)+" for '"+f+"' are too open.","It is required that your private key files are NOT accessible by others.","This private key will be ignored.","Load key \""+f+"\": bad permissions"]); sh._axIdent=null; }
  else sh._axIdent=p;
  return s0.call(this,sh,b,io,nm); }); })();
(function(){ const k0=svCliKeys; svCliKeys=function(sh){ const out=k0.apply(this,arguments); const p=sh&&sh._axIdent; if(p&&sh.L){ const t=sh.L.fs[p]; const m=t&&/-----\n[^\n]+\n(\S+)\n/.exec(t); if(m) out.unshift({path:p,blob:m[1],pass:"",type:/^AAAAB3/.test(m[1])?"RSA":/^AAAAE2/.test(m[1])?"ECDSA":"ED25519"}); } return out; }; })();
/* scp -i：ssh -i と同じく鍵ファイルを使う（644 なら無視） */
(function(){ const s0=LX_CMDS.scp; lxCmd("scp",function(sh,a,io,nm){ const i=a.indexOf("-i"); if(i<0) return s0.apply(this,arguments); const f=a[i+1]; if(!f){ io.err("option requires an argument -- i"); return 255; }
  const b=a.slice(0,i).concat(a.slice(i+2)), p=sh.path(f), t=lxRead(sh.net,sh.dv,p), prev=sh._axIdent;
  if(t==null) io.err("Warning: Identity file "+f+" not accessible: No such file or directory.");
  else { const M=svMeta(sh.L,p,false), mode=parseInt(M.m||"644",8); if(mode&63) io.err(["@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@","@         WARNING: UNPROTECTED PRIVATE KEY FILE!          @","@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@@","Permissions 0"+(mode&511).toString(8)+" for '"+f+"' are too open.","It is required that your private key files are NOT accessible by others.","This private key will be ignored."]); else sh._axIdent=p; }
  const done=function(r){ sh._axIdent=prev; return r; }; const r=s0.call(this,sh,b,io,nm); return r&&typeof r.then==="function"?r.then(done,function(e){ done(); throw e; }):done(r); }); })();
/* the key stays for the session that started ssh (the remote shell inherits nothing) */
(function(){ const o0=svSshOpen; svSshOpen=function(sh){ const r=o0.apply(this,arguments); if(sh) sh._axIdent=null; return r; }; })();

/* ---------- EC2：起動・停止・終了 ---------- */
function axPlace(net,vpc,k){ const az=k.az||0, n=net.data.devs.filter(function(d){ return d.ec2||d.axs||awsOf(d)==="nat"; }).length; return {x:Math.round((vpc.x||400)-320+((n*170)%680)),y:Math.round((vpc.y||300)+170+90*az+((Math.floor(n*170/680))%3)*60)}; }
function axUniqLabel(net,base){ let lbl=String(base||"i").replace(/[^\w.\-]/g,"-").slice(0,30)||"i", n=1, cand=lbl; while(net.data.devs.some(function(d){ return d.label===cand; })){ n++; cand=lbl+"-"+n; } return cand; }
/* spec: {ami,type,key,vpc,subnet,sgs:[],name,pub:true|false|null,userData,profile,tokens,tags,count,privIp,x,y,asg,lt} */
Net.prototype.axRunInstances=function(spec){ const X=awx(this), net=this; spec=spec||{}; const ami=axAmi(this,spec.ami||AX_AMIS[0].id); if(!ami) return {err:"InvalidAMIID.NotFound",msg:"The image id '["+spec.ami+"]' does not exist"};
  const type=spec.type||"t3.micro"; if(!AX_TYPES[type]) return {err:"InvalidParameterValue",msg:"Invalid value '"+type+"' for InstanceType."};
  if(spec.key&&!X.ec2.keys[spec.key]) return {err:"InvalidKeyPair.NotFound",msg:"The key pair '"+spec.key+"' does not exist"};
  let vpc=null, sub=null; axVpcs(this).forEach(function(v){ axVpcInit(net,v); if(!sub&&spec.subnet){ const s=axSubBy(v.aws,spec.subnet); if(s&&(!spec.vpc||v.aws.id===spec.vpc||v.id===spec.vpc||v.aws.name===spec.vpc)){ vpc=v; sub=s; } } });
  if(!sub){ if(spec.subnet) return {err:"InvalidSubnetID.NotFound",msg:"The subnet ID '"+spec.subnet+"' does not exist"}; vpc=spec.vpc?axVpcById(this,spec.vpc):axVpcs(this)[0]; if(!vpc) return {err:"VPCIdNotSpecified",msg:"No default VPC for this user. GroupName is only supported for EC2-Classic and default VPC."}; sub=vpc.aws.subnets[0]; }
  const A=vpc.aws, sgs=[]; for(const g of (spec.sgs&&spec.sgs.length?spec.sgs:["default"])){ const G=axSgBy(A,g); if(!G) return {err:"InvalidGroup.NotFound",msg:"The security group '"+g+"' does not exist in VPC '"+A.id+"'"}; sgs.push(G.id); }
  let prof=null; if(spec.profile){ prof=X.iam.profiles[spec.profile]||Object.keys(X.iam.profiles).map(function(k){ return X.iam.profiles[k]; }).filter(function(p){ return p.arn===spec.profile; })[0]; if(!prof) return {err:"InvalidParameterValue",msg:"Value ("+spec.profile+") for parameter iamInstanceProfile.name is invalid. Invalid IAM Instance Profile name"}; }
  const out=[], count=Math.max(1,+spec.count||1), resv="r-0"+axHex(this,16,"r");
  for(let c=0;c<count;c++){ const iid=axId(this,"i"), nmTag=(spec.tags&&spec.tags.Name)||spec.name||null, pos=spec.x!=null?{x:spec.x+c*150,y:spec.y}:axPlace(this,vpc,{az:sub.az});
    const d=this.addDevice("server",pos.x,pos.y,{id:"ec2"+iid.slice(-8),label:axUniqLabel(this,nmTag||iid),host:"x"}); this.makeLinux(d.id);
    const port=axFreeEni(this,vpc.id); this.addLink(vpc.id,port,d.id,"Ethernet0");
    const E=A.enis[port]={subnet:sub.id,ip:null,sgs:sgs.slice(),sdc:true,eip:null,pub:null,eid:"eni-0"+axHex(this,16,"eni"),owner:iid,desc:""};
    if(spec.privIp){ E.ip=spec.privIp; }
    this.recompute(); const ip=E.ip||d.cfg.ip;
    const wantPub=spec.pub!=null?!!spec.pub:!!sub.mapPub; if(wantPub) E.pub=axNewPub(this,"54.250.0.0");
    d.cfg.dns=[axVpcDnsIp(A)]; const host=axPrivName(ip||"0.0.0.0");
    if(ami.os==="al2023") this.axMakeAl2023(d.id,host); else if(ami.os==="ubuntu"){ this.makeUbuntu(d.id); lxOf(d).host=host; } else lxOf(d).host=host;
    if(ami.base){ /* custom AMI: the saved file system */ const L=lxOf(d), B=ami.base; ["fs","dirs","pkgs","en","sv","fw","repos"].forEach(function(k){ if(B[k]!=null) L[k]=axClone(B[k]); }); L.host=host; lxBootState(L); }
    const L=lxOf(d); svOf(L).search=["ap-northeast-1.compute.internal"]; const K=spec.key?X.ec2.keys[spec.key]:null; axImgUser(this,d,ami.user||"ec2-user",K?K.pub:null);
    const T=AX_TYPES[type]; L.perf={cpus:T[0],memKB:Math.round(T[1]*1024*1024*0.94),swapKB:0};
    const vol="vol-0"+axHex(this,16,"vol"); X.ec2.vols[vol]={id:vol,size:ami.size||8,type:"gp3",az:sub.az,state:"in-use",att:{inst:iid,dev:"/dev/xvda"},enc:false,t:axNow(),tags:{},del:true,snap:ami.snap||null};
    d.ec2={id:iid,type:type,ami:ami.id,key:spec.key||null,vpc:A.id,subnet:sub.sid,launch:axNow(),state:"running",ud:spec.userData||"",udDone:false,profile:prof?prof.name:null,tokens:spec.tokens||"required",hop:spec.hop||2,
      tags:Object.assign({},spec.tags||{},nmTag?{Name:nmTag}:{}),vols:[vol],resv:resv,lt:spec.lt||null,asg:spec.asg||null,mon:!!spec.mon,term:false,stopProt:false,user:ami.user||"ec2-user"};
    X.ec2.inst[iid]={dev:d.id}; out.push(d); }
  this.recompute(); out.forEach(function(d){ if(d.ec2.ud) axRunUserData(net,d.id); });
  return {inst:out,resv:resv}; };
/* user data: cloud-init runs it once as root, the output goes to /var/log/cloud-init-output.log */
function axRunUserData(net,id){ const dv=net.dev(id); if(!dv||!dv.ec2||!dv.ec2.ud) return; let live=false; try{ live=!!App&&App.net===net; }catch(e){} if(!live){ dv.ec2.udPending=true; return; } delete dv.ec2.udPending; const L=lxOf(dv), p="/var/lib/cloud/instance/scripts/part-001", ud=String(dv.ec2.ud);
  if(!/^#!/.test(ud)&&!/^#cloud-config/.test(ud)){ L.fs["/var/log/cloud-init-output.log"]=(L.fs["/var/log/cloud-init-output.log"]||"")+"Cloud-init v. 22.2.2 running 'modules:final'\nUnhandled non-multipart (text/x-not-multipart) userdata: 'b'"+ud.split("\n")[0].slice(0,20)+"''...'\n"; dv.ec2.udDone=true; return; }
  L.fs[p]=ud.replace(/\r\n/g,"\n"); svSetMeta(L,p,{o:"root",g:"root",m:"700"});
  L.fs["/var/log/cloud-init-output.log"]="Cloud-init v. 22.2.2 running 'init' at "+new Date().toUTCString()+". Up 6.31 seconds.\nci-info: ++++++++++++++++++++++++++++++Net device info+++++++++++++++++++++++++++++++\nci-info: | Device |  Up  |   Address    |      Mask     | Scope  |     Hw-Address    |\nci-info: |  ens5  | True | "+(dv.cfg.ip||"")+" | "+(dv.cfg.mask||"")+" | global | "+(macOf?String(macOf(id,"Ethernet0")).replace(/\./g,"").replace(/(..)(?=.)/g,"$1:").toLowerCase():"")+" |\nCloud-init v. 22.2.2 running 'modules:final' at "+new Date().toUTCString()+". Up 9.80 seconds.\n";
  const sh=new LxShell(net,id,{remote:true}); sh.silent=true; sh.noHist=true; dv.ec2.udBusy=true;
  const fin=function(){ dv.ec2.udBusy=false; dv.ec2.udDone=true; L.fs["/var/log/cloud-init-output.log"]+="Cloud-init v. 22.2.2 finished at "+new Date().toUTCString()+". Datasource DataSourceEc2Local.  Up 41.18 seconds\n"; if(typeof scheduleUpdate==="function") try{ scheduleUpdate(); }catch(e){} };
  try{ sh.submit("bash "+p+" >> /var/log/cloud-init-output.log 2>&1"); }catch(e){ fin(); return; }
  let g=0; const tick=function(){ if(!sh.busy||g++>4000){ fin(); return; } setTimeout(tick,5); }; tick(); }
Net.prototype.axStop=function(key){ const dv=axInst(this,key); if(!dv) return {err:"InvalidInstanceID.NotFound"}; if(dv.ec2.state==="terminated") return {err:"IncorrectInstanceState",msg:"This instance '"+dv.ec2.id+"' is not in a state from which it can be stopped."};
  const prev=axInstState(dv); dv.ec2.state="stopped"; const v=axVpcOfDev(this,dv.id); if(v&&v.E&&v.E.pub) v.E.pub=null; this.powerOff(dv.id); return {prev:prev,cur:"stopped",dv:dv}; };
Net.prototype.axStart=function(key){ const dv=axInst(this,key); if(!dv) return {err:"InvalidInstanceID.NotFound"}; if(dv.ec2.state==="terminated") return {err:"IncorrectInstanceState",msg:"The instance '"+dv.ec2.id+"' is not in a state from which it can be started."};
  const prev=axInstState(dv); dv.ec2.state="running"; const v=axVpcOfDev(this,dv.id); if(v&&v.E&&!v.E.eip){ const sub=vpcSub(v.vpc.aws,v.E.subnet); if(dv.ec2.hadPub||(sub&&sub.mapPub&&dv.ec2.pubOnLaunch!==false)) v.E.pub=axNewPub(this,"54.250.0.0"); }
  if(dv.off) this.powerOn(dv.id); return {prev:prev,cur:"running",dv:dv}; };
Net.prototype.axReboot=function(key){ const dv=axInst(this,key); if(!dv) return {err:"InvalidInstanceID.NotFound"}; this.reloadDev(dv.id); return {dv:dv}; };
Net.prototype.axTerminate=function(key){ const dv=axInst(this,key), X=awx(this); if(!dv) return {err:"InvalidInstanceID.NotFound"}; if(dv.ec2.term) return {err:"OperationNotPermitted",msg:"The instance '"+dv.ec2.id+"' may not be terminated. Modify its 'disableApiTermination' instance attribute and try again."};
  const iid=dv.ec2.id, prev=axInstState(dv), v=axVpcOfDev(this,dv.id); if(v){ const E=v.E; if(E&&E.eip){ const e=axEipBy(this,E.eip); if(e) e.assoc=null; } delete v.vpc.aws.enis[v.port]; }
  (dv.ec2.vols||[]).forEach(function(vid){ const V=X.ec2.vols[vid]; if(!V) return; if(V.del) delete X.ec2.vols[vid]; else { V.state="available"; V.att=null; } });
  X.ec2.gone=X.ec2.gone||{}; X.ec2.gone[iid]={id:iid,name:(dv.ec2.tags||{}).Name||"",t:axNow(),type:dv.ec2.type,ami:dv.ec2.ami};
  delete X.ec2.inst[iid]; this.removeDevice(dv.id); this.recompute(); return {prev:prev,cur:"terminated",id:iid}; };
/* the ENI facts of an instance */
function axInstNet(net,dv){ const v=axVpcOfDev(net,dv.id); if(!v||!v.E) return {}; const A=v.vpc.aws, sub=vpcSub(A,v.E.subnet);
  return {vpc:v.vpc,A:A,port:v.port,E:v.E,sub:sub,ip:v.E.ip,pub:v.E.eip||v.E.pub||null,az:sub?axAz(sub.az):axAz(0),sgs:(v.E.sgs||[]).map(function(id){ return axSgBy(A,id); }).filter(Boolean)}; }

/* ---------- IMDS（169.254.169.254）：curl で答える ---------- */
function axImdsToken(net){ return btoa(axHex(net,40,"tok")).replace(/=+$/,""); }
function axImds(net,dv,method,path,hdrs){ const E=dv.ec2; if(!E) return null; const L=lxOf(dv), I=axInstNet(net,dv), X=awx(net);
  if(E.imdsOff) return {code:0,off:true};
  const tokH=hdrs.filter(function(h){ return /^x-aws-ec2-metadata-token\s*:/i.test(h); })[0], ttlH=hdrs.filter(function(h){ return /^x-aws-ec2-metadata-token-ttl-seconds\s*:/i.test(h); })[0];
  L.axTok=L.axTok||{};
  if(path==="/latest/api/token"){ if(method!=="PUT") return {code:405,body:[]}; if(!ttlH) return {code:400,body:[]}; const t=axImdsToken(net); L.axTok[t]=axNow()+(+(ttlH.split(":")[1]||"21600").trim())*1000; return {code:200,body:[t],noNl:true}; }
  const tok=tokH?tokH.split(":").slice(1).join(":").trim():null; if(tok&&!(L.axTok[tok]>axNow())) return {code:401,body:[]};
  if(!tok&&E.tokens==="required") return {code:401,body:[]};
  const role=E.profile&&X.iam.profiles[E.profile]?(X.iam.profiles[E.profile].roles||[])[0]:null;
  const mac=typeof macOf==="function"?String(macOf(dv.id,"Ethernet0")).toLowerCase():"06:00:00:00:00:01";
  const md={"ami-id":E.ami,"ami-launch-index":"0","hostname":L.host,"instance-id":E.id,"instance-type":E.type,"local-hostname":L.host,"local-ipv4":I.ip||"","mac":mac,"reservation-id":E.resv,"security-groups":I.sgs.map(function(g){ return g.name; }).join("\n"),
    "placement/availability-zone":I.az,"placement/availability-zone-id":AWS_AZID[I.az]||"apne1-az4","placement/region":"ap-northeast-1","services/domain":"amazonaws.com","instance-life-cycle":"on-demand"};
  if(I.pub){ md["public-ipv4"]=I.pub; md["public-hostname"]=axPubName(I.pub); }
  md["network/interfaces/macs/"+mac+"/vpc-id"]=I.A?I.A.id:""; md["network/interfaces/macs/"+mac+"/subnet-id"]=I.sub?I.sub.sid:""; md["network/interfaces/macs/"+mac+"/security-group-ids"]=I.sgs.map(function(g){ return g.gid; }).join("\n"); md["network/interfaces/macs/"+mac+"/vpc-ipv4-cidr-block"]=I.A?I.A.cidr:""; md["network/interfaces/macs/"+mac+"/local-ipv4s"]=I.ip||"";
  if(role){ const R=X.iam.roles[role]; md["iam/info"]=JSON.stringify({Code:"Success",LastUpdated:axIsoZ(),InstanceProfileArn:X.iam.profiles[E.profile].arn,InstanceProfileId:X.iam.profiles[E.profile].pid},null,2); md["iam/security-credentials/"]=role;
    md["iam/security-credentials/"+role]=JSON.stringify({Code:"Success",LastUpdated:axIsoZ(),Type:"AWS-HMAC",AccessKeyId:"ASIA"+axHex(net,16,"asia").toUpperCase(),SecretAccessKey:btoa(axHex(net,30,"sk")).slice(0,40),Token:"IQoJb3JpZ2luX2VjE"+btoa(axHex(net,60,"st")),Expiration:axIsoZ(axNow()+6*3600000)},null,2); }
  if(E.tagsMd) Object.keys(E.tags||{}).forEach(function(k){ md["tags/instance/"+k]=E.tags[k]; });
  if(path==="/latest/user-data"||path==="/latest/user-data/") return E.ud?{code:200,body:String(E.ud).replace(/\n$/,"").split("\n")}:{code:404,body:["<?xml version=\"1.0\" encoding=\"iso-8859-1\"?>","<title>404 - Not Found</title>"]};
  if(path==="/latest/dynamic/instance-identity/document") return {code:200,body:JSON.stringify({accountId:X.acct,architecture:"x86_64",availabilityZone:I.az,imageId:E.ami,instanceId:E.id,instanceType:E.type,pendingTime:axIsoZ(E.launch),privateIp:I.ip,region:"ap-northeast-1",version:"2017-09-30"},null,2).split("\n")};
  if(path==="/latest/meta-data"||path==="/latest/meta-data/"){ const top={}; Object.keys(md).forEach(function(k){ const s=k.split("/"); top[s.length>1?s[0]+"/":s[0]]=1; }); return {code:200,body:Object.keys(top).sort()}; }
  if(path==="/"||path==="/latest"||path==="/latest/") return {code:200,body:["dynamic","meta-data","user-data"].filter(function(x){ return x!=="user-data"||E.ud; })};
  const m=/^\/latest\/meta-data\/(.*)$/.exec(path); if(!m) return {code:404,body:[]};
  const k=m[1]; if(md[k]!=null) return {code:200,body:String(md[k]).split("\n"),noNl:true};
  const pre=k.replace(/\/?$/,"/"), kids={}; Object.keys(md).forEach(function(x){ if(x.indexOf(pre)===0){ const rest=x.slice(pre.length), s=rest.split("/"); if(rest) kids[s.length>1?s[0]+"/":s[0]]=1; } });
  if(Object.keys(kids).length) return {code:200,body:Object.keys(kids).sort()};
  return {code:404,body:["<?xml version=\"1.0\" encoding=\"iso-8859-1\"?>","<!DOCTYPE html PUBLIC \"-//W3C//DTD XHTML 1.0 Transitional//EN\"","\t\"http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd\">","<html xmlns=\"http://www.w3.org/1999/xhtml\" xml:lang=\"en\" lang=\"en\">"," <head>","  <title>404 - Not Found</title>"," </head>"," <body>","  <h1>404 - Not Found</h1>"," </body>","</html>"]}; }
(function(){ const c0=LX_CMDS.curl; lxCmd("curl",function(sh,a,io,nm){ const o=svCurlArgs(a), u=o._[0]||""; const m=/^(?:https?:\/\/)?(169\.254\.169\.254|instance-data)(?::80)?(\/[^?#]*)?/i.exec(u);
  if(!m) return c0.apply(this,arguments); const dv=sh.dv, net=sh.net;
  if(!dv.ec2){ return lxSleep(sh,2000).then(function(){ io.err("curl: (28) Failed to connect to 169.254.169.254 port 80 after 2001 ms: Connection timed out"); return 28; }); }
  const method=(o.X||(o.I?"HEAD":o.d?"POST":"GET")).toUpperCase(), r=axImds(net,dv,method,m[2]||"/",o.H||[]);
  if(r.off) return lxSleep(sh,1000).then(function(){ io.err("curl: (7) Failed to connect to 169.254.169.254 port 80 after 0 ms: Couldn't connect to server"); return 7; });
  const head=["HTTP/1.1 "+r.code+" "+({200:"OK",401:"Unauthorized",404:"Not Found",400:"Bad Request",405:"Method Not Allowed"}[r.code]||""),"Content-Type: text/plain","Accept-Ranges: none","Last-Modified: "+new Date().toUTCString(),"Content-Length: "+(r.body.join("\n").length),"Date: "+new Date().toUTCString(),"Server: EC2ws","Connection: close",""];
  return lxSleep(sh,20).then(function(){ const out=[]; if(o.i||o.I) out.push.apply(out,head); if(!o.I){ if(o.o&&o.o!=="/dev/null") lxWrite(net,dv,sh.path(o.o),r.body.join("\n")); else if(!o.o) out.push.apply(out,r.body); }
    if(o.w) out.push(String(o.w).replace(/\\n/g,"").replace(/%\{http_code\}/g,r.code));
    if(o.f&&r.code>=400){ if(!(o.s&&!o.S)) io.err("curl: (22) The requested URL returned error: "+r.code); return 22; }
    if(out.length) io.out(out); return 0; }); }); })();
/* dnf on Amazon Linux 2023: the one "amazonlinux" repository carries what Rocky splits into BaseOS / AppStream */
(function(){ const k0=dnfKind; dnfKind=function(R){ if(R&&(R.id==="amazonlinux"||/al2023-repos/.test((R.mirrorlist||"")+(R.baseurl||"")))) return "amazonlinux"; return k0.apply(this,arguments); };
  const ks0=dnfKinds; dnfKinds=function(LD){ const K=ks0.apply(this,arguments); if(K.amazonlinux) ["baseos","appstream","extras","crb"].forEach(function(k){ if(!K[k]) K[k]=K.amazonlinux; }); return K; }; })();
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host,port,path,tls){ try{ const dst=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(dst!=null&&axSvcOfIp(dst)) return true; }catch(e){} return m0.apply(this,arguments); }; })();
/* public CA: Amazon Root CA 1 is trusted by every client; AWS endpoints present certificates under it */
var AX_ROOTCA={id:"amzn-root-ca-1",key:"amzn-root-ca-1-key",issKey:"amzn-root-ca-1-key",sub:{C:"US",O:"Amazon",CN:"Amazon Root CA 1"},iss:{C:"US",O:"Amazon",CN:"Amazon Root CA 1"},nb:Date.UTC(2015,4,26),na:Date.UTC(2038,0,17),ca:true};
function axSvcCert(host){ const h=String(host||"").toLowerCase(), base=h.replace(/^[^.]+\.(s3\.)/,"$1"); return {id:"aws-"+h,key:"aws-key-"+h,issKey:AX_ROOTCA.key,sub:{CN:/s3/.test(h)?"*.s3.ap-northeast-1.amazonaws.com":h},iss:{C:"US",O:"Amazon",CN:"Amazon RSA 2048 M02"},nb:Date.UTC(2026,0,10),na:Date.UTC(2027,1,8),san:[h,"*."+base,base].filter(function(x,i,a){ return a.indexOf(x)===i; }).map(function(x){ return "DNS:"+x; })}; }
(function(){ const t0=svTrustCerts; svTrustCerts=function(L){ const out=t0.apply(this,arguments); if(!out.some(function(c){ return c&&c.id===AX_ROOTCA.id; })) out.push(AX_ROOTCA); return out; }; })();
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); if(r&&r.ok&&r.dst!=null&&axSvcOfIp(r.dst)&&q.tls&&!r.cert&&!r.tlsFail) r.cert=axSvcCert(q.sni||q.hostHdr||q.host); return r; }; })();
/* getent hosts: files, then DNS (nsswitch "files dns") */
(function(){ const g0=LX_CMDS.getent; lxCmd("getent",function(sh,a,io){ if(a[0]==="hosts"&&a[1]){ const buf=[]; const r=g0.call(this,sh,a,{out:function(x){ buf.push.apply(buf,[].concat(x)); },err:io.err}); if(r===0){ io.out(buf); return 0; }
  const ip=lxResolve(sh.net,sh.dv,a[1]); if(ip==null) return 2; io.out(padR(n2ip(ip),15)+" "+a[1]); return 0; } return g0.apply(this,arguments); }); })();
/* Amazon Linux の Apache は (Amazon Linux) と名乗る */
(function(){ const h0=SV_HTTP.httpd; SV_HTTP.httpd=function(net,dv){ const r=h0.apply(this,arguments); if(r&&dv&&dv.lx&&lxOf(dv).distro==="al2023"){ const fx=function(s){ return typeof s==="string"?s.replace("Apache/2.4.57 (Rocky Linux)","Apache/2.4.62 (Amazon Linux)"):s; }; r.server=fx(r.server); if(Array.isArray(r.body)) r.body=r.body.map(fx); } return r; }; })();
(function(){ const a0=LX_CMDS.httpd; if(!a0) return; lxCmd("httpd",function(sh,a,io){ if(sh.L&&sh.L.distro==="al2023"&&(a[0]==="-v"||a[0]==="-V")){ io.out(["Server version: Apache/2.4.62 (Amazon Linux)","Server built:   Jul 23 2024 00:00:00"]); return 0; } return a0.apply(this,arguments); }); })();

/* user data of instances made while a template was being built (or interrupted by a reload) runs once the network is live */
function axUdKick(net){ (net&&net.data.devs||[]).forEach(function(d){ if(d.ec2&&d.ec2.ud&&!d.ec2.udDone&&(d.ec2.udPending||d.ec2.udBusy)&&axInstState(d)==="running"){ d.ec2.udBusy=false; axRunUserData(net,d.id); } }); }
/* a public IP (auto-assigned or Elastic IP) belongs to the instance behind the ENI — curl / HTTP to it reaches that server */
function axPubOwnerDev(net,ipn){ const ip=typeof ipn==="number"?n2ip(ipn):String(ipn); let hit=null; axVpcs(net).some(function(v){ return Object.keys(v.aws.enis).some(function(p){ const E=v.aws.enis[p]; if(E.pub!==ip&&E.eip!==ip) return false; const l=net.linkAt(v.id,p); if(!l) return false; const o=(l.a.d===v.id&&l.a.i===p)?l.b:l.a; const d=net.dev(o.d); if(d&&d.lx){ hit=d; return true; } return false; }); }); return hit; }
(function(){ const o0=svOwnerOfIp; svOwnerOfIp=function(net,ip,from){ const r=o0.apply(this,arguments); if(r) return r; try{ const d=axPubOwnerDev(net,ip); if(d) return d; }catch(e){} return r; }; })();
