/* =====================================================================
   Phase 52: Azure — VM（Ubuntu 24.04 の Azure イメージ）とインターネット側のサービス
   apt は azure.archive.ubuntu.com へ届くかを確かめる（プライベート サブネットでは失敗する）。
   ifconfig.me は送信元のアドレスを返す。az vm run-command・Bastion の接続の土台。
   ===================================================================== */
if(typeof LX_PKG!=="undefined"&&!LX_PKG["azure-cli"]) LX_PKG["azure-cli"]={v:"2.79.0-1.el9",r:"azure-cli",sum:"Microsoft Azure Command-Line Tools"};
var AZ_NET={"azure.archive.ubuntu.com":"20.43.161.20","ifconfig.me":"34.160.111.145","www.ubuntu.com":"185.125.190.21"};
function azNetIp(ip){ const s=typeof ip==="number"?n2ip(ip):ip; return Object.keys(AZ_NET).filter(function(h){ return AZ_NET[h]===s; })[0]||null; }
(function(){ if(typeof AX_NETNAMES!=="undefined") Object.keys(AZ_NET).forEach(function(h){ AX_NETNAMES[h+"."]=AZ_NET[h]; }); })();
(function(){ const o0=Net.prototype.owns; Net.prototype.owns=function(d,ip,vrf){ const dv=this.dev(d); if(dv&&dv.inet&&!vrf&&azNetIp(ip)) return true; return o0.apply(this,arguments); };
  const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(dv&&dv.inet&&(port===80||port===443)&&this._azDst&&azNetIp(this._azDst)) return "ok"; return l0.apply(this,arguments); };
  const f0=Net.prototype.flow; Net.prototype.flow=function(src,dst,dport,learn,srcIp){ const k=this._azDst; this._azDst=dst; this._azFwDeny=null; this._azFwProxy=null; try{ return f0.apply(this,arguments); } finally{ this._azDst=k; } }; })();
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments);
  if(r&&r.ok&&r.generic){ const dst=r.dst!=null?r.dst:(ip2n(String(q.host))!=null?ip2n(String(q.host)):(from&&from.lx?lxResolve(net,from,q.host):null)); const h=azNetIp(dst);
    if(h==="ifconfig.me") return Object.assign({},r,{generic:false,dst:dst,code:200,body:[n2ip(r.f&&r.f.seenSrc!=null?r.f.seenSrc:0)],server:"Google Frontend",ctype:"text/plain; charset=utf-8"});
    if(h==="azure.archive.ubuntu.com") return Object.assign({},r,{generic:false,dst:dst,code:200,body:["<!DOCTYPE HTML PUBLIC \"-//W3C//DTD HTML 3.2 Final//EN\">","<html><head><title>Index of /ubuntu</title></head><body><h1>Index of /ubuntu</h1></body></html>"],server:"Apache/2.4.29 (Ubuntu)",ctype:"text/html;charset=UTF-8"});
    if(h) return Object.assign({},r,{generic:false,dst:dst,code:200,body:["<html><body>"+h+"</body></html>"],server:"nginx",ctype:"text/html"}); }
  return r; }; })();

/* ---------- apt：ミラーに届くか ---------- */
function azAptReach(net,dv){ const host="azure.archive.ubuntu.com", ip=lxResolve(net,dv,host); if(ip==null) return {ok:false,why:"resolve",host:host};
  net.recompute(); const f=net.flow(dv.id,ip,80,true); return {ok:f.ok,ip:ip,host:host,f:f,why:f.ok?null:f.why}; }
