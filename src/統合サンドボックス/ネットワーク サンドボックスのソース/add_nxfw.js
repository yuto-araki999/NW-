/* =====================================================================
   Sandbox V36 — Cisco Nexus 9000（NX-OS）のソフトウェア更新：install all
   bootflash:・usb1: のファイル（dir・copy・delete・show file … md5sum）、show install all impact、install all nxos（disruptive：設定を保存して再起動）、
   show boot・boot nxos（次に起動するファイル）、reload は boot の変数のファイルで起動する
   ファイル名は NX-OS 10.x の 64 ビットのイメージ（Cloud Scale：nxos64-cs、Silicon One：nxos64-msll）。大きさ・MD5・bootflash の大きさはラボ用の値
   ISSU（install all … non-disruptive）は、このサンドボックスではまねしていない（シミュレーターの注記で知らせる）
   新しい番号で作ったので、テンプレートは _renum:1・_renum2:1
   ===================================================================== */
var NXF_SKEW=0;
function nxfNow(){ return Date.now()+NXF_SKEW; }
var NXF_T={boot:10000,copy:0};
var NXF_IMG={"nxos64-cs.10.3.4a.M.bin":{ver:"10.3(4a)",plat:"cs",size:2198766080,md5:"1e7c40a9d3b85f62c0a4e917b6d2f38c"},
  "nxos64-cs.10.4.4.M.bin":{ver:"10.4(4)",plat:"cs",size:2363031552,md5:"6b3e9f0c2a71d58e4c09ab7f13d2e865"},
  "nxos64-msll.10.4.4.M.bin":{ver:"10.4(4)",plat:"msll",size:2105540608,md5:"a92d06c7e1f4b3580d6c2e19f7ab4d03"},
  "nxos64-cs.10.2.5.M.bin":{ver:"10.2(5)",plat:"cs",size:2093219840,md5:"0d4a7e2b91c6f3058e1d7a4c2b9f6e10"},
  "nxos.9.3.12.bin":{ver:"9.3(12)",plat:"legacy",size:1987051520,md5:"57e0b2c4d9a1f7638e0c5b2a4d1f9e73"}};
