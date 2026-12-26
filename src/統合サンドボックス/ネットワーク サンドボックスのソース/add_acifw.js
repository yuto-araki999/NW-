/* =====================================================================
   Sandbox V36 — ACI のファームウェア更新（APIC の Admin › Firmware）
   Images（Add Firmware to APIC）・Controllers（Setup Update → Version Selection → Validation →
   Confirmation → Begin Install）・Switches（更新グループ：Upgrade Group → Version Selection →
   Validation → Confirmation → Begin Download → Ready to Install → Begin Install）・
   Admin › Import/Export（設定のバックアップ）・Fabric Membership の Maintenance (GIR) と Commission。
   画面の名前と流れは Cisco APIC Installation and ACI Upgrade and Downgrade Guide（5.1 以降の GUI）、
   Guidelines for ACI switch upgrades（Rule 1〜5）、BRKDCN-2910、コミュニティの手順に合わせた。
   かかる時間は縮めている（実機は APIC 1 台で 30〜60 分、スイッチ 1 台で 15〜30 分くらい）。
   版の番号は実在するもの（6.0(3e)・6.0(9e)）。ファイルの大きさ・MD5 はラボ用の値。
   事前の検証の項目と文言は実機をもとにした一部で、（シミュレーター）と書いている。
   ===================================================================== */
var AFW_SKEW=0;
function afwNow(){ return Date.now()+AFW_SKEW; }
var AFW_T={up:4000,ctlInst:12000,ctlBoot:14000,swDl:6000,swInst:6000,swBoot:10000};
function afwOf(P){ const F=P.fw||(P.fw={}); ["imgs","groups","hist","exports","pc"].forEach(function(k){ if(!Array.isArray(F[k])) F[k]=[]; }); if(!F.ctrl) F.ctrl={st:"",tgt:null,t0:0}; return F; }
function afwVer(dv){ return (dv&&dv.aci&&dv.aci.fwv)||(aciOf(dv)==="apic"?ACI.ver:ACI.swVer); }
/* "6.0(3e)"（APIC）と "16.0(3e)"（スイッチ）を同じ物差しにする */
function afwKey(v,sw){ const m=/^(\d+)\.(\d+)\((\d+)([a-z]*)\)$/.exec(String(v||"")); if(!m) return null; return [(+m[1])-(sw?10:0),+m[2],+m[3],m[4]||""]; }
function afwCmp(a,b){ for(let i=0;i<4;i++){ if(a[i]<b[i]) return -1; if(a[i]>b[i]) return 1; } return 0; }
/* ファイル名から種類と版：aci-apic-dk9.6.0.9e.iso・aci-n9000-dk9.16.0.9e.bin */
function afwParse(name){ let m=/^aci-apic-dk9\.(\d+)\.(\d+)\.(\d+)([a-z])\.iso$/i.exec(name); if(m) return {type:"controller",ver:m[1]+"."+m[2]+"("+m[3]+m[4]+")",nm:name.replace(/\.iso$/i,"")};
  m=/^aci-n9000-dk9\.(\d+)\.(\d+)\.(\d+)([a-z])\.bin$/i.exec(name); if(m) return {type:"switch",ver:m[1]+"."+m[2]+"("+m[3]+m[4]+")",nm:name.replace(/\.bin$/i,"")}; return null; }
function afwSize(b){ return b>=1073741824?(b/1073741824).toFixed(2)+" GB":b>=1048576?(b/1048576).toFixed(1)+" MB":b+" B"; }
function afwTime(t){ const d=new Date(t), p=function(n){ return String(n).padStart(2,"0"); }; return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds()); }
function afwHist(P,msg){ const F=afwOf(P); F.hist.unshift({t:afwNow(),msg:msg}); if(F.hist.length>60) F.hist.length=60; }
function afwSwOf(net,apicId){ return net.data.devs.filter(function(d){ if(!aciSw(d)) return false; const P=net.dev(apicId).aci.pol; return (P.nodes||[]).some(function(n){ return n.sn===d.aci.sn; }); }); }
function afwNodeOf(P,dv){ return (P.nodes||[]).filter(function(n){ return n.sn===dv.aci.sn; })[0]||null; }
function afwDevById(net,apicId,id){ const P=net.dev(apicId).aci.pol, n=(P.nodes||[]).filter(function(x){ return +x.id===+id; })[0]; if(!n) return null; return net.data.devs.filter(function(d){ return d.aci&&d.aci.sn===n.sn; })[0]||null; }
function afwVpcPeer(P,id){ const pr=((P.vpc&&P.vpc.pairs)||[]).filter(function(p){ return (p.nodes||[]).map(Number).indexOf(+id)>=0; })[0]; if(!pr) return null; return (pr.nodes||[]).map(Number).filter(function(x){ return x!==+id; })[0]||null; }

