/* =====================================================================
   Sandbox V36 — Catalyst Center の SWIM（Software Image Management）
   Design › Image Repository：Import Image（作業用のパソコンのファイル）→ Imported Images → Assign（機器のシリーズ）→ Golden（☆）
   Provision › Inventory（Focus：Software Images）：Software Image の列（Outdated と準備の ✔・✖）、Check Image Update Readiness、
     Actions › Software Images › Image Update（ウィザード）・Image Update Status
   準備の確認（Device Upgrade Readiness Prechecks）は Catalyst Center 2.3.7 のユーザーガイドの項目の名前を使い、サンドボックスで確かめられるものを本当に確かめる
   配布（Distribution）：機器のフラッシュ（スタックの台ごと）に .bin を置く。空きが足りないときは Auto Flash Cleanup（使っていない .bin・.pkg・.conf）
   有効化（Activation）：機器で install add file flash:… activate commit prompt-level none を実行（add_xe.js の動き）。再起動のあいだ機器は止まる
   ===================================================================== */
var SW_SKEW=0;
function swNow(){ return Date.now()+SW_SKEW; }
var SW_T={imp:3000,dist:6000,boot:9000};
var SW_FAM={"9300":{name:"Cisco Catalyst 9300 Series Switches",fk:"std"},"9200":{name:"Cisco Catalyst 9200 Series Switches",fk:"lite"}};
function swFamOf(dv){ return xeDev(dv)?(xeFk(dv)==="lite"?"9200":"9300"):null; }
function swImgFam(name){ const I=xeImgOf(name); return I?(I.fk==="lite"?"9200":"9300"):null; }
function swOf(P){ const S=P.swim||(P.swim={imgs:[],pc:[],tasks:[],ready:{},seq:0}); ["imgs","pc","tasks"].forEach(function(k){ if(!S[k]) S[k]=[]; }); if(!S.ready) S.ready={}; return S; }
function swGolden(P,fam){ return swOf(P).imgs.filter(function(i){ return i.fam===fam&&i.golden&&i.st==="Imported"; })[0]||null; }
function swModel(dv){ return xeFk(dv)==="lite"?"C9200L-24T-4G":"C9300-24T"; }
function swRunVer(dv){ const X=xeOf(dv); return X?X.run.ver:null; }
function swSize(b){ return b>=1073741824?(b/1073741824).toFixed(2)+" GB":(b/1048576).toFixed(0)+" MB"; }
function swTime(t){ const d=new Date(t), p=function(n){ return String(n).padStart(2,"0"); }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds()); }
function swCc(net,cid){ const C=net.dev(cid); return C&&C.sda&&C.sda.cc; }
function swInvE(P,d){ return (P.inv||[]).filter(function(e){ return e.d===d; })[0]||null; }
/* 機器のソフトウェアの状態：none（golden なし）・ok（golden と同じ）・old（Outdated） */
function swStatus(P,dv){ const fam=swFamOf(dv), g=fam&&swGolden(P,fam); if(!g) return {k:"none"}; const v=swRunVer(dv); return v===g.ver?{k:"ok",g:g}:{k:"old",g:g}; }
/* フラッシュ：必要な空き（.bin と、広げたあとの .pkg）、自動の片づけで消せるもの（いま使っていない版の .bin・.pkg・.conf） */
function swNeed(X,g,n){ const F=X.fl[n]||{}; return (F[g.file]?0:g.size)+xePkgsSize(X.fk,g.ver); }
function swKeep(X){ const k=[X.run.ver]; Object.keys(X.st||{}).forEach(function(v){ if(X.st[v]==="C"||X.st[v]==="U") k.push(v); }); return k; }
function swReclaim(X,n,g){ const F=X.fl[n]||{}, keep=swKeep(X).concat(g?[g.ver]:[]), L=[]; let sz=0;
  Object.keys(F).forEach(function(k){ const f=F[k]; if(!/^(bin|pkg|conf)$/.test(f.k)) return; const v=f.ver||(xeImgOf(k)||{}).ver; if(!v||keep.indexOf(v)>=0) return; if(X.run.img===k) return; sz+=f.sz; L.push(k); });
  return {sz:sz,files:L}; }
