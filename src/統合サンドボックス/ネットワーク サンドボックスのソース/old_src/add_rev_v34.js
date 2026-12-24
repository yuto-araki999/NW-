/* =====================================================================
   Sandbox V19 — 設定のレビューと安全な変更（IOS・IOS XE のルーター・スイッチ）
   copy running-config|startup-config flash:名前（作業前の控え）・dir/more/delete flash:（Catalyst 9000 以外）・copy flash:名前 running-config
   show archive config differences [ファイル1 [ファイル2]]（!Contextual Config Diffs:、+ は 2 つめにだけある行、- は 1 つめにだけある行）
   configure replace ファイル [list] [force]（いまの設定を、そのファイルの内容に置きかえる）
   reload in [hh:]mm [理由]・reload cancel・show reload（指定の時間がたつと保存した設定で起動しなおす。作業の保険）
   表示は Cisco のコマンドリファレンスと実機の出力例（ipSpace・コミュニティ）に合わせた。
   ===================================================================== */
function rvDev(dv){ return !!dv&&!dv.lx&&(dv.type==="router"||dv.type==="switch"||dv.type==="l3switch"); }
function rvC9k(dv){ return typeof xeDev==="function"&&xeDev(dv); }
function rvFlash(dv){ return dv.flash||(dv.flash={}); }
/* ファイルの指定：system:running-config・nvram:startup-config・flash:名前（bootflash:・flash-N: も flash: とみなす） */
function rvRef(p){ const t=String(p||"").trim(); let m;
  if(/^system:\/?running-config$/i.test(t)) return {k:"run",shown:"system:running-config"};
  if(/^nvram:\/?startup-config$/i.test(t)) return {k:"start",shown:"nvram:startup-config"};
  if((m=/^(flash|bootflash)(?:-\d+)?:\/?(.*)$/i.exec(t))) return {k:"file",name:m[2],shown:"flash:"+m[2]};
  return null; }
function rvCfgLines(net,dv,c){ return runningConfig(net,dv,c,false); }
function rvTextOf(net,dv,R){ if(R.k==="run") return rvCfgLines(net,dv,dv.cfg).join("\n")+"\n";
  if(R.k==="start") return dv.start?rvCfgLines(net,dv,dv.start).join("\n")+"\n":null;
  const f=rvFlash(dv)[R.name]; return f?String(f.text):null; }
function rvOpenErr(R,raw){ return R&&R.k==="start"?"%Error opening nvram:startup-config (No such file or directory)":"%Error opening "+(R?R.shown:raw)+" (No such file or directory)"; }

/* ---------- 文脈つきの差分（IOS の Contextual Config Diffs と同じ見せ方） ---------- */
function rvBlocks(text){ const B=[], idx={}; let cur=null;
  String(text).split(/\r?\n/).forEach(function(l){ const r=l.replace(/\s+$/,"");
    if(!r.trim()||/^\s*!/.test(r)||/^(Building configuration|Current configuration|end$)/.test(r.trim())) return;
    if(/^\S/.test(r)){ let k=r, n=2; while(idx[k]) k=r+"\u0000"+(n++); cur={k:k,line:r,ch:[]}; idx[k]=cur; B.push(cur); }
    else if(cur) cur.ch.push(" "+r.trim()); else { cur={k:r,line:r.trim(),ch:[]}; idx[cur.k]=cur; B.push(cur); } });
  return {B:B,idx:idx}; }