var NXF_CAP=7500000000;   /* bootflash（ラボ用の値） */
function nxfOf(dv){ if(!dv||!dv.nx) return null; const F=dv.nx.fw||(dv.nx.fw={}); if(!F.ver){ F.ver=NX_VER; F.boot="nxos64-cs.10.3.4a.M.bin"; F.nextRun=F.boot; F.nextSaved=F.boot; F.bf={}; F.bf[F.boot]={size:NXF_IMG[F.boot].size,t:Date.UTC(2026,8,30,17,10,0)}; F.usb={}; F.hist=[]; } return F; }
function nxfMd5(F,where,f){ const x=(where==="usb1"?F.usb:F.bf)[f]; if(!x) return null; return x.md5||(NXF_IMG[f]||{}).md5||"0".repeat(32); }
function nxfUsed(F){ return Object.keys(F.bf).reduce(function(a,k){ return a+F.bf[k].size; },0)+4096; }
function nxfFree(F){ return Math.max(0,NXF_CAP-nxfUsed(F)); }
function nxfMon(t){ const d=new Date(t), M=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"], p=function(n){ return String(n).padStart(2,"0"); }; return M[d.getMonth()]+" "+p(d.getDate())+" "+p(d.getHours())+":"+p(d.getMinutes())+":"+p(d.getSeconds())+" "+d.getFullYear(); }
function nxfPath(s){ const m=/^(bootflash|usb1):\/{0,3}(.*)$/.exec(String(s||"")); return m?{fs:m[1],f:m[2]}:null; }
function nxfPlat(dv){ return "cs"; }   /* N9K-C93180YC-FX・N9K-C9336C-FX2 は Cloud Scale */
/* ファイルの中身で見分ける（MD5 が同じなら、名前がちがっても同じイメージ） */
function nxfImgOf(x,f){ if(x&&x.md5){ const k=Object.keys(NXF_IMG).filter(function(n){ return NXF_IMG[n].md5===x.md5; })[0]; if(k) return NXF_IMG[k]; } return NXF_IMG[String(f).replace(/_\d+(\.bin)$/,"$1")]||null; }
function nxfChk(dv,f){ const F=nxfOf(dv), x=F.bf[f], I=nxfImgOf(x,f);
  if(!x) return {ok:false,msg:"% （シミュレーター）bootflash:/"+f+" がありません"};
  if(!I||I.plat!==nxfPlat(dv)) return {ok:false,step:2,msg:"（シミュレーター）Image type check failed: この機種（"+(dv.nx.model||NX_MODEL)+"）のイメージではありません（Cloud Scale の機種は nxos64-cs のイメージ）"};
  if(x.bad||x.size!==I.size) return {ok:false,step:1,msg:"（シミュレーター）Image verification failed: ファイルが壊れているか、最後までコピーされていません（"+x.size+" バイト。MD5 "+nxfMd5(F,"bf",f)+"）"};
  return {ok:true,ver:I.ver}; }
function nxfImpact(dv,f,nd){ const F=nxfOf(dv), c=nxfChk(dv,f), bar="[####################] 100% -- ", L=["Installer will perform impact only check. Please wait.",""];
  L.push('Verifying image bootflash:/'+f+' for boot variable "nxos".',bar+(c.ok||c.step!==1?"SUCCESS":"FAIL"),""); if(!c.ok&&c.step===1) return {ok:false,L:L.concat([c.msg])};
  L.push("Verifying image type.",bar+(c.ok?"SUCCESS":"FAIL"),""); if(!c.ok) return {ok:false,L:L.concat([c.msg])};
  L.push('Preparing "nxos" version info using image bootflash:/'+f+'.',bar+"SUCCESS","",'Preparing "bios" version info using image bootflash:/'+f+'.',bar+"SUCCESS","","Performing module support checks.",bar+"SUCCESS","","Notifying services about system upgrade.",bar+"SUCCESS","","",
    "Compatibility check is done:","Module  bootable          Impact  Install-type  Reason","------  --------  --------------  ------------  ------","     1       yes      disruptive         reset  "+(nd?"（シミュレーター）ISSU はまねしていません":"Default upgrade is not hitless"),"","",
    "Images will be upgraded according to following table:","Module       Image                  Running-Version(pri:alt)           New-Version  Upg-Required","------  ----------  ----------------------------------------  --------------------  ------------",
    "     1        nxos"+" ".repeat(42-F.ver.length)+F.ver+" ".repeat(22-c.ver.length)+c.ver+"           "+(F.ver===c.ver?" no":"yes"),"     1        bios       v05.47(04/28/2022):v05.43(11/22/2020)    v05.47(04/28/2022)            no","");
  if(nd) L.push(nxSim("このサンドボックスでは ISSU（non-disruptive）はまねしていません。vPC のペアは disruptive（再起動）で 1 台ずつあげます"));
  return {ok:true,L:L,ver:c.ver}; }
/* 起動：次に起動するファイル（保存した boot の変数）。ファイルがない・壊れているときは、いまのファイル */
function nxfBootFile(dv){ const F=nxfOf(dv), n=F.nextSaved; if(n&&F.bf[n]&&nxfChk(dv,n).ok) return n; return F.boot; }
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d);
  if(dv&&nxDev(dv)&&dv.nx.fw){ const F=dv.nx.fw, b=nxfBootFile(dv); F.boot=b; const I=nxfImgOf(F.bf[b],b); F.ver=I?I.ver:F.ver; }
  return r0.apply(this,arguments); }; })();
(function(){ const s0=Net.prototype.nxSave; Net.prototype.nxSave=function(d){ const r=s0.apply(this,arguments); const dv=this.dev(d), F=nxfOf(dv); if(F) F.nextSaved=F.nextRun; return r; }; })();
function nxfWith(dv,fn){ const v0=NX_VER; try{ const F=nxfOf(dv); if(F) NX_VER=F.ver; return fn(); } finally{ NX_VER=v0; } }
/* 時計：install all の再起動 */
Net.prototype.nxfTick=function(){ const net=this, now=nxfNow(); let busy=false;
  net.data.devs.forEach(function(dv){ if(!nxDev(dv)||!dv.nx.fw||!dv.nx.fw.bootAt) return; busy=true; if(now<dv.nx.fw.bootAt) return; const F=dv.nx.fw; delete F.bootAt; delete dv.off; net.reloadDev(dv.id);
    F.hist.unshift({t:now,msg:"Install has been successful. 起動しました（"+F.ver+"）"}); try{ net.recompute(); if(typeof renderCanvas==="function") renderCanvas(); }catch(e){} });
  return busy; };