function swHist(S,msg){ const H=S.hist||(S.hist=[]); H.unshift({t:swNow(),msg:msg}); if(H.length>80) H.length=80; }

/* ---------- 準備の確認（Device Upgrade Readiness Prechecks） ---------- */
Net.prototype.swReady=function(cid,d){ const net=this, P=swCc(net,cid), S=swOf(P), dv=net.dev(d), e=swInvE(P,d), L=[];
  const add=function(n,s,t){ L.push({n:n,s:s,t:t}); };
  if(!dv||!e||!xeDev(dv)){ return null; }
  const fam=swFamOf(dv), g=swGolden(P,fam), X=xeOf(dv), c=dv.cfg;
  if(dv.off){ add("Device reachability","ng","機器に届きません（電源が切れているか、再起動中）"); S.ready[d]={t:swNow(),checks:L,ok:false}; return S.ready[d]; }
  const f=net.flow(cid,ip2n(e.ip),22,true);
  add("File transfer check",f.ok?"ok":"ng",f.ok?"Catalyst Center から機器にイメージを送れます（HTTPS か SCP。このサンドボックスでは SCP の TCP 22 で確かめます）":"Catalyst Center から機器の TCP 22（SCP）に届きません");
  add("NTP clock check","ok","機器の時刻と Catalyst Center の時刻の差は小さい（このサンドボックスでは時刻はずれません）");
  if(!g) add("Flash check","in","golden のイメージがないので計算しません");
  else { const up=xeUp(net,dv), bad=[], warn=[];
    up.forEach(function(n){ const need=swNeed(X,g,n), fr=xeFree(X,n,dv,net), rc=swReclaim(X,n,g);
      if(fr>=need) return; if(fr+rc.sz>=need) warn.push(n); else bad.push({n:n,need:need,fr:fr,rc:rc.sz}); });
    if(bad.length) add("Flash check","ng",bad.map(function(b){ return "Switch "+b.n+" の flash の空きが足りません（必要 "+swSize(b.need)+"・空き "+swSize(b.fr)+"。自動の片づけで消せる、使っていない .bin・.pkg・.conf は "+swSize(b.rc)+"）"; }).join("。"));
    else if(warn.length) add("Flash check","wn","Switch "+warn.join("・")+" は空きが足りないので、配る前に Auto Flash Cleanup で使っていない .bin・.pkg・.conf を消します");
    else add("Flash check","ok","どの台にも空きが十分あります（"+up.map(function(n){ return "Switch "+n+"："+swSize(xeFree(X,n,dv,net)); }).join("、")+"）"); }
  if(X.run.mode==="BUNDLE") add("Install mode（シミュレーター）","ng","BUNDLE モードで動いています。Catalyst Center の SWIM は BUNDLE モードの機器に対応していません（Cisco の資料）。先に CLI で INSTALL モードにします（no boot system・boot system flash:packages.conf・write memory・install add file … activate commit）");
  add("Config register check","ok","Configuration register is 0x102");
  add("Crypto RSA check",c.rsa?"ok":"ng",c.rsa?"RSA の鍵があります（"+(c.rsa.name||"")+"）":"RSA の鍵がありません（crypto key generate rsa）");
  add("Crypto TLS check","ok","TLS 1.2 を使えます");
  add("IP Domain name check",c.domain?"ok":"ng",c.domain?"ip domain name "+c.domain:"ip domain name がありません");
  add("Startup config check",dv.start?"ok":"ng",dv.start?"startup-config があります":"startup-config がありません（設定を保存していない：write memory）");
  add("Service Entitlement check","ok","ライセンスは有効です");
  if(g) add("Image Compatibility Check",swImgFam(g.file)===fam?"ok":"ng",swImgFam(g.file)===fam?g.file+" は "+SW_FAM[fam].name+" に使えます":g.file+" はこの機器のシリーズのイメージではありません");
  S.ready[d]={t:swNow(),checks:L,ok:!L.some(function(x){ return x.s==="ng"; }),g:g?g.ver:null}; return S.ready[d]; };

