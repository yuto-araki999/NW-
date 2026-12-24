/* =====================================================================
   Sandbox V20 — セキュリティ事故の一次対応（お題 228・229）
   ・事故の役（irActors）：PC やサーバーに付けた「感染・攻撃のふるまい」が、ふつうの通信の道（net.flow）で動く。
     beacon（決まった間隔で外の C2 に接続）・scan（社内のアドレスとポートを順に）・brute（SSH のパスワード総当たり）。
     ACL の matches・ACL の log（%SEC-6-IPACCESSLOGP）・NetFlow・ARP・MAC アドレステーブルに、本物の通信と同じように残る。
     ポートを隔離 VLAN に移す・shutdown・電源を切る・ACL で止める、で止まる。
   ・login block-for 秒 attempts 回 within 秒・login quiet-mode access-class ACL・login delay 秒・show login。
     Quiet Mode の間は、quiet-mode access-class で許していない相手からの SSH・telnet を断る（TCP RST）。
     %SEC_LOGIN-1-QUIET_MODE_ON / %SEC_LOGIN-5-QUIET_MODE_OFF。
   表示は Cisco の技術資料（Login Enhancements、226645 Resolve Intermittent SSH Access Failure）と実機の出力例（ipSpace ほか）に合わせる。
   Quiet Mode のときの show login の行は確かめられなかったので（シミュレータ）の注記にする。
   ===================================================================== */
function irOf(dv){ return dv&&Array.isArray(dv.ir)?dv.ir:null; }
/* 役を付ける（テンプレートから） */
Net.prototype.irAdd=function(id,o){ const dv=this.dev(id); if(!dv) return; dv.ir=dv.ir||[]; const a=Object.assign({next:Date.now()+(o.first!=null?o.first*1000:3000),n:0},o); dv.ir.push(a); return a; };
function irJit(a){ return 1+((h32(String(a.k)+(a.n||0))%200)-100)/1000; }
Net.prototype.irRun=function(id,a){ const net=this, dv=this.dev(id); if(!dv||dv.off) return; a.n=(a.n||0)+1;
  if(a.k==="beacon"){ const ip=ip2n(a.dst); (a.ports||[443]).forEach(function(p){ try{ net.flow(id,ip,p,true); }catch(e){} }); }
  else if(a.k==="scan"){ const m=/^([\d.]+)\/(\d+)$/.exec(a.net||""); if(!m) return; const base=band(ip2n(m[1]),len2mask(+m[2])), hosts=a.hosts||[1,10,11,12,20], ports=a.ports||[22,80,445,3389];
    const per=a.per||4; for(let k=0;k<per;k++){ const i=(a.cur||0)%(hosts.length*ports.length); a.cur=i+1; const h=base+hosts[Math.floor(i/ports.length)], p=ports[i%ports.length]; try{ net.flow(id,h,p,true); }catch(e){} } }
  else if(a.k==="brute"){ const ip=ip2n(a.dst), port=a.port||22; let f; try{ f=net.flow(id,ip,port,true); }catch(e){ return; }
    if(!f||!f.ok||!f.end) return; const users=a.users||["admin"], u=users[(a.n-1)%users.length], src=f.seenSrc!=null?n2ip(f.seenSrc):"";
    if(net.loginEvt) net.loginEvt(f.end,false,u,src,port===22?"ssh":"telnet"); }
};
function irTick(net){ if(!net||!net.data) return; const now=Date.now();
  net.data.devs.forEach(function(dv){ const A=irOf(dv); if(A&&!dv.off) A.forEach(function(a){ if(a.stop) return; if(a.next==null) a.next=now; if(now<a.next) return; a.next=now+Math.round((a.every||60)*1000*irJit(a)); try{ net.irRun(dv.id,a); }catch(e){} }); });
  net.data.devs.forEach(function(dv){ if(isHost(dv.type)) return; const rt=net.r(dv.id), B=rt.lb; if(B&&B.quiet&&now>=B.quiet){ B.quiet=0; B.fails=[]; net.log(dv.id,"%SEC_LOGIN-5-QUIET_MODE_OFF: Quiet Mode is OFF, because block period timed out at "+irAt(dv.cfg),50); } }); }

/* ---------- login block-for・quiet-mode ---------- */
function irAt(c){ const nw=devNow(c); return p2(nw.getUTCHours())+":"+p2(nw.getUTCMinutes())+":"+p2(nw.getUTCSeconds())+" "+(c.tz?c.tz.name:"UTC")+" "+DOW[nw.getUTCDay()]+" "+MON[nw.getUTCMonth()]+" "+nw.getUTCDate()+" "+nw.getUTCFullYear(); }
def("G","login block-for <n:1-65535~Quiet_mode_period_in_seconds> attempts <n:1-65535~Number_of_failed_attempts> within <n:1-65535~Watch_period_in_seconds>",function(s,a){ s.c.loginBlk={secs:a[0],tries:a[1],within:a[2]}; s.cfgChanged(); },{types:MTYPES});
def("G","no login block-for",function(s){ delete s.c.loginBlk; const B=s.net.r(s.id).lb; if(B){ B.quiet=0; B.fails=[]; } s.cfgChanged(); },{types:MTYPES});
def("G","login quiet-mode access-class <word~Access_list_name_or_number>",function(s,a,neg){ if(neg) delete s.c.loginQacl; else s.c.loginQacl=a[0]; s.cfgChanged(); },{neg:true,types:MTYPES});
def("G","login delay <n:1-10~Seconds_between_login_attempts>",function(s,a,neg){ if(neg) delete s.c.loginDelay; else s.c.loginDelay=a[0]; s.cfgChanged(); },{neg:true,types:MTYPES});
(function(){ const f0=cfgPreIf2; cfgPreIf2=function(c,L){ const n0=L.length; f0(c,L); const X=[]; if(c.loginBlk) X.push("login block-for "+c.loginBlk.secs+" attempts "+c.loginBlk.tries+" within "+c.loginBlk.within);
    if(c.loginDelay) X.push("login delay "+c.loginDelay); if(c.loginQacl) X.push("login quiet-mode access-class "+c.loginQacl); if(!X.length) return;
    let i=-1; for(let k=n0;k<L.length;k++){ if(/^login on-(failure|success) log$/.test(L[k])){ i=k; break; } }
    if(i>=0) L.splice.apply(L,[i,0].concat(X)); else { L.push.apply(L,X); L.push("!"); } }; })();
