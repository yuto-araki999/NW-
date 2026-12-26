/* =====================================================================
   Sandbox V36 — Catalyst SD-WAN のソフトウェア更新（Manager から）
   Maintenance › Software Repository（Add New Software › Manager）・Maintenance › Software Upgrade（WAN Edge・Controller・Manager）
   Upgrade（install。Activate and Reboot も選べる）→ Activate（再起動）→ Set Default Version、Delete Available Software
   機器の側：版の一覧（show software・show sdwan software の VERSION ACTIVE DEFAULT PREVIOUS CONFIRMED TIMESTAMP）、
   upgrade-confirm（新しい版で起動したあと、決まった時間のうちに Manager とつながらなければ前の版に戻る。Cisco の資料では既定 12 分）、
   再起動すると Default の版で起動する（Set Default Version を忘れると、停電などで前の版に戻る）
   手順と CLI は Cisco の資料（Upgrade SD-WAN Controllers with the Use of vManage GUI or CLI）に合わせた。大きさ・時間はラボ用の値
   ===================================================================== */
var SFW_SKEW=0;
function sfwNow(){ return Date.now()+SFW_SKEW; }
var SFW_T={up:3000,inst:6000,boot:9000,mboot:12000,confirm:12000};
var SFW_OLD={ctl:"20.12.3",edge:"17.12.03a"}, SFW_NEW={ctl:"20.15.1",edge:"17.15.01a"};
var SFW_IMG={"vmanage-20.15.1-x86_64.tar.gz":{kind:"vmanage",ver:"20.15.1",size:3462381568,plat:"Manager"},
  "viptela-20.15.1-x86_64.tar.gz":{kind:"viptela",ver:"20.15.1",size:318767104,plat:"Validator・Controller（vEdge Cloud）"},
  "viptela-20.12.3-x86_64.tar.gz":{kind:"viptela",ver:"20.12.3",size:312475648,plat:"Validator・Controller（vEdge Cloud）"},
  "c8000be-universalk9.17.15.01a.SPA.bin":{kind:"c8000be",ver:"17.15.01a",size:1046478848,plat:"C8300・C8200（c8000be）"},
  "c8000v-universalk9.17.15.01a.SPA.bin":{kind:"c8000v",ver:"17.15.01a",size:886046720,plat:"Catalyst 8000V（c8000v）"}};
var SFW_BOOT={cap:880000000};   /* Validator・Controller の /boot（ラボ用の値） */
function sfwHost(dv){ return (dv.sdw&&dv.sdw.conf&&dv.sdw.conf.host)||(dv.cfg&&dv.cfg.host)||dv.label; }
function sfwSys(dv){ return (dv.sdw&&dv.sdw.conf&&dv.sdw.conf.sys&&dv.sdw.conf.sys.ip)||(dv.cfg&&dv.cfg.sdw&&dv.cfg.sdw.sys&&dv.cfg.sdw.sys.ip)||""; }
function sfwKind(dv){ const k=sdwOf(dv); if(k==="manager") return "vmanage"; if(k==="validator"||k==="controller") return "viptela"; if(k==="edge") return /C8000V/i.test(dv.sdw.model||"")?"c8000v":"c8000be"; return null; }
function sfwBase(dv){ return sdwOf(dv)==="edge"?SDW.xe:SDW.ver; }
function sfwOf(dv){ if(!dv||!dv.sdw) return null; const S=dv.sdw.sw||(dv.sdw.sw={}); const b=sfwBase(dv);
  if(!S.inst){ S.inst=[{v:b,t:Date.UTC(2026,8,30,2,10,0)}]; S.act=b; S.def=b; S.prev=null; S.conf="auto"; } return S; }