/* ---------- メンテナンス モード（GIR）：スイッチをファブリックから外す（前面のポートとファブリックのリンクを落とす） ---------- */
Net.prototype.afwGir=function(id,on){ const dv=this.dev(id); if(!dv||!aciSw(dv)) return false; dv.aci.gir=!!on;
  this.data.links.forEach(function(l){ if(l.a.d!==id&&l.b.d!==id) return; if(on){ if(!l.down){ l.down=true; l.gir=1; } } else if(l.gir){ l.down=false; delete l.gir; } });
  this.recompute(); return true; };
(function(){ const c0=Net.prototype.aciCompute; Net.prototype.aciCompute=function(){ const R=c0.apply(this,arguments), self=this;
  R.faults.forEach(function(f){ if(f.kind!=="node"||f.code!=="F0103") return; const d=Object.keys(R.sw).map(function(k){ return self.dev(k); }).filter(function(x){ const st=R.sw[x.id]; return st&&st.reg&&+st.reg.id===+f.node; })[0];
    if(d&&d.aci.gir) f.descr="ノード "+(R.sw[d.id].reg.name)+"（"+f.node+"）はメンテナンス モード（GIR）です。ファブリックから外れています";
    else if(d&&d.aci.fwOff) f.descr="ノード "+(R.sw[d.id].reg.name)+"（"+f.node+"）はファームウェアの更新で再起動しています"; });
  return R; }; })();

/* ---------- 進み具合（1 秒ごと。テストは AFW_SKEW を進めて afwTick を呼ぶ） ---------- */
function afwBusy(net){ return net.data.devs.some(function(a){ if(aciOf(a)!=="apic"||!a.aci.pol) return false; const F=a.aci.pol.fw; if(!F) return false;
  return (F.imgs||[]).some(function(i){ return i.st==="Downloading"; })||(F.ctrl&&/Installing|Rebooting/.test(F.ctrl.st||""))||(F.groups||[]).some(function(g){ return Object.keys(g.ns||{}).some(function(k){ return /Downloading|Queued|Upgrading|Rebooting|Waiting/.test(g.ns[k].st); }); }); }); }