Net.prototype.irQaclOk=function(d,src){ const c=this.dev(d).cfg; if(!c.loginQacl) return false; const r=this.aclEval(d,c.loginQacl,{proto:"tcp",src:typeof src==="string"?ip2n(src):src,dst:0,dport:22},0); return !!r.permit&&!r.none; };
Net.prototype.irQuiet=function(d){ const B=this.r(d).lb; return !!(B&&B.quiet&&Date.now()<B.quiet); };
/* 失敗を数える（ログの設定がなくても数える）。quiet-mode access-class で許した相手は数えない */
(function(){ const e0=Net.prototype.loginEvt; Net.prototype.loginEvt=function(d,ok,user,from,proto){ const r=e0.apply(this,arguments); const dv=this.dev(d), c=dv&&dv.cfg;
  if(ok||!c||!c.loginBlk||isHost(dv.type)) return r; if(from&&this.irQaclOk(d,from)) return r;
  const rt=this.r(d), B=rt.lb||(rt.lb={fails:[],quiet:0}), now=Date.now(), W=c.loginBlk.within*1000; if(B.quiet&&now<B.quiet) return r;
  B.fails=B.fails.filter(function(t){ return now-t<W; }); B.fails.push(now);
  if(B.fails.length>=c.loginBlk.tries){ const left=Math.max(0,Math.round((W-(now-B.fails[0]))/1000)); B.quiet=now+c.loginBlk.secs*1000; B.on=now; B.fails=[];
    this.log(d,"%SEC_LOGIN-1-QUIET_MODE_ON: Still timeleft for watching failures is "+left+" secs, [user: "+(user||"")+"] [Source: "+(from||"0.0.0.0")+"] [localport: "+(proto==="ssh"?22:23)+"] [Reason: Login Authentication Failed] [ACL: "+(c.loginQacl||"sl_def_acl")+"] at "+irAt(c),10); }
  return r; }; })();
/* Quiet Mode の間は、許していない相手からの SSH・telnet に RST（断る） */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d);
  if(dv&&!isHost(dv.type)&&!dv.lx&&(port===22||port===23)&&this.irQuiet(d)&&!this.irQaclOk(d,fromIp)) return "refused"; return l0.apply(this,arguments); }; })();
def("U P","show login",function(s){ const c=s.c, B=s.net.r(s.id).lb, L=[];
  if(!c.loginBlk) return ["% （シミュレータ）login block-for が設定されていません（ログインの失敗を見張っていません）"];
  L.push("A "+(c.loginDelay?"":"default ")+"login delay of "+(c.loginDelay||1)+" seconds is applied.");
  L.push(c.loginQacl?"% （シミュレータ）Quiet-Mode のあいだも入れる相手：access-list "+c.loginQacl:"No Quiet-Mode access list has been configured.");
  L.push("","Router enabled to watch for login Attacks.","If more than "+c.loginBlk.tries+" login failures occur in "+c.loginBlk.within+" seconds or less,","logins will be disabled for "+c.loginBlk.secs+" seconds.","");
  const now=Date.now();
  if(B&&B.quiet&&now<B.quiet){ L.push("% （シミュレータ）いまは Quiet-Mode（SSH・telnet のログインを止めている）です。あと "+Math.ceil((B.quiet-now)/1000)+" 秒"); return L; }
  L.push("Router presently in Normal-Mode.");
  if(B&&B.fails&&B.fails.length){ const W=c.loginBlk.within*1000, f=B.fails.filter(function(t){ return now-t<W; }); if(f.length) L.push("Current Watch Window remaining time "+Math.max(0,Math.round((W-(now-f[0]))/1000))+" seconds."); }
  return L; },{types:MTYPES});
/* show users：いまこの機器に入っているセッション（コンソールと vty）。* が自分 */
def("U P","show users",function(s){ const L=["    Line       User       Host(s)              Idle       Location"], seen=[], vt=[];
  const roots=(typeof App!=="undefined"&&App&&App.S)?Object.keys(App.S).map(function(k){ return App.S[k]; }):[];
  let con=!s.vty;
  roots.concat([s]).forEach(function(r){ let x=r, g=0; while(x&&g++<8){ if(x.id===s.id&&seen.indexOf(x)<0){ seen.push(x); if(x.vty) vt.push(x); else con=true; } x=x.remote; } });
  const row=function(me,ln,user,loc){ L.push((me?"*":" ")+padR(ln,14)+padR(user,11)+padR("idle",21)+"00:00:00"+(loc?" "+loc:"")); };
  if(con) row(!s.vty,"  0 con 0","",""); vt.forEach(function(x,k){ row(x===s,padL(String(2+k),3)+" vty "+k,x.aaaUser||"",x.srcAddr||x.addr||""); });
  L.push("","  Interface    User               Mode         Idle     Peer Address",""); return L; },{types:MTYPES});