function sfwAct(dv){ const S=dv&&dv.sdw?sfwOf(dv):null; return S?S.act:null; }
/* 版の比べ方：20.15.1 と 17.15.01a は同じ列車（17.x の WAN Edge ⇔ 20.x のコントローラー） */
function sfwKey(v){ const m=/^(\d+)\.(\d+)\.(\d+)/.exec(String(v||"")); if(!m) return [0,0,0]; return [+m[1]===17?20:+m[1],+m[2],+m[3]]; }
function sfwCmp(a,b){ const x=sfwKey(a), y=sfwKey(b); for(let i=0;i<3;i++){ if(x[i]!==y[i]) return x[i]-y[i]; } return 0; }
function sfwM(net){ const M=net.sdwMgrDev(); return M?M.sdw.mgr:null; }
function sfwRepoOf(P){ const R=P.sfw||(P.sfw={repo:[],pc:[],tasks:[],seq:0}); ["repo","pc","tasks"].forEach(function(k){ if(!R[k]) R[k]=[]; }); return R; }
function sfwSize(b){ return b>=1073741824?(b/1073741824).toFixed(2)+" GB":(b/1048576).toFixed(0)+" MB"; }
function sfwTs(t){ return new Date(t).toISOString().replace(/\.\d+Z$/,"-00:00"); }
function sfwTime(t){ const d=new Date(t), p=function(n){ return String(n).padStart(2,"0"); }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds()); }
function sfwUsed(dv){ const S=sfwOf(dv); return S.inst.reduce(function(a,x){ const f=Object.keys(SFW_IMG).filter(function(k){ return SFW_IMG[k].kind==="viptela"&&SFW_IMG[k].ver===x.v; })[0]; return a+(f?SFW_IMG[f].size:300000000); },0); }
function sfwFree(dv){ return sdwOf(dv)==="validator"||sdwOf(dv)==="controller"?Math.max(0,SFW_BOOT.cap-sfwUsed(dv)):null; }
/* Manager とつながっているか（コントローラー・エッジ） */
function sfwMgrUp(net,dv){ const S=net.sdwRt(), k=sdwOf(dv), M=net.sdwMgrDev(); if(!S||!M||M.off) return false; if(k==="manager") return !dv.off;
  const X=k==="edge"?S.edge[dv.id]:S.ctl[dv.id]; return !!(X&&X.conns.some(function(c){ return c.type==="vmanage"; })); }
/* 版の組み合わせ（シミュレーターの確認）：Manager → Validator → Controller → WAN Edge の順。コントローラーは WAN Edge と同じか新しい版 */
function sfwCompat(net,dv,ver){ const k=sdwOf(dv), D=net.data.devs.filter(function(d){ return !!d.sdw; }), M=net.sdwMgrDev();
  if(k==="validator"||k==="controller"){ if(M&&sfwCmp(ver,sfwAct(M))>0) return "（シミュレーター）Manager（"+sfwAct(M)+"）より新しい版にはできません。順番は Manager → Validator → Controller → WAN Edge です"; return null; }
  if(k==="edge"){ const lo=D.filter(function(d){ return d.sdw.k!=="edge"; }).map(function(d){ return {d:d,v:sfwAct(d)}; }).filter(function(x){ return sfwCmp(ver,x.v)>0; });
    if(lo.length) return "（シミュレーター）"+lo.map(function(x){ return sfwHost(x.d)+"（"+x.v+"）"; }).join("・")+" より新しい版の WAN Edge は使えません（コントローラーは WAN Edge と同じか新しい版。先にコントローラーを上げます）"; }
  return null; }
function sfwAvail(P,dv){ const kd=sfwKind(dv); return sfwRepoOf(P).repo.filter(function(r){ return r.st==="Uploaded"&&SFW_IMG[r.file]&&SFW_IMG[r.file].kind===kd; }).map(function(r){ return SFW_IMG[r.file].ver; }); }

/* ---------- 起動：再起動（停電・reload）は Default の版で起動する ---------- */
var SFW_BOOTING=false;
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d);
  if(dv&&dv.sdw&&dv.sdw.sw&&!SFW_BOOTING){ const S=dv.sdw.sw; if(S.def&&S.act!==S.def){ S.prev=S.act; S.act=S.def; S.conf="-"; S.why="再起動したので Default の版（"+S.def+"）で起動しました"; } delete S.pend; }
  return r0.apply(this,arguments); }; })();