Net.prototype.afwTick=function(){ const self=this, now=afwNow(); let ch=false;
  this.data.devs.forEach(function(a){ if(aciOf(a)!=="apic"||!a.aci.pol||!a.aci.pol.fw) return; const P=a.aci.pol, F=afwOf(P);
    /* イメージの取り込み */
    F.imgs.forEach(function(im){ if(im.st!=="Downloading") return; im.pct=Math.min(99,Math.floor((now-im.t0)/AFW_T.up*100)); if(now-im.t0<AFW_T.up) return; ch=true;
      if(im.bad){ im.st="Failed"; im.why="（シミュレーター）イメージの検証に失敗しました。ファイルが壊れているか、最後までダウンロードされていません（受け取った大きさ "+afwSize(im.size)+"）"; afwHist(P,"イメージ "+im.file+" の取り込みに失敗しました"); }
      else { im.st="Downloaded"; im.pct=100; afwHist(P,"イメージ "+im.file+" を取り込みました（"+im.type+" "+im.ver+"）"); } });
    /* APIC */
    const C=F.ctrl;
    if(C.st==="Installing"||C.st==="Rebooting"){ const e=now-C.t0;
      if(e<AFW_T.ctlInst){ C.pct=Math.floor(e/AFW_T.ctlInst*60); }
      else if(e<AFW_T.ctlInst+AFW_T.ctlBoot){ if(C.st!=="Rebooting"){ C.st="Rebooting"; a.aci.fwBusy=true; ch=true; afwHist(P,"APIC1 を再起動しています（"+C.tgt+"）"); } C.pct=60+Math.floor((e-AFW_T.ctlInst)/AFW_T.ctlBoot*39); }
      else { C.st="Completed"; C.pct=100; a.aci.fwv=C.tgt; delete a.aci.fwBusy; C.done=now; ch=true; afwHist(P,"APIC の更新が終わりました（"+C.tgt+"）"); } }
    /* スイッチの更新グループ */
    const inst=[]; F.groups.forEach(function(g){ Object.keys(g.ns||{}).forEach(function(id){ const s=g.ns[id]; if(/Upgrading|Rebooting/.test(s.st)) inst.push(+id); }); });
    F.groups.forEach(function(g){ const ns=g.ns||(g.ns={}); let failed=false;
      Object.keys(ns).forEach(function(id){ const s=ns[id], dv=afwDevById(self,a.id,id);
        if(s.st==="Downloading"){ s.pct=Math.min(99,Math.floor((now-s.t0)/AFW_T.swDl*100)); if(now-s.t0>=AFW_T.swDl){ s.st="Ready to Install"; s.pct=100; ch=true; } }
        if(s.st==="Failed") failed=true; });
      if(failed&&g.run==="pause-on-failure") Object.keys(ns).forEach(function(id){ if(ns[id].st==="Queued"){ ns[id].st="Paused"; ch=true; } });
      Object.keys(ns).forEach(function(id){ const s=ns[id], dv=afwDevById(self,a.id,id); if(!dv) return;
        if(s.st==="Queued"){ const peer=afwVpcPeer(P,id);
          if(peer!=null&&inst.indexOf(peer)>=0){ if(s.why!=="vpc"){ s.why="vpc"; ch=true; } return; }
          if(dv.aci.gir){ s.st="Failed"; s.why="メンテナンス モード（GIR）のスイッチは更新できません"; ch=true; return; }
          s.st="Upgrading"; s.t0=now; s.pct=0; s.why=""; inst.push(+id); ch=true; return; }
        if(s.st==="Upgrading"){ s.pct=Math.floor((now-s.t0)/AFW_T.swInst*80); if(now-s.t0>=AFW_T.swInst){ s.st="Rebooting"; s.t0=now; s.pct=80; dv.off=true; dv.aci.fwOff=1; ch=true; } return; }
        if(s.st==="Rebooting"){ s.pct=80+Math.floor((now-s.t0)/AFW_T.swBoot*19); if(now-s.t0>=AFW_T.swBoot){ dv.off=false; delete dv.aci.fwOff; dv.aci.fwv=g.ver; try{ self.reloadDev(dv.id); }catch(e){} s.st="Completed"; s.pct=100; ch=true;
            const n=afwNodeOf(P,dv); afwHist(P,"スイッチ "+(n?n.name+"（"+n.id+"）":dv.label)+" の更新が終わりました（n9000-"+g.ver+"）"); } } });
      const L=Object.keys(ns).map(function(k){ return ns[k].st; });
      const ov=!L.length?"":L.every(function(x){ return x==="Completed"; })?"Completed":L.some(function(x){ return /Upgrading|Rebooting|Queued|Paused/.test(x); })?(L.some(function(x){ return x==="Paused"; })?"Paused":"Upgrading"):L.every(function(x){ return x==="Ready to Install"; })?"Ready to Install":L.some(function(x){ return x==="Downloading"; })?"Downloading":L.some(function(x){ return x==="Failed"; })?"Failed":"Ready to Install";
      if(g.st!==ov){ if(ov==="Completed") afwHist(P,"更新グループ "+g.name+" が終わりました"); g.st=ov; ch=true; } }); });
  if(ch) this.recompute(); return ch; };