Net.prototype.nxfArm=function(){ const net=this; if(net._nxfTm) return; net._nxfTm=setInterval(function(){ let b=false; try{ b=net.nxfTick(); }catch(e){ if(typeof console!=="undefined") console.error(e); } if(!b){ clearInterval(net._nxfTm); net._nxfTm=null; } },1000); };
(function(){ const r0=Net.prototype.recompute; Net.prototype.recompute=function(){ const V=r0.apply(this,arguments); try{ if(!this._nxfTm&&this.data&&this.data.devs&&this.data.devs.some(function(d){ return d.nx&&d.nx.fw&&d.nx.fw.bootAt; })) this.nxfArm(); }catch(e){} return V; }; })();

/* ---------- CLI ---------- */
(function(){ const r0=NxShell.prototype.run; NxShell.prototype.run=function(line,pr){ const net=this.net, dv=net.dev(this.id), self=this; if(!dv||dv.off) return r0.apply(this,arguments); const F=nxfOf(dv);
  let t=String(line).trim().replace(/\s+/g," "); if(/^do /.test(t)&&this.mode!=="exec") t=t.slice(3); let m;
  const dirL=function(fs){ const D=fs==="usb1"?F.usb:F.bf, L=[]; if(fs==="bootflash") L.push("       4096    "+nxfMon(Date.UTC(2026,8,30,17,10,0))+"  .rpmstore/");
    Object.keys(D).sort().forEach(function(k){ L.push(String(D[k].size).padStart(11)+"    "+nxfMon(D[k].t)+"  "+k); });
    const used=fs==="usb1"?Object.keys(D).reduce(function(a,k){ return a+D[k].size; },0):nxfUsed(F), tot=fs==="usb1"?15728640000:NXF_CAP;
    return L.concat(["","Usage for "+fs+"://sup-local"," "+used+" bytes used"," "+(tot-used)+" bytes free"," "+tot+" bytes total"]); };
  if(this.mode==="exec"||/^(dir|show (install|file|boot|version))\b/.test(t)){
    if((m=/^dir( (bootflash|usb1):\/{0,3})?$/.exec(t))) return dirL(m[2]||"bootflash");
    if((m=/^copy (usb1|bootflash):\/{0,3}(\S+) (bootflash|usb1):\/{0,3}(\S*)$/.exec(t))&&this.mode==="exec"){ const src=m[1]==="usb1"?F.usb:F.bf, dst=m[3]==="usb1"?F.usb:F.bf, f=m[2], to=m[4]||m[2], x=src[f];
      if(!x) return ["% （シミュレーター）"+m[1]+":"+f+" がありません（dir "+m[1]+": で確かめます）"]; if(src===dst&&f===to) return ["% （シミュレーター）同じファイルです"];
      if(m[3]==="bootflash"&&nxfFree(F)+(F.bf[to]?F.bf[to].size:0)<x.size) return ["Copy progress  31% "+Math.round(nxfFree(F)/1048576)+"MB","%Error: No space left on device（シミュレーター：bootflash の空きは "+nxfFree(F)+" バイト、ファイルは "+x.size+" バイト）"];
      dst[to]=Object.assign({},x,{t:nxfNow()}); return ["Copy progress 100% "+Math.round(x.size/1048576)+"MB","Copy complete, now saving to disk (please wait)...","Copy complete."]; }
    if((m=/^show file (bootflash|usb1):\/{0,3}(\S+) md5sum$/.exec(t))){ const h=nxfMd5(F,m[1],m[2]); return h?[h]:["% （シミュレーター）"+m[1]+":"+m[2]+" がありません"]; }
    if((m=/^delete (bootflash|usb1):\/{0,3}(\S+)( no-prompt)?$/.exec(t))&&this.mode==="exec"){ const D=m[1]==="usb1"?F.usb:F.bf, f=m[2]; if(!D[f]) return ["% （シミュレーター）"+m[1]+":"+f+" がありません"];
      if(m[1]==="bootflash"&&f===F.boot) return ["% （シミュレーター）いま動いているイメージ（"+f+"）は消せません"];
      const go=function(){ delete D[f]; if(F.nextRun===f) F.nextRun=F.boot; };
      if(m[3]){ go(); return []; } this.pend={prompt:'Do you want to delete "/'+f+'" ? (yes/no/abort)   [y] ',fn:function(a){ if(/^(y|yes|)$/i.test(String(a).trim())) go(); }}; return []; }
    if((m=/^show install all impact nxos bootflash:\/{0,3}(\S+)( non-disruptive)?$/.exec(t))) return nxfImpact(dv,m[1],!!m[2]).L;
    if(t==="show install all status"){ return F.hist.length?F.hist.slice(0,12).reverse().map(function(h){ return nxfMon(h.t)+"  "+h.msg; }):["There is no install all operation in progress, and no install all history."]; }
    if(t==="show boot"){ return ["Current Boot Variables:","","sup-1","NXOS variable = bootflash:/"+F.boot,"Boot POAP Disabled","","Boot Variables on next reload:","","sup-1","NXOS variable = bootflash:/"+(nxfBootFile(dv)===F.nextSaved?F.nextSaved:F.boot),"Boot POAP Disabled"]; }
    if((m=/^install all nxos bootflash:\/{0,3}(\S+)( non-disruptive)?$/.exec(t))&&this.mode==="exec"){ const f=m[1], I=nxfImpact(dv,f,!!m[2]);
      const L=I.L.map(function(x){ return x.replace("Installer will perform impact only check. Please wait.","Installer will perform compatibility check first. Please wait."); });
      if(!I.ok){ F.hist.unshift({t:nxfNow(),msg:"Install all failed: "+f}); return L.concat(["","Install has failed. Return code 0x40930011（シミュレーター）."]); }
      if(I.ver===F.ver&&F.boot===f) return L.concat(["","（シミュレーター）もうこの版で動いています。"]);
      this.print(L); this.pend={prompt:"Switch will be reloaded for disruptive upgrade.\nDo you want to continue with the installation (y/n)?  [n] ",fn:function(a){ if(!/^y/i.test(String(a).trim())){ self.print("Install is aborted."); return; }
        const bar="[####################] 100% -- SUCCESS"; net.nxSave(self.id); F.nextRun=f; F.nextSaved=f; F.hist.unshift({t:nxfNow(),msg:"Install all currently is in progress: "+f});
        self.print(["Install is in progress, please wait.","","Performing runtime checks.",bar,"","Setting boot variables.",bar,"","Performing configuration copy.",bar,"","Module 1: Refreshing compact flash and upgrading bios/loader/bootrom.","Warning: please do not remove or power off the module at this time.",bar,"","","Finishing the upgrade, switch will reboot in 10 seconds."]);
        dv.off=true; F.bootAt=nxfNow()+NXF_T.boot; self.mode="exec"; net.recompute(); net.nxfArm(); if(typeof renderCanvas==="function") try{ renderCanvas(); }catch(e){} }}; return []; } }
  if(this.mode==="config"&&(m=/^(no )?boot nxos( bootflash:\/{0,3}(\S+))?$/.exec(t))){ if(m[1]){ F.nextRun=F.boot; return []; } const f=m[3]; if(!f) return ["% Incomplete command"]; if(!F.bf[f]) return ["% （シミュレーター）bootflash:/"+f+" がありません"];
    F.nextRun=f; return ["Performing image verification and compatibility check, please wait....",nxSim("copy running-config startup-config で保存すると、次の reload からこのファイルで起動します")]; }
  return nxfWith(dv,function(){ return r0.call(self,line,pr); }); }; })();