/* ---------- 機器のコマンド（Catalyst Center が SSH で実行する） ---------- */
function swCli(net,d,lines,ans){ const dv=net.dev(d), s=new Session(net,d,{vty:true,parent:null,addr:"0.0.0.0"}), out=[]; s.silent=true; s.mode="P"; ans=(ans||[]).slice();
  s.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ out.push(String(l)); }); };
  lines.forEach(function(l){ const n0=out.length; s.submit(l); if(!out.slice(n0).some(function(x){ return x.indexOf(l)>=0; })) out.splice(n0,0,dv.cfg.host+"#"+l); let g=0; while(s.pend&&g++<4) s.submit(ans.length?ans.shift():""); });
  return out; }

/* ---------- 操作 ---------- */
Net.prototype.swDo=function(cid,k,o){ const net=this, C=net.dev(cid), P=swCc(net,cid), S=swOf(P), now=swNow(); o=o||{};
  const img=function(nm){ return S.imgs.filter(function(i){ return i.file===nm; })[0]||null; };
  if(k==="import"){ const f=S.pc.filter(function(x){ return x.path===o.path; })[0]; if(!f) return sdaNot("ファイルが見つかりません");
    const I=xeImgOf(f.name); if(!I) return sdaNot("（シミュレーター）Cisco のイメージ（cat9k_iosxe….SPA.bin など）ではありません");
    if(img(f.name)&&img(f.name).st!=="Failed") return sdaNot("同じイメージがもうあります");
    S.imgs=S.imgs.filter(function(i){ return i.file!==f.name; });
    S.imgs.push({file:f.name,ver:I.ver,size:f.size,md5:f.bad?f.md5:XE_MD5[f.name]||f.md5,bad:!!f.bad,fam:null,golden:false,st:"Importing",t0:now,src:f.path});
    swHist(S,"イメージ "+f.name+" の取り込みを始めました（"+f.path+"）"); sdaAudit(P,"Import Image："+f.name); net.swArm(); return {ok:true}; }
  if(k==="assign"){ const i=img(o.file); if(!i||i.st!=="Imported") return sdaNot("取り込みが終わったイメージを選びます"); if(!SW_FAM[o.fam]) return sdaNot("シリーズを選びます");
    if(swImgFam(i.file)!==o.fam) return sdaNot("（シミュレーター）"+i.file+" は "+SW_FAM[o.fam].name+" のイメージではありません");
    i.fam=o.fam; swHist(S,i.file+" を "+SW_FAM[o.fam].name+" に割り当てました（Assign）"); sdaAudit(P,"Assign Image："+i.file+" → "+SW_FAM[o.fam].name); return {ok:true}; }
  if(k==="golden"){ const i=img(o.file); if(!i||!i.fam) return sdaNot("シリーズに割り当てたイメージだけを golden にできます");
    if(o.on){ S.imgs.forEach(function(x){ if(x.fam===i.fam) x.golden=false; }); i.golden=true; } else i.golden=false;
    swHist(S,i.file+" を "+(o.on?"golden にしました":"golden から外しました")+"（"+SW_FAM[i.fam].name+"）"); sdaAudit(P,"Golden Image："+i.file+(o.on?" をマーク":" のマークを外す"));
    (P.inv||[]).forEach(function(e){ const dv=net.dev(e.d); if(dv&&swFamOf(dv)===i.fam) net.swReady(cid,e.d); }); return {ok:true}; }
  if(k==="imgDel"){ const i=img(o.file); if(!i) return sdaNot("イメージがありません"); if(i.golden) return sdaNot("golden のイメージは消せません（先に golden を外す）");
    S.imgs=S.imgs.filter(function(x){ return x!==i; }); swHist(S,i.file+" を削除しました"); return {ok:true}; }
  if(k==="ready"){ const L=(o.devs&&o.devs.length?o.devs:(P.inv||[]).map(function(e){ return e.d; })); let n=0; L.forEach(function(d){ if(net.swReady(cid,d)) n++; }); if(!n) return sdaNot("確かめる機器がありません"); return {ok:true,n:n}; }
  if(k==="update"){ const devs=(o.devs||[]).filter(function(d){ return swInvE(P,d); }); if(!devs.length) return sdaNot("機器を選びます（Inventory のチェック）");
    for(const d of devs){ const dv=net.dev(d), st=swStatus(P,dv); if(st.k==="none") return sdaNot(dv.cfg.host+"：このシリーズには golden のイメージがありません");
      if(st.k==="ok") return sdaNot(dv.cfg.host+"：もう golden の版（"+st.g.ver+"）で動いています"); const R=net.swReady(cid,d); if(!R.ok) return sdaNot(dv.cfg.host+"：準備の確認（Readiness）に ✖ があります");
      if(S.tasks.some(function(t){ return t.devs.some(function(x){ return x.d===d&&!x.done; }); })) return sdaNot(dv.cfg.host+"：ほかのタスクで更新中です"); }
    const T={id:++S.seq,name:String(o.name||"").trim()||"Image Update "+swTime(now),t0:now,skip:!!o.skip,order:o.order==="sequential"?"sequential":"parallel",abort:!!o.abort,clean:!!o.clean,st:"In Progress",
      devs:devs.map(function(d){ const dv=net.dev(d), g=swStatus(P,dv).g; return {d:d,host:dv.cfg.host,from:swRunVer(dv),to:g.ver,file:g.file,dist:{st:"Distribution in Progress",t0:now,pct:0},act:{st:o.skip?"Skipped":"Pending"},log:[],done:false}; })};
    S.tasks.unshift(T); swHist(S,"タスク "+T.name+" を始めました（"+T.devs.map(function(x){ return x.host; }).join("・")+"）"); sdaAudit(P,"Image Update："+T.name); net.swArm(); return {ok:true,task:T}; }
  return sdaNot("unknown"); };