setInterval(function(){ try{ if(typeof App==="undefined"||!App.net||!afwBusy(App.net)) return; if(App.net.afwTick()){ if(typeof scheduleSave==="function") scheduleSave(); if(typeof renderCanvas==="function") renderCanvas(); if(typeof apicRender==="function") apicRender(); } }catch(e){ if(typeof console!=="undefined") console.error(e); } },1000);

/* ---------- 事前の検証（シミュレーター：実機の検証項目をもとにした一部） ---------- */
function afwValCtrl(net,a,tgt){ const P=a.aci.pol, F=afwOf(P), R=net.aciV||net.aciCompute(), FB=R.fab[a.id]||{faults:[]}, out=[], cur=afwVer(a);
  const im=F.imgs.filter(function(i){ return i.type==="controller"&&i.ver===tgt; })[0];
  out.push(im&&im.st==="Downloaded"?{s:"ok",t:"イメージ",d:im.file+" はリポジトリにあり、検証済みです"}:{s:"ng",t:"イメージ",d:"aci-apic-dk9 の "+tgt+" がリポジトリにありません（取り込みに失敗しているか、取り込み中です）"});
  const c=afwCmp(afwKey(tgt),afwKey(cur)); out.push(c===0?{s:"ng",t:"版",d:"いまの版と同じです（"+cur+"）"}:c<0?{s:"wn",t:"版",d:"ダウングレードです（"+cur+" → "+tgt+"）。手順と制限をドキュメントで確かめてください"}:{s:"ok",t:"アップグレードの経路",d:cur+" → "+tgt+" はそのまま上げられます（シミュレーター：実機は APIC Upgrade/Downgrade Support Matrix で確かめる）"});
  out.push({s:"ok",t:"APIC クラスターの状態",d:"Fully Fit（このラボの APIC は 1 台。実機は 3 台が 1 台ずつ順に更新される）"});
  const flt=FB.faults.filter(function(f){ return f.sev==="critical"||f.sev==="major"; });
  out.push(flt.length?{s:"wn",t:"障害（Fault）",d:"critical・major のフォルトが "+flt.length+" 件あります。先に直すことを勧めます（例："+flt[0].descr+"）"}:{s:"ok",t:"障害（Fault）",d:"critical・major のフォルトはありません"});
  const ex=F.exports.filter(function(e){ return e.st==="Success"&&afwNow()-e.ts<24*3600*1000; });
  out.push(ex.length?{s:"ok",t:"設定のバックアップ",d:"24 時間以内のバックアップがあります（"+ex[0].file+"）"}:{s:"wn",t:"設定のバックアップ",d:"24 時間以内の設定のバックアップ（Configuration Export）がありません。先に取ることを勧めます"});
  return out; }
function afwValSw(net,a,g,edit){ const P=a.aci.pol, F=afwOf(P), R=net.aciV||net.aciCompute(), out=[], av=afwVer(a);
  const im=F.imgs.filter(function(i){ return i.type==="switch"&&i.ver===g.ver; })[0];
  out.push(im&&im.st==="Downloaded"?{s:"ok",t:"イメージ",d:im.file+" はリポジトリにあり、検証済みです"}:{s:"ng",t:"イメージ",d:"aci-n9000-dk9 の "+g.ver+" がリポジトリにありません"});
  if(afwCmp(afwKey(g.ver,true),afwKey(av))>0) out.push({s:"ng",t:"APIC との組み合わせ",d:"スイッチの版（"+g.ver+"）が APIC の版（"+av+"）より新しくなります。先に APIC を更新してください"});
  else out.push({s:"ok",t:"APIC との組み合わせ",d:"APIC "+av+" でスイッチ "+g.ver+" を使えます"});
  if(!g.nodes.length) out.push({s:"ng",t:"ノード",d:"ノードを選んでいません"});
  const other=[]; F.groups.forEach(function(x){ if(x.name===edit) return; (x.nodes||[]).forEach(function(id){ if(g.nodes.indexOf(+id)>=0) other.push(id+"（"+x.name+"）"); }); });
  if(other.length) out.push({s:"ng",t:"ほかのグループ",d:"ほかの更新グループに入っているノードがあります："+other.join("、")+"。1 台は 1 つのグループにしか入れられません"});
  const gir=[], down=[]; g.nodes.forEach(function(id){ const dv=afwDevById(net,a.id,id); if(!dv) return; const st=R.sw[dv.id]; if(dv.aci.gir) gir.push(id); else if(!st||!st.active) down.push(id); });
  if(gir.length) out.push({s:"ng",t:"メンテナンス モード",d:"メンテナンス モード（GIR）のノードがあります："+gir.join("・")+"。GIR のままでは更新できません（先に Commission で戻す）"});
  if(down.length) out.push({s:"ng",t:"ノードの状態",d:"ファブリックにいないノードがあります："+down.join("・")});
  const vp=[]; g.nodes.forEach(function(id){ const p=afwVpcPeer(P,id); if(p!=null&&g.nodes.indexOf(p)>=0&&id<p) vp.push(id+"・"+p); });
  if(vp.length) out.push({s:"in",t:"vPC のペア",d:"vPC のペア（"+vp.join("、")+"）が同じグループにあります。APIC は 1 台ずつ更新します（片方が終わるまでもう片方は待つ）"});
  if(g.graceful){ const sp=afwSwOf(net,a.id).filter(function(d){ return d.aci.k==="spine"; }).map(function(d){ const n=afwNodeOf(P,d); return n?+n.id:null; });
    if(sp.length&&sp.every(function(id){ return g.nodes.indexOf(id)>=0; })) out.push({s:"ng",t:"Graceful",d:"Graceful を使うときは、ポッドのスパインを全部同じグループにできません"}); }
  return out; }