function rvDiff(t1,t2){ const A=rvBlocks(t1), Bb=rvBlocks(t2), add=[], del=[];
  Bb.B.forEach(function(b){ const a=A.idx[b.k]; if(!a){ add.push("+"+b.line); b.ch.forEach(function(c){ add.push(" +"+c.trim()); }); return; }
    const miss=b.ch.filter(function(c){ return a.ch.indexOf(c)<0; }); if(miss.length){ add.push(b.line); miss.forEach(function(c){ add.push(" +"+c.trim()); }); } });
  A.B.forEach(function(a){ const b=Bb.idx[a.k]; if(!b){ del.push("-"+a.line); a.ch.forEach(function(c){ del.push(" -"+c.trim()); }); return; }
    const miss=a.ch.filter(function(c){ return b.ch.indexOf(c)<0; }); if(miss.length){ del.push(a.line); miss.forEach(function(c){ del.push(" -"+c.trim()); }); } });
  /* 順番に意味がある行（ACL）：同じ行どうしの順番が変わったら、最後に「re-ordered」の注記（IOS の書き方。どの行を出すかは近い形） */
  const ro=[]; Bb.B.forEach(function(b){ const a=A.idx[b.k]; if(!a||!/^(ip|ipv6) access-list /.test(b.line)) return;
    const x=a.ch.filter(function(c){ return b.ch.indexOf(c)>=0; }), y=b.ch.filter(function(c){ return a.ch.indexOf(c)>=0; });
    if(x.join("\n")===y.join("\n")) return;
    const n=x.length, m=y.length, T=[]; for(let i=0;i<=n;i++){ T.push(new Array(m+1).fill(0)); }
    for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--) T[i][j]=x[i]===y[j]?T[i+1][j+1]+1:Math.max(T[i+1][j],T[i][j+1]);
    const keep={}; let i=0, j=0; while(i<n&&j<m){ if(x[i]===y[j]){ keep[j]=1; i++; j++; } else if(T[i+1][j]>=T[i][j+1]) i++; else j++; }
    ro.push("!"+b.line); y.forEach(function(c,k){ if(!keep[k]) ro.push("! "+c.trim()); }); });
  return {add:add,del:del,ro:ro}; }
function rvShowDiff(s,a1,a2){ const net=s.net, dv=s.dv;
  let R1, R2; if(a1==null){ R1={k:"run",shown:"system:running-config"}; R2={k:"start",shown:"nvram:startup-config"}; }
  else if(a2==null){ R1={k:"run",shown:"system:running-config"}; R2=rvRef(a1); if(!R2) return ["% （シミュレータ）ファイルは system:running-config・nvram:startup-config・flash:名前 のどれかで書きます（running-config だけでは受け付けません）"]; }
  else { R1=rvRef(a1); R2=rvRef(a2); if(!R1||!R2) return ["% （シミュレータ）ファイルは system:running-config・nvram:startup-config・flash:名前 のどれかで書きます（running-config だけでは受け付けません）"]; }
  const t1=rvTextOf(net,dv,R1); if(t1==null) return [rvOpenErr(R1,a1)]; const t2=rvTextOf(net,dv,R2); if(t2==null) return [rvOpenErr(R2,a2)];
  const D=rvDiff(t1,t2), L=["!Contextual Config Diffs:"]; if(!D.add.length&&!D.del.length&&!D.ro.length) L.push("!No changes were found"); else L.push.apply(L,D.add.concat(D.del));
  if(D.ro.length) L.push("!","!The following order-dependent line(s) were re-ordered"); L.push.apply(L,D.ro); return L; }

/* ---------- flash の控え（Catalyst 9000 以外はここで dir・more・delete） ---------- */
const RV_T0=Date.UTC(2025,3,2,1,20,0);
function rvSysFiles(net,dv){ const c=dv.start?runningConfig(net,dv,dv.start,false).join("\n").length:0;
  if(dv.type==="switch") return [{name:"c2960-lanbasek9-mz.150-2.SE4.bin",sz:11833856,t:RV_T0},{name:"vlan.dat",sz:916+Object.keys(dv.vlans||{}).length*192,t:RV_T0+86400000},{name:"config.text",sz:c||1915,t:RV_T0+90000000},{name:"private-config.text",sz:5,t:RV_T0+90000000},{name:"multiple-fs",sz:2072,t:RV_T0+90000000}];
  if(dv.type==="l3switch") return [{name:"vlan.dat",sz:916+Object.keys(dv.vlans||{}).length*192,t:RV_T0+86400000}];
  return []; }
function rvTotal(dv){ return dv.type==="switch"?64016384:dv.type==="l3switch"?122185728:2142715904; }
function rvDirTime(dv,t){ const tz=dv.cfg.tz, off=tz?(tz.h*60+(tz.h<0?-tz.m:tz.m))*60000:0, d=new Date(t+off), o=Math.abs(off/60000);
  return MON[d.getUTCMonth()]+" "+padL(d.getUTCDate(),2)+" "+d.getUTCFullYear()+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+(off<0?"-":"+")+p2(Math.floor(o/60))+":"+p2(o%60); }