function azAptFail(R,sub,names){ const ip=R.ip!=null?n2ip(R.ip):"", why=R.why==="resolve"?"Temporary failure resolving 'azure.archive.ubuntu.com'":"Could not connect to azure.archive.ubuntu.com:80 ("+ip+"), connection timed out";
  if(sub==="update"){ const L=[]; ["noble","noble-updates","noble-backports","noble-security"].forEach(function(s,i){ L.push((R.why==="resolve"?"Ign:":"Err:")+(i+1)+" http://azure.archive.ubuntu.com/ubuntu "+s+" InRelease"); L.push("  "+why); });
    return {out:L.concat(["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done","All packages are up to date."]),err:["W: Failed to fetch http://azure.archive.ubuntu.com/ubuntu/dists/noble/InRelease  "+why,"W: Failed to fetch http://azure.archive.ubuntu.com/ubuntu/dists/noble-updates/InRelease  "+why,"W: Some index files failed to download. They have been ignored, or old ones used instead."],rc:0}; }
  return {out:["Reading package lists... Done","Building dependency tree... Done","Reading state information... Done"],err:(names||[]).map(function(n,i){ return "Err:"+(i+1)+" http://azure.archive.ubuntu.com/ubuntu noble-updates/main amd64 "+n+" amd64 "+((typeof UBU_PKG!=="undefined"&&UBU_PKG[n])?UBU_PKG[n].v:"")+"\n  "+why; }).concat(["E: Failed to fetch http://azure.archive.ubuntu.com/ubuntu/pool/main/"+String((names||["x"])[0]).charAt(0)+"/"+(names||["x"])[0]+"/  "+why,"E: Unable to fetch some archives, maybe run apt-get update or try with --fix-missing?"]),rc:100}; }
(function(){ const a0=LX_CMDS.apt, g0=LX_CMDS["apt-get"]; const wrap=function(orig){ return function(sh,a,io,nm){ const L=sh.L; if(!L||!L.azure||L.distro!=="ubuntu") return orig.apply(this,arguments);
    const w=a.filter(function(x){ return !/^-/.test(x); }), sub=w[0], names=w.slice(1);
    if(svEff(sh)!=="root"||!/^(update|install|reinstall|upgrade|full-upgrade)$/.test(sub||"")) return orig.apply(this,arguments);
    const todo=sub==="install"||sub==="reinstall"?names.filter(function(n){ return (L.ubuPkgs||[]).indexOf(n)<0; }):[];
    if((sub==="install"||sub==="reinstall")&&!todo.length) return orig.apply(this,arguments);
    const R=azAptReach(sh.net,sh.dv);
    /* apt-get update は「Reading package lists... Done」で終わる（apt update だけが「All packages are up to date.」まで出す） */
    const cut=function(arr){ if(nm!=="apt-get"||sub!=="update") return arr; return arr.filter(function(s){ return !/^(Building dependency tree\.\.\. Done|Reading state information\.\.\. Done|All packages are up to date\.|\d+ packages? can be upgraded\..*)$/.test(String(s)); }); };
    if(!R.ok){ const F=azAptFail(R,sub,todo); return lxSleep(sh,sub==="update"?2500:1500).then(function(){ io.out(cut(F.out)); if(F.err.length) io.err(F.err); return F.rc; }); }
    const io2=Object.create(io); io2.out=function(x){ const map=function(s){ return String(s).replace(/http:\/\/(archive|security)\.ubuntu\.com\/ubuntu/g,"http://azure.archive.ubuntu.com/ubuntu"); }; return io.out(Array.isArray(x)?cut(x.map(map)):cut([map(x)]).join("\n")); };
    return orig.call(this,sh,a,io2,nm); }; };
  if(a0) lxCmd("apt",wrap(a0)); if(g0) lxCmd("apt-get",wrap(g0)); })();
(function(){ const u0=LX_CMDS.uname; if(!u0) return; lxCmd("uname",function(sh,a,io){ if(!sh.L||!sh.L.azure) return u0.apply(this,arguments); const k=LX_OS.kernel; LX_OS.kernel="6.8.0-1017-azure"; try{ return u0.apply(this,arguments); } finally{ LX_OS.kernel=k; } }); })();