(function(){ const v0=nxShowVersion; nxShowVersion=function(net,dv){ const F=nxfOf(dv); const L=nxfWith(dv,function(){ return v0(net,dv); }); if(F){ const i=L.indexOf("  NXOS: version "+F.ver); if(i>=0) L.splice(i+1,0,"  NXOS image file is: bootflash:///"+F.boot); } return L.map(function(x){ return x.replace("（ライセンスの文・ファイル名・メモリなどは省略）","（ライセンスの文・メモリなどは省略）"); }); }; })();
(function(){ const m0=devModel; devModel=function(d){ const r=m0.apply(this,arguments); try{ if(nxDev(d)) return r+" · NX-OS "+nxfOf(d).ver+(d.off&&d.nx.fw.bootAt?"（再起動中）":""); }catch(e){} return r; }; })();
NX_CMDS.exec=NX_CMDS.exec.concat(["delete","dir","install"]).sort(); NX_CMDS.config=NX_CMDS.config.concat(["boot"]).sort();

/* ---------- テンプレート：お題 233（Nexus の NX-OS を更新する）と障害対応 234-1〜5 ---------- */
var NXFT_USB={"nxos64-cs.10.4.4.M.bin":NXF_IMG["nxos64-cs.10.4.4.M.bin"]};
function nxfBase(B,o){ o=o||{}; nxBase238(B,"fixed"); const N=B.net, now=Date.now();
  N.data.devs.forEach(function(dv){ if(!nxDev(dv)) return; const F=nxfOf(dv); F.usb={}; Object.keys(o.usb||NXFT_USB).forEach(function(k){ const I=(o.usb||NXFT_USB)[k]; F.usb[k]={size:I.size,md5:I.md5,bad:!!I.bad,t:now-2*86400000}; }); });
  if(o.full){ const F=nxfOf(N.dev(o.full)); F.bf["nxos.9.3.12.bin"]={size:NXF_IMG["nxos.9.3.12.bin"].size,t:Date.UTC(2024,2,10,1,0,0)}; F.bf["nxos64-cs.10.2.5.M.bin"]={size:NXF_IMG["nxos64-cs.10.2.5.M.bin"].size,t:Date.UTC(2025,3,6,1,0,0)}; F.bf["showtech_LEAF1_20261120.tar.gz"]={size:510656512,t:Date.UTC(2026,10,20,5,0,0),md5:"3f0e9a7c21b8d4e65a0f1c7b9e2d48a6"}; }
  N.recompute(); }