function rvDir(s,pat){ const dv=s.dv, F=rvFlash(dv), rows=rvSysFiles(s.net,dv).concat(Object.keys(F).map(function(k){ return {name:k,sz:String(F[k].text||"").length,t:F[k].t||Date.now()}; }));
  let sel=rows; if(pat){ if(pat.indexOf("*")>=0){ const re=new RegExp("^"+pat.replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$"); sel=rows.filter(function(r){ return re.test(r.name); }); } else { sel=rows.filter(function(r){ return r.name===pat; }); if(!sel.length) return ["%Error opening flash:/"+pat+" (No such file or directory)"]; } }
  const used=rows.reduce(function(a,r){ return a+r.sz; },0), L=["Directory of flash:/",""];
  sel.forEach(function(r,i){ L.push(padL(String(2+((h32(r.name)%900)+i)),6)+"  -rwx"+padL(r.sz,12)+"  "+rvDirTime(dv,r.t)+"  "+r.name); });
  if(!sel.length) L.push("No files in directory");
  L.push("",rvTotal(dv)+" bytes total ("+(rvTotal(dv)-used-(dv.type==="router"?0:20961280))+" bytes free)"); return L; }
function rvCopyOut(s,which,dst){ const dv=s.dv, R=rvRef(dst), def=R&&R.name||(which==="start"?"startup-config":"running-config");
  if(which==="start"&&!dv.start) return ["%% Non-volatile configuration memory has not been set up"];
  s.ask("Destination filename ["+def+"]? ",function(x){ const name=(x.trim()||def).replace(/^\/+/,""); const text=rvCfgLines(s.net,dv,which==="start"?dv.start:dv.cfg).join("\n")+"\n";
    const go=function(){ rvFlash(dv)[name]={text:text,t:Date.now()}; if(which==="run") s.print("Building configuration..."); const secs=0.04+(text.length%97)/1000;
      s.print([text.length+" bytes copied in "+secs.toFixed(3)+" secs ("+Math.round(text.length/secs)+" bytes/sec)"]); };
    if(rvFlash(dv)[name]){ s.print("%Warning:There is a file already existing with this name"); s.ask("Do you want to over write? [confirm]",function(y){ if(/^n/i.test(y.trim())) return; go(); }); return; }
    go(); });
  return null; }
function rvCopyIn(s,src,into){ const dv=s.dv, R=rvRef(src), f=R&&R.k==="file"?rvFlash(dv)[R.name]:null; if(!f) return [rvOpenErr(R,src)];
  s.ask("Destination filename ["+(into==="start"?"startup-config":"running-config")+"]? ",function(){ const text=String(f.text);
    if(into==="start"){ const keep=dv.cfg; dv.cfg=newCfgDev(dv,DT[dv.type].host); rvKeep(keep,dv.cfg); applyCfgText(s.net,s.id,text); rvUnshut(dv,text); dv.start=clone(dv.cfg); dv.cfg=keep; s.print(["[OK]",text.length+" bytes copied in 0.0"+(40+text.length%50)+" secs"]); return; }
    applyCfgText(s.net,s.id,text); changed(s); s.net.recompute(); if(s.net.onChange) s.net.onChange(s.id);
    s.print(text.length+" bytes copied in 0.0"+(40+text.length%50)+" secs ("+Math.round(text.length/0.06)+" bytes/sec)"); });
  return null; }

/* ---------- 暗号化された行を読み戻す（控えのファイルや configure replace で入れるとき） ----------
   username … secret 5 <ハッシュ>・password 7 <文字>・password 0 <文字>、enable secret 5・enable password 7、line の password 7。
   type 7 は元に戻せる。type 5 は元に戻せないので、このシミュレーターが作ったハッシュを覚えておき、同じハッシュなら同じパスワードとみなす */
const RV_T5={};
(function(){ const t0=type5; type5=function(pw){ const h=t0(pw); RV_T5[h]=pw; return h; }; })();
function rvDec7(x){ const m=/^(\d\d)([0-9A-Fa-f]*)$/.exec(String(x||"")); if(!m||m[2].length%2) return null; const seed=+m[1]; let out="";
  for(let i=0;i<m[2].length/2;i++) out+=String.fromCharCode(parseInt(m[2].substr(i*2,2),16)^XLAT.charCodeAt((seed+i)%XLAT.length)); return out; }
function rvUn5(net,h){ if(RV_T5[h]!=null) return RV_T5[h];
  (net&&net.data&&net.data.devs||[]).forEach(function(dv){ [dv.cfg,dv.start].forEach(function(c){ if(!c) return; if(c.secret) type5(c.secret); Object.keys(c.users||{}).forEach(function(u){ if(c.users[u]&&c.users[u].pw) type5(c.users[u].pw); }); }); });
  return RV_T5[h]!=null?RV_T5[h]:"\u0000"+h; }
def("G","username <word~User_name> secret 5 <word~The_ENCRYPTED_user_secret>",function(s,a,neg){ userCmd(s,[a[0],rvUn5(s.net,a[1])],neg,1,"secret"); },{neg:true});
def("G","username <word> privilege <n:0-15> secret 5 <word>",function(s,a,neg){ userCmd(s,[a[0],a[1],rvUn5(s.net,a[2])],neg,a[1],"secret"); },{neg:true});
def("G","username <word> password 0 <word~The_UNENCRYPTED_(cleartext)_user_password>",function(s,a,neg){ userCmd(s,[a[0],a[1]],neg,1,"password"); },{neg:true});
def("G","username <word> password 7 <word~The_HIDDEN_user_password>",function(s,a,neg){ const p=rvDec7(a[1]); if(p==null) return ["% Invalid encrypted password: "+a[1]]; userCmd(s,[a[0],p],neg,1,"password"); },{neg:true});
def("G","username <word> privilege <n:0-15> password 0 <word>",function(s,a,neg){ userCmd(s,[a[0],a[1],a[2]],neg,a[1],"password"); },{neg:true});
def("G","username <word> privilege <n:0-15> password 7 <word>",function(s,a,neg){ const p=rvDec7(a[2]); if(p==null) return ["% Invalid encrypted password: "+a[2]]; userCmd(s,[a[0],a[1],p],neg,a[1],"password"); },{neg:true});
def("G","enable secret 5 <word~The_ENCRYPTED_'enable'_secret_string>",function(s,a){ s.c.secret=rvUn5(s.net,a[0]); changed(s); });
def("G","enable secret 0 <word~The_UNENCRYPTED_(cleartext)_'enable'_secret>",function(s,a){ s.c.secret=a[0]; changed(s); });
def("G","enable password 7 <word~The_HIDDEN_'enable'_password_string>",function(s,a){ const p=rvDec7(a[0]); if(p==null) return ["% Invalid encrypted password: "+a[0]]; s.c.enpw=p; changed(s); });
def("G","enable password 0 <word~The_UNENCRYPTED_(cleartext)_'enable'_password>",function(s,a){ s.c.enpw=a[0]; changed(s); });
def("L","password 7 <word~The_HIDDEN_line_password_string>",function(s,a){ const p=rvDec7(a[0]); if(p==null) return ["% Invalid encrypted password: "+a[0]]; LN(s).pw=p; s.cfgChanged(); });
def("L","password 0 <word~The_UNENCRYPTED_(cleartext)_line_password>",function(s,a){ LN(s).pw=a[0]; s.cfgChanged(); });
/* 文字の設定を空の設定に入れたとき：running-config に shutdown がないインターフェースは、上がっている（no shutdown） */
function rvUnshut(dv,text){ rvBlocks(text).B.forEach(function(b){ const m=/^interface (\S+)$/.exec(b.line); if(!m) return; const f=dv.cfg.ifs[m[1]]; if(f&&b.ch.indexOf(" shutdown")<0) f.shut=false; }); }

/* ---------- configure replace ---------- */
/* 設定の文字に出ないもの（RSA の鍵・ライセンス）は置きかえても残す */
function rvKeep(oldC,newC){ ["rsa","lic","rsaAt"].forEach(function(k){ if(oldC&&oldC[k]!=null&&newC[k]==null) newC[k]=clone(oldC[k]); }); }
function rvReplace(s,ref,o){ const net=s.net, dv=s.dv, R=rvRef(ref); if(!R||R.k==="run") return ["% （シミュレータ）置きかえに使うファイルは nvram:startup-config か flash:名前 です"];
  const text=rvTextOf(net,dv,R); if(text==null) return [rvOpenErr(R,ref)];
  const go=function(){ const cur=rvCfgLines(net,dv,dv.cfg).join("\n"), D=rvDiff(cur,text), keep=dv.cfg;
    if(R.k==="start") dv.cfg=clone(dv.start); else { dv.cfg=newCfgDev(dv,DT[dv.type].host); rvKeep(keep,dv.cfg); applyCfgText(net,s.id,text); rvUnshut(dv,text); }
    rvKeep(keep,dv.cfg); changed(s); net.recompute(); if(net.onChange) net.onChange(s.id);
    const L=[]; if(o.list){ L.push("!List of commands:");
      /* 消す行の打ち消し：「no X」は「X」、バナーは no banner motd、まるごと消せるブロック（ACL など）は親だけ。2 回同じ行は出さない */
      const neg=function(t){ t=t.trim(); return /^no\s+/.test(t)?t.replace(/^no\s+/,""):/^banner (\S+)/.test(t)?"no banner "+/^banner (\S+)/.exec(t)[1]:"no "+t; }, seen={}, put=function(x){ if(seen[x]) return; seen[x]=1; L.push(x); };
      let skip=false; D.del.forEach(function(l){ if(/^-/.test(l)){ skip=!/^-(interface|line|router|controller) /.test(l); put(neg(l.slice(1))); }
        else if(/^ -/.test(l)){ if(!skip) L.push(" "+neg(l.slice(2))); } else { skip=false; L.push(l); } });
      D.add.forEach(function(l){ if(/^\+/.test(l)) put(l.slice(1)); else if(/^ \+/.test(l)) L.push(" "+l.slice(2)); else L.push(l); }); L.push("end"); }
    L.push("","Total number of passes: 1","Rollback Done",""); s.print(L); net.log(s.id,"%SYS-5-CONFIG_I: Configured from "+R.shown+" by console",100); };
  if(o.force){ go(); return null; }
  s.print(["This will apply all necessary additions and deletions","to replace the current running configuration with the","contents of the specified configuration file, which is","assumed to be a complete configuration, not a partial"]);
  s.ask("configuration. Enter Y if you are sure you want to proceed. ? [no]: ",function(x){ if(!/^y/i.test(x.trim())) return; go(); });
  return null; }

/* ---------- reload in・reload cancel・show reload ---------- */
function rvBy(s){ return s.vty?(s.aaaUser?s.aaaUser+" on ":"")+"vty0 ("+(s.srcAddr||"")+")":"console"; }
function rvHM(ms){ let m=Math.max(0,Math.round(ms/60000)); const h=Math.floor(m/60); m%=60;
  return (h?h+" hour"+(h>1?"s":"")+(m?" and ":""):"")+(m||!h?m+" minute"+(m!==1?"s":""):""); }
function rvLeft(ms){ let sec=Math.max(0,Math.floor(ms/1000)); const h=Math.floor(sec/3600), m=Math.floor(sec/60)%60; sec%=60;
  const P=[]; if(h) P.push(h+" hour"+(h>1?"s":"")); if(m) P.push(m+" minute"+(m>1?"s":"")); if(sec||!P.length) P.push(sec+" second"+(sec!==1?"s":"")); return P.join(" and ").replace(/ and (?=.* and )/,", "); }
function rvClock(dv,t){ const tz=dv.cfg.tz, off=tz?(tz.h*60+(tz.h<0?-tz.m:tz.m))*60000:0, d=new Date(t+off);
  return p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+(tz?tz.name:"UTC")+" "+DOW[d.getUTCDay()]+" "+MON[d.getUTCMonth()]+" "+d.getUTCDate()+" "+d.getUTCFullYear(); }
function rvReloadIn(s,spec){ const dv=s.dv, m=/^(?:(\d{1,3}):)?(\d{1,2})(?:\s+(.+))?$/.exec(String(spec).trim()); if(!m) return ["% Invalid input detected at '^' marker."];
  const mins=(m[1]?+m[1]*60:0)+(+m[2]); if(!mins||mins>34560) return ["% Invalid input detected at '^' marker."]; const reason=m[3]?m[3].replace(/^"|"$/g,""):"Reload Command";
  const sched=function(){ const at=Date.now()+mins*60000; s.print(["Reload scheduled in "+rvHM(mins*60000)+" by "+rvBy(s),"Reload reason: "+reason]);
    s.ask("Proceed with reload? [confirm]",function(x){ if(/^n/i.test(x.trim())) return; dv.rlS={at:at,by:rvBy(s),reason:reason,set:Date.now(),w:{}};
      s.net.log(s.id,"%SYS-5-SCHEDULED_RELOAD: Reload requested for "+rvClock(dv,at)+" at "+rvClock(dv,Date.now())+" by "+rvBy(s)+".",50); }); };
  const same=dv.start&&cfgSig(dv.cfg)===cfgSig(dv.start);
  if(!same){ s.ask("System configuration has been modified. Save? [yes/no]: ",function(x){ const v=x.trim().toLowerCase();
    if(isPre(v,"yes")){ saveCfg(s); s.print(["Building configuration...","[OK]"]); sched(); } else if(isPre(v,"no")) sched(); else s.print("% Please answer 'yes' or 'no'."); }); return null; }
  sched(); return null; }
function rvCancel(s){ const dv=s.dv; if(!dv.rlS) return ["% （シミュレータ）予約されている reload はありません（show reload で確かめられます）"]; delete dv.rlS;
  s.print(["","***","*** --- SHUTDOWN ABORTED ---","***",""]); s.net.log(s.id,"%SYS-5-SCHEDULED_RELOAD_CANCELLED: Scheduled reload cancelled at "+rvClock(dv,Date.now()),30); return null; }
function rvShow(s){ const dv=s.dv; if(!dv.rlS) return ["No reload is scheduled."]; return ["Reload scheduled in "+rvLeft(dv.rlS.at-Date.now())+" by "+dv.rlS.by,"Reload reason: "+dv.rlS.reason]; }
/* 時間が来たら：5 分前・1 分前に知らせ、0 で保存した設定から起動しなおす */
function rvTickDev(net,dv,s){ const R=dv.rlS; if(!R||dv.off) return false; const left=R.at-Date.now(), sh=function(L){ if(s) s.print(L); };
  [[3600000,"1:00:00"],[1800000,"0:30:00"],[300000,"0:05:00"],[60000,"0:01:00"]].forEach(function(w){ if(left<=w[0]&&left>w[0]-60000&&!R.w[w[1]]&&R.at-R.set>w[0]){ R.w[w[1]]=1; sh(["","","***","*** --- SHUTDOWN in "+w[1]+" ---","***",""]); } });
  if(left>0) return false;
  delete dv.rlS; sh(["","","***","*** --- SHUTDOWN NOW ---","***",""]);
  if(s){ doReload(s); } else { net.reloadDev(dv.id); if(net.onChange) net.onChange(dv.id); }
  return true; }
function rvTick(net,getSess){ (net.data.devs||[]).forEach(function(dv){ if(dv.rlS) try{ rvTickDev(net,dv,getSess?getSess(dv.id):null); }catch(e){ if(typeof console!=="undefined") console.error(e); } }); }
/* 起動しなおしたら予約は消える */
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); if(dv){ delete dv.rlS; delete dv.rvPwr; } return r0.apply(this,arguments); }; })();
(function(){ const r0=doReload; doReload=function(s){ if(s&&s.dv){ delete s.dv.rlS; delete s.dv.rvPwr; } return r0.apply(this,arguments); }; })();