/* ---------- スクリプトを root で流す（run-command・カスタム データ） ---------- */
function azRunScript(net,devId,script){ return new Promise(function(res){ const d=net.dev(devId); if(!d||!d.lx){ res({rc:1,out:"",err:"VM がありません"}); return; } const L=lxOf(d), dir="/var/lib/waagent/run-command/download/"+(azSeq(net)%1000);
    let p=""; dir.split("/").filter(Boolean).forEach(function(seg){ p+="/"+seg; if(L.dirs.indexOf(p)<0) L.dirs.push(p); });
    L.fs[dir+"/script.sh"]=String(script).replace(/\r\n/g,"\n")+"\n"; const sh=new LxShell(net,d.id,{remote:true}); sh.silent=true; sh.noHist=true; sh.cwd=dir; delete L.fs[dir+"/stdout"]; delete L.fs[dir+"/stderr"];
    try{ sh.submit("bash "+dir+"/script.sh > "+dir+"/stdout 2> "+dir+"/stderr"); }catch(e){ res({rc:255,out:"",err:String(e)}); return; }
    let g=0; const t=function(){ if(!sh.busy||g++>12000){ res({rc:sh.code!=null?+sh.code:0,out:L.fs[dir+"/stdout"]||"",err:L.fs[dir+"/stderr"]||""}); return; } setTimeout(t,10); }; setTimeout(t,10); }); }
function azRunCustomData(net,devId){ const d=net.dev(devId), vm=azVmOfDev(net,d); if(!vm||!vm.p.custom) return; let live=false; try{ live=!!App&&App.net===net; }catch(e){} if(!live){ vm.p.customPending=true; return; } delete vm.p.customPending;
  const ud=String(vm.p.custom), L=lxOf(d); L.fs["/var/log/cloud-init-output.log"]="Cloud-init v. 24.3.1-0ubuntu0~24.04.2 running 'modules:final' at "+new Date().toUTCString()+". Up 12.41 seconds.\n";
  let script=ud; if(/^#cloud-config/.test(ud)){ const pk=[]; let inPk=false, cmds=[], inRun=false; ud.split("\n").forEach(function(l){ if(/^packages:/.test(l)){ inPk=true; inRun=false; return; } if(/^runcmd:/.test(l)){ inRun=true; inPk=false; return; } if(/^\S/.test(l)){ inPk=false; inRun=false; return; } const m=/^\s*-\s*(.+)$/.exec(l); if(!m) return; if(inPk) pk.push(m[1].trim()); if(inRun) cmds.push(m[1].trim().replace(/^\[|\]$/g,"").replace(/^["']|["']$/g,"")); });
    script=(pk.length?"apt-get update\napt-get install -y "+pk.join(" ")+"\n":"")+cmds.join("\n")+"\n"; }
  azRunScript(net,devId,script).then(function(r){ L.fs["/var/log/cloud-init-output.log"]+=r.out+r.err+"Cloud-init v. 24.3.1-0ubuntu0~24.04.2 finished at "+new Date().toUTCString()+". Datasource DataSourceAzure [seed=/dev/sr0].  Up 58.12 seconds\n"; vm.p.customDone=true; if(typeof scheduleUpdate==="function") try{ scheduleUpdate(); }catch(e){} }); }