var NXFT_STEPS=["LEAF1・LEAF2：show version・show vpc・dir bootflash:・show boot","SRV1：ping -c 3 192.168.10.12（SRV2）・192.168.20.13（SRV3）"];
var NXFT_TPL=[{id:"odai3009",_renum:1,_renum2:1,name:"お題 233 Nexus の NX-OS を更新する（install all・vPC のペアを 1 台ずつ）",tag:"お題",
 desc:"お題 247 でつくったデータセンターの Nexus（SPINE1・LEAF1〜3、いまは NX-OS 10.3(4a)）を 10.4(4) にあげます。イメージ（nxos64-cs.10.4.4.M.bin、Cisco のページの MD5 は 6b3e9f0c2a71d58e4c09ab7f13d2e865）は、各スイッチに挿した USB メモリ（usb1:）にあります。ログインは admin／"+NX_ADMPW+"。"+
  "①事前確認：show version・show vpc（peer adjacency formed ok・consistency success）・dir bootflash:（空き）、SRV1 から SRV2・SRV3 に ping ②各スイッチで copy usb1:nxos64-cs.10.4.4.M.bin bootflash: と show file bootflash:nxos64-cs.10.4.4.M.bin md5sum（Cisco の値と比べる） ③show install all impact nxos bootflash:nxos64-cs.10.4.4.M.bin で影響（disruptive）を見る"+
  " ④LEAF1 で install all nxos bootflash:nxos64-cs.10.4.4.M.bin（y）。再起動のあいだも SRV1 から SRV2 に届くこと（LEAF2 が vPC を引き受ける）を確かめる ⑤LEAF1 が戻り、show vpc がそろってから LEAF2 を同じように ⑥LEAF3・SPINE1 は止まる時間がある（LEAF3 のサーバー、リーフどうしの通信）ので、作業の窓で 1 台ずつ ⑦4 台の show version が 10.4(4)、show boot が新しいファイル、vPC と ping が戻れば完成です。",
 build:function(B){ nxfBase(B,{}); },
 notes:odaiNote(-300,-330,["お題 233 Nexus の NX-OS の更新（install all）","","① show version・show vpc・dir bootflash:","② copy usb1:nxos64-cs.10.4.4.M.bin bootflash:","   show file bootflash:… md5sum","③ show install all impact nxos bootflash:…","④ LEAF1：install all nxos bootflash:…（y）","   SRV1 → SRV2 が届くか","⑤ LEAF1 が戻って vPC がそろってから LEAF2","⑥ LEAF3・SPINE1（止まる時間あり）","","確かめ方："].concat(NXFT_STEPS))}];