/* ---------- 進み具合 ---------- */
Net.prototype.swTick=function(){ const net=this, now=swNow(); let busy=false, ch=false;
  (net.data.devs||[]).forEach(function(C){ if(!C.sda||!C.sda.cc||!C.sda.cc.swim) return; const P=C.sda.cc, S=swOf(P);
    S.imgs.forEach(function(i){ if(i.st!=="Importing") return; busy=true; if(now-i.t0<SW_T.imp) return; ch=true;
      if(i.bad){ i.st="Failed"; i.why="（シミュレーター）イメージの検証に失敗しました。ファイルが壊れているか、最後までダウンロードされていません（受け取った大きさ "+swSize(i.size)+"）"; swHist(S,i.file+" の取り込みに失敗しました"); }
      else { i.st="Imported"; swHist(S,i.file+" の取り込みが終わりました（MD5 "+i.md5+"）"); } });
    S.tasks.forEach(function(T){ if(T.st!=="In Progress") return; busy=true;
      T.devs.forEach(function(x){ const dv=net.dev(x.d); if(!dv) return; const X=xeOf(dv), g={file:x.file,ver:x.to,size:XE_SZ[X.fk][x.to].bin};
        if(x.dist.st==="Distribution in Progress"){ x.dist.pct=Math.min(99,Math.round((now-x.dist.t0)/SW_T.dist*100)); if(now-x.dist.t0<SW_T.dist) return; ch=true;
          if(dv.off||!net.flow(C.id,ip2n(swInvE(P,x.d).ip),22,true).ok){ x.dist.st="Distribution Failed"; x.dist.why="機器に届きません"; x.done=true; return; }
          const up=xeUp(net,dv); let fail=null;
          up.forEach(function(n){ if(fail) return; const need=swNeed(X,g,n); let fr=xeFree(X,n,dv,net); if(fr>=need) return; const rc=swReclaim(X,n,g);
            if(fr+rc.sz<need){ fail="Switch "+n+" の flash の空きが足りません（必要 "+swSize(need)+"・空き "+swSize(fr)+"）"; return; }
            rc.files.forEach(function(nm){ if(fr>=need) return; fr+=X.fl[n][nm].sz; delete X.fl[n][nm]; x.log.push(swTime(now)+" Auto Flash Cleanup：Switch "+n+" の "+nm+" を消しました"); }); });
          if(fail){ x.dist.st="Distribution Failed"; x.dist.why=fail; x.log.push(swTime(now)+" Distribution Failed："+fail); x.done=true; return; }
          up.forEach(function(n){ if(!X.fl[n][g.file]) X.fl[n][g.file]={sz:g.size,t:now,k:"bin"}; });
          x.dist.st="Distribution Success"; x.dist.pct=100; x.dist.t1=now; x.log.push(swTime(now)+" Distribution Success："+g.file+" を "+up.map(function(n){ return xeFsLabel(net,dv,n); }).join("・")+" に置きました（MD5 "+(XE_MD5[g.file]||"")+" を確かめました）");
          if(T.skip){ x.act.st="Skipped"; x.done=true; } } });
      /* 有効化：Parallel はそろって、Sequential は 1 台ずつ */
      const ready=T.devs.filter(function(x){ return x.dist.st==="Distribution Success"&&x.act.st==="Pending"; });
      const running=T.devs.some(function(x){ return x.act.st==="Activation in Progress"; });
      const failed=T.devs.some(function(x){ return /Failed/.test(x.act.st+x.dist.st); });
      let start=[]; if(T.order==="parallel"){ if(T.devs.every(function(x){ return x.dist.st!=="Distribution in Progress"; })) start=ready; }
      else if(!running){ const nx=T.devs.filter(function(x){ return x.act.st==="Pending"; })[0]; if(nx&&nx.dist.st==="Distribution Success"){ if(T.abort&&failed){ T.devs.forEach(function(y){ if(y.act.st==="Pending"){ y.act.st="Aborted"; y.done=true; } }); } else start=[nx]; } }
      start.forEach(function(x){ const dv=net.dev(x.d); ch=true; x.act.t0=now; x.act.st="Activation in Progress";
        const out=swCli(net,x.d,["install add file flash:"+x.file+" activate commit prompt-level none"]); x.log=x.log.concat(out.filter(function(l){ return l.trim(); }).slice(0,60));
        const bad=out.filter(function(l){ return /FAILED|Error:|ERROR:|% /.test(l); })[0];
        if(bad){ x.act.st="Activation Failed"; x.act.why=bad.trim(); x.done=true; return; }
        dv.off=true; dv.swBoot=true; net.recompute(); });
      T.devs.forEach(function(x){ if(x.act.st!=="Activation in Progress"||now-x.act.t0<SW_T.boot) return; const dv=net.dev(x.d); ch=true;
        delete dv.off; delete dv.swBoot; net.recompute();
        const v=swRunVer(dv); if(v===x.to){ x.act.st="Activation Success"; x.log.push(swTime(now)+" Activation Success：show version で "+v+"（INSTALL モード）");
          if(T.clean){ const o2=swCli(net,x.d,["install remove inactive"],["y"]); x.log=x.log.concat(o2.filter(function(l){ return l.trim(); }).slice(0,30)); } }
        else { x.act.st="Activation Failed"; x.act.why="再起動したあとの版が "+v+"（"+x.to+" ではない）"; }
        const e=swInvE(P,x.d); if(e) e.ver=v; x.done=true; });
      if(T.devs.every(function(x){ return x.done; })){ T.st=T.devs.some(function(x){ return /Failed/.test(x.act.st+x.dist.st); })?"Failed":"Success"; T.t1=now; ch=true;
        swHist(S,"タスク "+T.name+" が終わりました（"+T.st+"）"); (P.inv||[]).forEach(function(e){ const dv=net.dev(e.d); if(dv&&xeDev(dv)) e.ver=swRunVer(dv); }); } }); });
  if(ch){ try{ net.recompute(); if(typeof scheduleUpdate==="function") scheduleUpdate(); if(typeof sdaRender==="function") sdaRender(); }catch(e){} }
  return busy; };
Net.prototype.swArm=function(){ const net=this; if(net._swTm) return; net._swTm=setInterval(function(){ let b=false; try{ b=net.swTick(); }catch(e){ if(typeof console!=="undefined") console.error(e); } if(!b){ clearInterval(net._swTm); net._swTm=null; } },1000); };

/* ---------- Discovery の版・型番：IOS XE の機器は、いま動いている版 ---------- */
(function(){ const p0=Net.prototype.sdaProbe; Net.prototype.sdaProbe=function(cid,ip){ const r=p0.apply(this,arguments); const dv=r&&r.d?this.dev(r.d):null;
  if(dv&&xeDev(dv)){ r.ver=swRunVer(dv); r.model=swModel(dv); } return r; }; })();