(function(){ const D=function(m,p,fn,o){ def(m,p,function(s,a){ if(!rvDev(s.dv)) return ["% Invalid input detected at '^' marker."]; try{ rvTickDev(s.net,s.dv,s); }catch(e){} return fn(s,a); },Object.assign({types:["router","switch","l3switch"]},o||{})); };
  D("P","reload in <line~[hh:]mm__Delay_before_reload>",function(s,a){ return rvReloadIn(s,a[0]); });
  D("P","reload cancel",function(s){ return rvCancel(s); });
  D("U P","show reload",function(s){ return rvShow(s); },{user:true});
  D("P","configure replace <word~Configuration_file_URL>",function(s,a){ return rvReplace(s,a[0],{}); });
  D("P","configure replace <word> list",function(s,a){ return rvReplace(s,a[0],{list:true}); });
  D("P","configure replace <word> force",function(s,a){ return rvReplace(s,a[0],{force:true}); });
  D("P","configure replace <word> list force",function(s,a){ return rvReplace(s,a[0],{list:true,force:true}); });
  D("P","configure replace <word> force list",function(s,a){ return rvReplace(s,a[0],{list:true,force:true}); });
  Object.assign(KWP,{"reload in":"Reload after a time interval","reload cancel":"Cancel pending reload","show reload":"Scheduled reload information","configure replace":"Replace the running-config with a new config file",
    "configure replace * list":"List the commands applied","configure replace * force":"Do not prompt for confirmation","configure replace * list force":"Do not prompt for confirmation","configure replace * force list":"List the commands applied",
    "show archive config":"Configuration","show archive config differences":"Show differences between configurations"}); })();