/* 版をそのときの機器のものにして実行する（show version・起動の表示など） */
function sfwWith(dv,fn){ const v0=SDW.ver, x0=SDW.xe; try{ if(dv&&dv.sdw){ const a=sfwAct(dv); if(sdwOf(dv)==="edge") SDW.xe=a; else SDW.ver=a; } return fn(); } finally{ SDW.ver=v0; SDW.xe=x0; } }
(function(){ CMDS.forEach(function(c){ const f0=c.fn; if(typeof f0!=="function") return; c.fn=function(s){ if(!s||!s.dv||!s.dv.sdw) return f0.apply(this,arguments); const self=this, args=arguments; return sfwWith(s.dv,function(){ return f0.apply(self,args); }); }; }); })();
(function(){ const m0=devModel, k0=devKind; devModel=function(d){ return d&&d.sdw?sfwWith(d,function(){ return m0(d); }):m0(d); }; })();
function sfwBootDev(net,dv){ SFW_BOOTING=true; try{ sfwWith(dv,function(){ net.reloadDev(dv.id); }); } finally{ SFW_BOOTING=false; } }

/* ---------- 操作（Manager の画面から） ---------- */
Net.prototype.sfwDo=function(k,o){ const net=this, M=net.sdwMgrDev(), P=M&&M.sdw.mgr; if(!P) return sdwNot2("Manager がありません"); const R=sfwRepoOf(P), now=sfwNow(); o=o||{};
  const devs=(o.devs||[]).map(function(d){ return net.dev(d); }).filter(function(d){ return d&&d.sdw; });
  if(k==="upload"){ const f=R.pc.filter(function(x){ return x.path===o.path; })[0]; if(!f) return sdwNot2("ファイルが見つかりません"); if(!SFW_IMG[f.name]) return sdwNot2("（シミュレーター）SD-WAN のソフトウェアのファイルではありません");
    if(R.repo.some(function(r){ return r.file===f.name; })) return sdwNot2("同じファイルがもうあります"); R.repo.push({file:f.name,st:"Uploading",t0:now,size:f.size}); sdwAudit(P,"Software Repository に "+f.name+" を追加しました"); net.sfwArm(); return {ok:true}; }
  if(k==="repoDel"){ const n0=R.repo.length; R.repo=R.repo.filter(function(r){ return r.file!==o.file; }); return R.repo.length<n0?{ok:true}:sdwNot2("ファイルがありません"); }
  if(!devs.length) return sdwNot2("機器を選びます");
  if(k==="install"||k==="activate"){ const ver=o.ver; if(!ver) return sdwNot2("版を選びます");
    for(const dv of devs){ const S=sfwOf(dv), h=sfwHost(dv);
      if(dv.off) return sdwNot2(h+"：電源が切れているか、再起動中です"); if(!sfwMgrUp(net,dv)) return sdwNot2(h+"：Manager とつながっていません（制御接続）");
      if(k==="install"){ if(sfwAvail(P,dv).indexOf(ver)<0) return sdwNot2(h+"：Software Repository にこの機器用の "+ver+" がありません"); if(S.act===ver) return sdwNot2(h+"：もう "+ver+" で動いています"); if(S.inst.some(function(x){ return x.v===ver; })&&!o.act) return sdwNot2(h+"：もう "+ver+" が入っています（Activate を使います）"); }
      else { if(!S.inst.some(function(x){ return x.v===ver; })) return sdwNot2(h+"："+ver+" は入っていません（先に Upgrade）"); if(S.act===ver) return sdwNot2(h+"：もう "+ver+" で動いています"); }
      const c=sfwCompat(net,dv,ver); if(c) return sdwNot2(h+"："+c); }
    const T={id:++R.seq,name:k==="install"?(o.act?"Software Install（Activate and Reboot）":"Software Install"):"Software Activate",ver:ver,act:k==="activate"||!!o.act,t0:now,st:"In progress",
      devs:devs.map(function(dv){ const has=sfwOf(dv).inst.some(function(x){ return x.v===ver; }); return {d:dv.id,host:sfwHost(dv),ph:k==="install"&&!has?"install":"activate",t0:now,st:"In progress",msg:"",log:[sfwTime(now)+" "+(k==="install"?"Software Install":"Software Activate")+" を始めました（"+ver+"）"].concat(k==="install"&&has?[sfwTime(now)+" "+ver+" はもう入っています（インストールは省きます）"]:[])}; })};
    R.tasks.unshift(T); sdwAudit(P,T.name+"："+T.devs.map(function(x){ return x.host; }).join("・")+" → "+ver); net.sfwArm(); return {ok:true,task:T}; }
  if(k==="setdef"){ const ver=o.ver; for(const dv of devs){ const S=sfwOf(dv); if(!S.inst.some(function(x){ return x.v===ver; })) return sdwNot2(sfwHost(dv)+"："+ver+" は入っていません"); }
    devs.forEach(function(dv){ const S=sfwOf(dv); S.def=ver; delete S.why; });
    R.tasks.unshift({id:++R.seq,name:"Set Default Version",ver:ver,t0:now,t1:now,st:"Success",devs:devs.map(function(dv){ return {d:dv.id,host:sfwHost(dv),st:"Success",msg:"Default の版を "+ver+" にしました",log:[sfwTime(now)+" status mkdefault "+ver+": successful"]}; })});
    sdwAudit(P,"Set Default Version："+devs.map(function(d){ return sfwHost(d); }).join("・")+" → "+ver); return {ok:true}; }
  if(k==="remove"){ const ver=o.ver; for(const dv of devs){ const S=sfwOf(dv), h=sfwHost(dv); if(!S.inst.some(function(x){ return x.v===ver; })) return sdwNot2(h+"："+ver+" は入っていません"); if(S.act===ver||S.def===ver) return sdwNot2(h+"："+ver+" は Active か Default なので消せません"); }
    devs.forEach(function(dv){ const S=sfwOf(dv); S.inst=S.inst.filter(function(x){ return x.v!==ver; }); if(S.prev===ver) S.prev=null; });
    R.tasks.unshift({id:++R.seq,name:"Delete Available Software",ver:ver,t0:now,t1:now,st:"Success",devs:devs.map(function(dv){ return {d:dv.id,host:sfwHost(dv),st:"Success",msg:ver+" を消しました",log:[sfwTime(now)+" status remove "+ver+": successful"]}; })});
    sdwAudit(P,"Delete Available Software："+ver); return {ok:true}; }
  return sdwNot2("unknown"); };