var NXFT_TS=[
["1","LEAF1 にイメージをコピーできない","データセンターの運用から：「LEAF2 にはコピーできた。LEAF1 で copy usb1:nxos64-cs.10.4.4.M.bin bootflash: をすると、途中でエラーになる」。メモ：「LEAF1 は 2 年前から何度か版をあげている」。",
 function(B){ nxfBase(B,{full:"l1"}); },null,["LEAF1：dir bootflash:・show boot","LEAF2：dir bootflash:（比べる）"]],
["2","install all が最初の確認で止まる","データセンターの運用から：「LEAF1 にイメージをコピーして install all をしたら、最初の確認で FAIL になって止まる。コピーのときにエラーは出なかった。USB メモリは、別の担当者がダウンロードして作ったもの」。その担当者から：「1 回目のダウンロードは途中で切れたので、やり直した」。",
 function(B){ const I=NXF_IMG["nxos64-cs.10.4.4.M.bin"], u={}; u["nxos64-cs.10.4.4.M.bin"]={size:1287651328,md5:"c5d81e0f3a7b2964e1f0d8a3b6c7e252",bad:true}; u["nxos64-cs.10.4.4.M_1.bin"]={size:I.size,md5:I.md5}; nxfBase(B,{usb:u}); const F=nxfOf(B.net.dev("l1")); F.bf["nxos64-cs.10.4.4.M.bin"]={size:1287651328,md5:"c5d81e0f3a7b2964e1f0d8a3b6c7e252",bad:true,t:Date.now()-1800000}; },null,
 ["LEAF1：install all の出力（FAIL の行）","LEAF1：show file bootflash:nxos64-cs.10.4.4.M.bin md5sum・dir bootflash:","Cisco のページの値：大きさ 2363031552 バイト・MD5 6b3e9f0c2a71d58e4c09ab7f13d2e865"]],
["3","LEAF2 の install all を、いま始めてよいか","データセンターの運用から：「LEAF1 で install all を始めて、y を押した。待ち時間がもったいないので、LEAF2 も今すぐ install all したい。始めてよいか見てほしい」。",
 function(B){ nxfBase(B,{}); },function(N){ const dv=N.dev("l1"), F=nxfOf(dv); F.bf["nxos64-cs.10.4.4.M.bin"]={size:NXF_IMG["nxos64-cs.10.4.4.M.bin"].size,t:Date.now()-600000}; const F2=nxfOf(N.dev("l2")); F2.bf["nxos64-cs.10.4.4.M.bin"]={size:NXF_IMG["nxos64-cs.10.4.4.M.bin"].size,t:Date.now()-500000};
   N.nxSave("l1"); F.nextRun=F.nextSaved="nxos64-cs.10.4.4.M.bin"; F.hist.unshift({t:nxfNow(),msg:"Install all currently is in progress: nxos64-cs.10.4.4.M.bin"}); dv.off=true; F.bootAt=nxfNow()+3*NXF_T.boot; N.recompute(); N.nxfArm(); },["LEAF2：show vpc（peer の状態）","LEAF1 の状態（構成図・コンソール）","SRV1：ping -c 3 192.168.10.12"]],
["4","reload したのに版が変わらない","データセンターの運用から：「LEAF1 に新しいイメージ（nxos64-cs.10.4.4.M.bin）をコピーして、昨夜 reload した。けさ show version を見たら 10.3(4a) のまま」。",
 function(B){ nxfBase(B,{}); const N=B.net, dv=N.dev("l1"), F=nxfOf(dv); F.bf["nxos64-cs.10.4.4.M.bin"]={size:NXF_IMG["nxos64-cs.10.4.4.M.bin"].size,t:Date.now()-12*3600000}; dv.nxBoot=Date.now()-9*3600000; },null,["LEAF1：show version・show boot・dir bootflash:"]],
["5","install all が Verifying image type で止まる","データセンターの運用から：「USB メモリのイメージを LEAF1 にコピーして install all をしたら、Verifying image type で FAIL になった。ファイルの名前に 10.4.4 とあるので、版はまちがっていないはず」。",
 function(B){ const u={}; u["nxos64-msll.10.4.4.M.bin"]=NXF_IMG["nxos64-msll.10.4.4.M.bin"]; u["nxos64-cs.10.4.4.M.bin"]=NXF_IMG["nxos64-cs.10.4.4.M.bin"]; nxfBase(B,{usb:u}); const F=nxfOf(B.net.dev("l1")); F.bf["nxos64-msll.10.4.4.M.bin"]={size:NXF_IMG["nxos64-msll.10.4.4.M.bin"].size,t:Date.now()-1800000}; },null,
 ["LEAF1：install all の出力・dir bootflash:・dir usb1:","LEAF1：show version（Hardware の機種）"]]];
NXFT_TS.forEach(function(x){ const no="234-"+x[0];
  NXFT_TPL.push({id:"ts3010_"+x[0],_renum:1,_renum2:1,name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 233（Nexus の NX-OS を更新する）の途中の形に、この申告の障害を入れてあります。ログインは admin／"+NX_ADMPW+"］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:x[4]||null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-300,-330,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[5]).concat(["","確かめ方："].concat(NXFT_STEPS)))}); });
TS_TPL.push.apply(TS_TPL,NXFT_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,NXFT_TPL);