/* ---------- exec の前で受ける：差分・控えのコピー・flash の操作 ---------- */
(function(){ const ex=Session.prototype.exec; Session.prototype.exec=function(raw,forceMode){ const s=this;
  if(typeof raw==="string"&&!forceMode&&(s.mode==="P"||s.mode==="U")&&rvDev(s.dv)){
    try{ if(s.dv.rlS&&rvTickDev(s.net,s.dv,s)) return; }catch(e){}
    let line=raw, filt=null; const pm=/\s\|\s*(\S+)\s*(.*)$/.exec(raw); if(pm){ line=raw.slice(0,pm.index); filt={k:pm[1].toLowerCase(),re:pm[2]}; }
    const t=line.trim(), out=function(L){ if(L) s.print(filt?applyFilter(L,filt):L); }; let m;
    if((m=/^sh(?:o(?:w)?)?\s+arch\S*\s+conf\S*\s+diff\S*(?:\s+(\S+))?(?:\s+(\S+))?$/i.exec(t))){ if(s.mode!=="P"){ s.print(["% Invalid input detected at '^' marker.",""]); return; } out(rvShowDiff(s,m[1],m[2])); return; }
    if(s.mode==="P"&&(m=/^copy\s+(system:\/?running-config|running-config|nvram:\/?startup-config|startup-config)\s+((?:flash|bootflash)(?:-\d+)?:\S*)$/i.exec(t))){ out(rvCopyOut(s,/start/i.test(m[1])?"start":"run",m[2])); return; }
    if(s.mode==="P"&&(m=/^copy\s+((?:flash|bootflash)(?:-\d+)?:\S+)\s+(system:\/?running-config|running-config|nvram:\/?startup-config|startup-config)$/i.exec(t))){
      const R=rvRef(m[1]); if(R&&rvFlash(s.dv)[R.name]!=null){ out(rvCopyIn(s,m[1],/start/i.test(m[2])?"start":"run")); return; } }
    if(!rvC9k(s.dv)){
      if((m=/^dir(?:\s+(?:\/\S+\s+)*((?:flash|bootflash):\S*))?$/i.exec(t))||(m=/^sh(?:o(?:w)?)?\s+((?:flash|bootflash):\S*)$/i.exec(t))){ const P=rvRef(m[1]||"flash:"); out(rvDir(s,P?P.name:"")); return; }
      if((m=/^more\s+(?:\/\S+\s+)*((?:flash|bootflash):\S+)$/i.exec(t))){ const R=rvRef(m[1]), f=R&&rvFlash(s.dv)[R.name]; out(f?String(f.text).replace(/\n$/,"").split("\n"):["%Error opening "+(R?R.shown:m[1])+" (No such file or directory)"]); return; }
      if(s.mode==="P"&&(m=/^del(?:e(?:t(?:e)?)?)?\s+(?:\/\S+\s+)*((?:flash|bootflash):\S+)$/i.exec(t))){ const R=rvRef(m[1]), F=rvFlash(s.dv);
        s.ask("Delete filename ["+R.name+"]? ",function(x){ const nm=(x.trim()||R.name).replace(/^\/+/,""); if(!F[nm]){ s.print("%Error deleting flash:/"+nm+" (No such file or directory)"); return; }
          s.ask("Delete flash:/"+nm+"? [confirm]",function(y){ if(/^n/i.test(y.trim())) return; delete F[nm]; }); }); return; }
    }
  }
  return ex.apply(this,arguments); }; })();
/* 停電のあとの起動（お題 227-4）：dv.rvPwr のとき show version は「power-on」 */
(function(){ const v0=shVer; shVer=function(s){ const L=v0.apply(this,arguments); if(!s.dv||!s.dv.rvPwr||!Array.isArray(L)) return L;
  return L.map(function(l){ return l==="System returned to ROM by reload"?"System returned to ROM by power-on":l; }); }; })();