/* ---------- Bastion で接続できるか ---------- */
function azBastionCheck(net,vm,user,pw,keyText){ const B=azBastionFor(net,vm); if(!B) return {err:"この VM の仮想ネットワークに Bastion がありません。「Bastion をデプロイする」（Developer）を選んでください。"};
  const d=azVmDev(net,vm); if(!d||d.off||vm.p.power!=="running") return {err:"VM が実行中ではありません。"};
  const N=azRes(net,vm.p.nics[0]); const p={proto:"tcp",src:ip2n(AZ.dnsIp),dst:ip2n(N.p.ip),sport:51000+(azSeq(net)%9000),dport:22}; const c=azNsgCheck(net,N,"Inbound",p);
  if(!c.ok) return {err:"VM に接続できませんでした（タイムアウト）。ネットワーク セキュリティ グループでポート 22 の受信が拒否されています（"+azRuleTxt(c.x)+"）。※このシミュレーターでは、Bastion（Developer）からの接続の送信元を 168.63.129.16（VirtualNetwork タグに含まれる Azure の仮想 IP）として扱います。"};
  const L=lxOf(d); if(!lxUp(d,"sshd")) return {err:"VM のポート 22 に接続できませんでした（接続を拒否されました）。"};
  const U=svOf(L).users[user]; if(!U) return {err:"認証に失敗しました。ユーザー名またはパスワードが正しくありません。"};
  if(pw!=null){ if(!U.pw||U.pw!==pw) return {err:"認証に失敗しました。ユーザー名またはパスワードが正しくありません。"}; if(/PasswordAuthentication\s+no/i.test(L.fs["/etc/ssh/sshd_config.d/50-cloudimg-settings.conf"]||"")) return {err:"認証に失敗しました。この VM はパスワード認証が無効です（SSH キーで接続してください）。"}; }
  else { const ak=L.fs[(U.home||"/home/"+user)+"/.ssh/authorized_keys"]||""; if(!keyText||ak.indexOf(String(keyText).trim().split(/\s+/)[1]||"@@")<0) return {err:"認証に失敗しました。SSH 秘密キーが一致しません。"}; }
  return {ok:true,B:B,d:d,U:U}; }
function azMotd(vm,d){ const L=lxOf(d), now=new Date(); return ["Welcome to Ubuntu 24.04.1 LTS (GNU/Linux 6.8.0-1017-azure x86_64)",""," * Documentation:  https://help.ubuntu.com"," * Management:     https://landscape.canonical.com"," * Support:        https://ubuntu.com/pro","",
  " System information as of "+now.toUTCString().replace(/^\w+, /,"").replace(/ GMT$/," UTC"),"","  System load:  0.08              Processes:             118","  Usage of /:   6.1% of 28.89GB   Users logged in:       0","  Memory usage: "+(20+h32(vm.id)%20)+"%               IPv4 address for eth0: "+(d.cfg.ip||""),"  Swap usage:   0%","",
  "Expanded Security Maintenance for Applications is not enabled.","","0 updates can be applied immediately.",""]; }
/* curl：Azure の公開 IP（VM・LB・ファイアウォール）・ストレージ・インターネットのサービスは新しい curl で扱う */
function azCurlIp(net,v){ if(v==null) return false; if(azNetIp(v)||azPipByIp(net,v)) return true; if(typeof azStIps==="function"&&azStIps().indexOf(n2ip(v))>=0) return true; const N=azNicByIp(net,v); return !!(N&&N.p.kind==="pe"); }
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host,port,path,tls){ try{ const v=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(azCurlIp(net,v)) return true; if(dv.azvm&&v!=null&&(port===80||port===443)&&azAll(net,"fw").length) return true; }catch(e){} return m0.apply(this,arguments); }; })();
/* ssh -p（ロード バランサーの受信 NAT 規則 50001 → 22 など） */
(function(){ const s0=LX_CMDS.ssh; lxCmd("ssh",function(sh,a,io,nm){ const i=a.indexOf("-p"); if(i<0||!a[i+1]||+a[i+1]===22) return s0.apply(this,arguments);
  const port=+a[i+1]; if(!(port>0&&port<65536)){ io.err("Bad port '"+a[i+1]+"'"); return 255; } const b=a.slice(0,i).concat(a.slice(i+2)), net=sh.net, f0=net.flow;
  net.flow=function(src,dst,dport){ const args=Array.prototype.slice.call(arguments); if(dport===22) args[2]=port; return f0.apply(this,args); };
  const io2=Object.create(io); io2.err=function(x){ const m=function(s){ return String(s).replace(/ port 22: /," port "+port+": "); }; return io.err(Array.isArray(x)?x.map(m):m(x)); };
  let r; try{ r=s0.call(this,sh,b,io2,nm); } finally{ net.flow=f0; } return r; }); })();