function sdwNot2(m){ return {ok:false,msg:m}; }

/* ---------- 機器での動き ---------- */
function sfwInstall(net,dv,ver){ const S=sfwOf(dv), fr=sfwFree(dv), f=Object.keys(SFW_IMG).filter(function(k){ return SFW_IMG[k].kind===sfwKind(dv)&&SFW_IMG[k].ver===ver; })[0], need=f?SFW_IMG[f].size:0;
  if(fr!=null&&fr<need) return {ok:false,msg:"（シミュレーター）Failed to install "+ver+"：/boot の空きが足りません（空き "+sfwSize(fr)+"・必要 "+sfwSize(need)+"）。使っていない版を消します（request software remove 〈版〉 か Delete Available Software）"};
  if(!S.inst.some(function(x){ return x.v===ver; })) S.inst.push({v:ver,t:sfwNow()}); return {ok:true,file:f}; }
function sfwActivate(net,dv,ver){ const S=sfwOf(dv); S.prev=S.act; S.act=ver; S.conf="-"; delete S.why; dv.off=true; dv.sfwBoot={t0:sfwNow(),ms:sdwOf(dv)==="manager"?SFW_T.mboot:SFW_T.boot}; net.recompute(); }
/* 機器の側の時計：起動が終わる・upgrade-confirm・前の版に戻る */
function sfwDevTick(net,dv,now){ const S=sfwOf(dv); let ch=false;
  if(dv.sfwBoot&&now-dv.sfwBoot.t0>=dv.sfwBoot.ms){ const B=dv.sfwBoot; delete dv.sfwBoot; delete dv.off; sfwBootDev(net,dv); ch=true;
    if(B.rb){ S.conf="auto"; S.why="upgrade-confirm の時間のうちに Manager とつながらなかったので、前の版（"+S.act+"）に戻りました"; }
    else if(sdwOf(dv)==="manager") S.conf="auto"; else S.pend={to:S.act,from:S.prev,exp:now+SFW_T.confirm}; }
  if(S.pend&&!dv.off){ net.recompute(); if(sfwMgrUp(net,dv)){ S.conf="auto"; delete S.pend; ch=true; }
    else if(now>=S.pend.exp){ const P=S.pend; delete S.pend; S.act=P.from; S.prev=P.to; S.conf="auto"; dv.off=true; dv.sfwBoot={t0:now,ms:SFW_T.boot,rb:true}; ch=true;
      try{ net.log(dv.id,"%SDWAN-1-UPGRADE_CONFIRM: （シミュレーター）upgrade-confirm timer expired. Reverting to "+P.from); }catch(e){} } }
  return ch; }