function afwValHtml(L){ const ic={ok:"✔",wn:"⚠",ng:"✖",in:"ℹ"}; return '<div class="afw-val">'+L.map(function(x){ return '<div class="afw-v '+x.s+'"><b>'+ic[x.s]+'</b><span><em>'+esc(x.t)+'</em>'+esc(x.d)+'</span></div>'; }).join("")+'</div>'+apHint("（シミュレーター）事前の検証の項目は、実機の検証をもとにした一部です。✖ があると先に進めません。⚠ は確かめたうえで進められます"); }

/* ---------- 操作（GUI と組み立てとテストが同じものを使う） ---------- */
function afwDo(net,a,k,o){ const P=a.aci.pol, F=afwOf(P), now=afwNow(); o=o||{};
  if(k==="imgAdd"){ const f=F.pc.filter(function(x){ return x.path===o.path; })[0]; if(!f) return "ファイルが見つかりません"; const t=afwParse(f.name); if(!t) return "ACI のイメージではありません（aci-apic-dk9…iso か aci-n9000-dk9…bin）";
    if(F.imgs.some(function(i){ return i.nm===t.nm&&i.st!=="Failed"; })) return "同じイメージがもうあります";
    F.imgs=F.imgs.filter(function(i){ return i.nm!==t.nm; }); F.imgs.push({nm:t.nm,file:f.name,type:t.type,ver:t.ver,size:f.size,md5:f.bad?null:f.md5,bad:!!f.bad,st:"Downloading",pct:0,t0:now,src:f.path});
    afwHist(P,"イメージ "+f.name+" の取り込みを始めました（Local："+f.path+"）"); return null; }
  if(k==="imgDel"){ const n0=F.imgs.length; F.imgs=F.imgs.filter(function(i){ return i.nm!==o.nm; }); if(F.imgs.length===n0) return "イメージがありません"; afwHist(P,"イメージ "+o.nm+" を削除しました"); return null; }
  if(k==="export"){ if(!apName(o.name)) return "名前は英数字で"; const d=new Date(now), p=function(n){ return String(n).padStart(2,"0"); };
    const file="ce2_"+o.name+"-"+d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+"-"+p(d.getMinutes())+"-"+p(d.getSeconds())+".tar.gz";
    F.exports=F.exports.filter(function(e){ return e.name!==o.name; }); F.exports.push({name:o.name,fmt:o.fmt||"json",snap:o.snap!==false,ts:now,file:file,st:"Success"}); afwHist(P,"設定のバックアップを取りました（"+file+"）"); return null; }
  if(k==="ctlInstall"){ if(/Installing|Rebooting/.test(F.ctrl.st)) return "APIC はもう更新中です"; const L=afwValCtrl(net,a,o.ver); if(L.some(function(x){ return x.s==="ng"; })) return "事前の検証で ✖ があります";
    F.ctrl={st:"Installing",tgt:o.ver,from:afwVer(a),t0:now,pct:0}; afwHist(P,"APIC の更新を始めました（"+afwVer(a)+" → "+o.ver+"）"); return null; }
  if(k==="grpSave"){ const g={name:o.name,nodes:(o.nodes||[]).map(Number).sort(function(x,y){ return x-y; }),ver:o.ver,graceful:!!o.graceful,run:o.run||"pause-never",ns:{},st:""};
    if(!apName(g.name)) return "グループの名前は英数字で"; if(F.groups.some(function(x){ return x.name===g.name&&x.name!==o.edit; })) return "同じ名前のグループがあります";
    const L=afwValSw(net,a,g,o.edit); if(L.some(function(x){ return x.s==="ng"; })) return "事前の検証で ✖ があります";
    F.groups=F.groups.filter(function(x){ return x.name!==o.edit&&x.name!==g.name; });
    g.nodes.forEach(function(id){ g.ns[id]={st:"Downloading",pct:0,t0:now,why:""}; }); g.st="Downloading"; F.groups.push(g); F.groups.sort(function(x,y){ return x.name<y.name?-1:1; });
    afwHist(P,"更新グループ "+g.name+"（"+g.nodes.join("・")+"）でイメージのダウンロードを始めました（Begin Download）"); return null; }
  if(k==="grpInstall"){ const g=F.groups.filter(function(x){ return x.name===o.name; })[0]; if(!g) return "グループがありません";
    const ready=Object.keys(g.ns).filter(function(id){ return g.ns[id].st==="Ready to Install"; }); if(!ready.length) return "Ready to Install のノードがありません";
    ready.forEach(function(id){ g.ns[id].st="Queued"; g.ns[id].why=""; }); g.st="Upgrading"; afwHist(P,"更新グループ "+g.name+" のインストールを始めました（Begin Install）"); return null; }
  if(k==="grpDel"){ const g=F.groups.filter(function(x){ return x.name===o.name; })[0]; if(!g) return "グループがありません"; if(Object.keys(g.ns).some(function(id){ return /Upgrading|Rebooting/.test(g.ns[id].st); })) return "更新中のノードがあるので消せません";
    F.groups=F.groups.filter(function(x){ return x.name!==o.name; }); afwHist(P,"更新グループ "+o.name+" を削除しました"); return null; }
  if(k==="gir"||k==="commission"){ const dv=afwDevById(net,a.id,o.id); if(!dv) return "ノードがありません"; if(k==="gir"&&dv.aci.gir) return "もうメンテナンス モードです"; if(k==="commission"&&!dv.aci.gir) return "メンテナンス モードではありません";
    net.afwGir(dv.id,k==="gir"); afwHist(P,"ノード "+o.id+" を"+(k==="gir"?"メンテナンス モード（GIR）にしました":"メンテナンス モードから戻しました（Commission）")); return null; }
  return "unknown"; }

/* ---------- 版の表示：スイッチの show version と、機器の型番の行 ---------- */
(function(){ CMDS.forEach(function(c){ if(!c.acik) return; const f0=c.fn; c.fn=function(s){ const v0=ACI.swVer; try{ ACI.swVer=afwVer(s.dv); return f0.apply(this,arguments); } finally{ ACI.swVer=v0; } }; }); })();
(function(){ if(typeof devModel!=="function") return; const m0=devModel; devModel=function(d){ if(aciOf(d)==="apic"){ const v0=ACI.ver; try{ ACI.ver=afwVer(d); return m0.apply(this,arguments); } finally{ ACI.ver=v0; } }
  if(aciSw(d)){ const v0=ACI.swVer; try{ ACI.swVer=afwVer(d); const r=m0.apply(this,arguments); return d.aci.gir?r+" · GIR":d.aci.fwOff?r+" · 更新中":r; } finally{ ACI.swVer=v0; } } return m0.apply(this,arguments); }; })();