Net.prototype.sfwTick=function(){ const net=this, now=sfwNow(); let busy=false, ch=false;
  (net.data.devs||[]).forEach(function(dv){ if(!dv.sdw||!dv.sdw.sw) return; if(dv.sfwBoot||dv.sdw.sw.pend) busy=true; if(sfwDevTick(net,dv,now)) ch=true; });
  const M=net.sdwMgrDev(), P=M&&M.sdw.mgr, R=P&&P.sfw;
  if(R){ R.repo.forEach(function(r){ if(r.st!=="Uploading") return; busy=true; if(now-r.t0<SFW_T.up) return; r.st="Uploaded"; r.t1=now; ch=true; });
    R.tasks.forEach(function(T){ if(T.st!=="In progress") return; busy=true;
      T.devs.forEach(function(x){ if(x.st!=="In progress") return; const dv=net.dev(x.d); if(!dv) return; const S=sfwOf(dv);
        if(x.ph==="install"){ if(now-x.t0<SFW_T.inst) return; ch=true; const r=sfwInstall(net,dv,T.ver);
          if(!r.ok){ x.st="Failure"; x.msg=r.msg; x.log.push(sfwTime(now)+" "+r.msg); return; }
          x.log.push(sfwTime(now)+" "+(r.file||"")+" を Manager から受け取りました","Signature verification Suceeded.",sfwTime(now)+" Installed "+T.ver+"（再起動はまだ）");
          if(!T.act){ x.st="Success"; x.msg="Installed "+T.ver; return; } x.ph="activate"; x.t0=now; }
        if(x.ph==="activate"){ if(M.off&&dv!==M){ return; } ch=true; sfwActivate(net,dv,T.ver); x.ph="boot"; x.log.push(sfwTime(now)+" Activate "+T.ver+"：再起動します"); return; }
        if(x.ph==="boot"){ if(dv.sfwBoot||dv.off) return; ch=true;
          if(S.act===T.ver&&!S.pend){ x.st="Success"; x.msg="Activated "+T.ver+"（confirmed: auto）"; x.log.push(sfwTime(now)+" "+T.ver+" で起動し、Manager とつながりました（upgrade-confirm）"); }
          else if(S.act!==T.ver){ x.st="Failure"; x.msg=S.why||"前の版に戻りました"; x.log.push(sfwTime(now)+" "+x.msg); } } });
      if(T.devs.every(function(x){ return x.st!=="In progress"; })){ T.st=T.devs.some(function(x){ return x.st==="Failure"; })?"Failure":"Success"; T.t1=now; ch=true; sdwAudit(P,T.name+" が終わりました（"+T.st+"）"); } }); }
  if(ch){ try{ net.recompute(); if(typeof scheduleUpdate==="function") scheduleUpdate(); if(typeof sdmRender==="function") sdmRender(); if(typeof renderCanvas==="function") renderCanvas(); }catch(e){} }
  return busy; };
Net.prototype.sfwArm=function(){ const net=this; if(net._sfwTm) return; net._sfwTm=setInterval(function(){ let b=false; try{ b=net.sfwTick(); }catch(e){ if(typeof console!=="undefined") console.error(e); } if(!b){ clearInterval(net._sfwTm); net._sfwTm=null; } },1000); };

/* ---------- CLI ---------- */
function sfwShowSw(dv,edge){ const S=sfwOf(dv), L=["VERSION    ACTIVE  DEFAULT  PREVIOUS  CONFIRMED  TIMESTAMP","----------------------------------------------------------------------------------"];
  S.inst.slice().sort(function(a,b){ return sfwCmp(a.v,b.v); }).forEach(function(x){ L.push(padR(x.v,11)+padR(String(S.act===x.v),8)+padR(String(S.def===x.v),9)+padR(String(S.prev===x.v),10)+padR(S.act===x.v?(S.pend?"-":S.conf||"auto"):"-",11)+sfwTs(x.t)); });
  if(edge){ L.push("","Total Space:7.3G Used Space:"+(1.1+0.95*S.inst.length).toFixed(1)+"G Available Space:"+(7.3-1.1-0.95*S.inst.length).toFixed(1)+"G"); }
  return L; }
vdef(VP_ALL,"P","show software",function(s){ return sfwShowSw(s.dv,false); });
vdef(VP_ALL,"P","request software activate <word~Version>",function(s,a){ const dv=s.dv, S=sfwOf(dv), v=a[0];
  if(!S.inst.some(function(x){ return x.v===v; })) return ["Error: Version "+v+" is not installed"]; if(S.act===v) return ["Version "+v+" is already active"];
  s.print(["This will reboot the node with the activated version."]); s.ask("Are you sure you want to proceed? [yes,NO] ",function(x){ if(!/^y(es)?$/i.test(x.trim())) return; sfwActivate(s.net,dv,v); s.print(["Broadcast message from root@"+dv.sdw.conf.host+": The system is going down for reboot NOW!"]); s.net.sfwArm(); }); return null; });
vdef(VP_ALL,"P","request software set-default <word~Version>",function(s,a){ const S=sfwOf(s.dv), v=a[0]; if(!S.inst.some(function(x){ return x.v===v; })) return ["Error: Version "+v+" is not installed"];
  s.print(["This will change the default software version."]); s.ask("Are you sure you want to proceed? [yes,NO] ",function(x){ if(!/^y(es)?$/i.test(x.trim())) return; S.def=v; delete S.why; s.print(["status mkdefault "+v+": successful"]); }); return null; });
vdef(VP_ALL,"P","request software remove <word~Version>",function(s,a){ const S=sfwOf(s.dv), v=a[0]; if(!S.inst.some(function(x){ return x.v===v; })) return ["Error: Version "+v+" is not installed"];
  if(S.act===v||S.def===v) return ["Error: Cannot remove the active or default version "+v]; S.inst=S.inst.filter(function(x){ return x.v!==v; }); if(S.prev===v) S.prev=null; return ["status remove "+v+": successful"]; });
vdef(VP_ALL,"P","request software upgrade-confirm",function(s){ const S=sfwOf(s.dv); if(!S.pend) return ["% （シミュレーター）確認を待っている版はありません"]; delete S.pend; S.conf="user"; return ["status upgrade-confirm: successful"]; });
edef("P","show sdwan software",function(s){ return sfwShowSw(s.dv,true); });
edef("P","request platform software sdwan software set-default <word~Version>",function(s,a){ const S=sfwOf(s.dv), v=a[0]; if(!S.inst.some(function(x){ return x.v===v; })) return ["% Version "+v+" is not installed"]; S.def=v; delete S.why; return ["Default version set to "+v]; });
edef("P","request platform software sdwan software remove <word~Version>",function(s,a){ const S=sfwOf(s.dv), v=a[0]; if(!S.inst.some(function(x){ return x.v===v; })) return ["% Version "+v+" is not installed"];
  if(S.act===v||S.def===v) return ["% Cannot remove the active or default version "+v]; S.inst=S.inst.filter(function(x){ return x.v!==v; }); if(S.prev===v) S.prev=null; return ["Removed "+v]; });
