/* =====================================================================
   Sandbox V18 — IOS XE のバージョンアップ（Catalyst 9300 スタック・9200L）
   flash（スタックの台ごと）・dir・copy tftp:/usbflash0: → flash:・verify /md5・delete・more
   install add file … [activate [auto-abort-timer N]] [commit] [prompt-level none]・install activate・install commit・install abort・install remove inactive
   show install summary|active|inactive|committed|uncommitted・show boot・boot system（設定）・boot manual
   再起動で ROMMON の BOOT 変数を前から順に見て起動する（packages.conf ＝ INSTALL モード、.bin ＝ BUNDLE モード）
   自動ロールバックのタイマー（既定 120 分）：commit しないまま過ぎると元の版に戻して再起動する
   出力は Cisco のリリースノート（Catalyst 9300 17.12.x の Upgrading in Install Mode）・技術資料・コミュニティの実機出力に合わせた。
   ファイルの大きさ・MD5・ビルド番号などはラボ用の値（17.12.01 の .pkg の大きさはリリースノートの値）。
   ===================================================================== */
const XE_FAM={
  std:{bin:"cat9k_iosxe",pk:"cat9k",img:"CAT9K_IOSXE",total:11353194496,hidden:1160000000,rom0:"17.6.1r[FC2]",
    names:["cc_srdriver","espbase","guestshell","lni","rpbase","sipbase","sipspa","srdriver","webui","wlc","rpboot"]},
  lite:{bin:"cat9k_lite_iosxe",pk:"cat9k_lite",img:"CAT9K_LITE_IOSXE",total:1957167104,hidden:160000000,rom0:"17.6.1r[FC2]",
    names:["rpbase","srdriver","webui","rpboot"]}};
const XE_REL={
  "17.03.03":{code:"Amsterdam",l:"17.3.3",fc:"fc7",cy:"2021",built:"Thu 04-Mar-21 12:49",rom:"17.3.1r[FC2]",bld:"17.03.03.0.4762"},
  "17.06.04":{code:"Bengaluru",l:"17.6.4",fc:"fc1",cy:"2022",built:"Wed 07-Sep-22 13:16",rom:"17.6.1r[FC2]",bld:"17.06.04.0.5410"},
  "17.12.01":{code:"Dublin",l:"17.12.1",fc:"fc1",cy:"2023",built:"Thu 20-Jul-23 01:08",rom:"17.12.1r",bld:"17.12.01.0.1452"}};
/* 大きさ（バイト）。std 17.12.01 の .pkg はリリースノート（dir flash:*.pkg）の値、.bin も同じ資料の値。ほかはラボ用 */
const XE_SZ={
  std:{"17.06.04":{bin:489721431,conf:7398,pk:{cc_srdriver:2028488,espbase:68113348,guestshell:13256,lni:9220,rpbase:340931524,sipbase:24889284,sipspa:20374468,srdriver:2925508,webui:12961728,wlc:13248,rpboot:23986043}},
       "17.12.01":{bin:601216545,conf:7406,pk:{cc_srdriver:25711568,espbase:78484428,guestshell:1598412,lni:13252,rpbase:404153288,sipbase:27681740,sipspa:52224968,srdriver:31130572,webui:14783432,wlc:9160,rpboot:31657374}}},
  lite:{"17.03.03":{bin:439817216,conf:4910,pk:{rpbase:392126464,srdriver:4133912,webui:11031572,rpboot:40648801}},
        "17.06.04":{bin:452112937,conf:4936,pk:{rpbase:401145856,srdriver:4718592,webui:13467648,rpboot:41209477}},
        "17.12.01":{bin:483417231,conf:4952,pk:{rpbase:431489024,srdriver:5114880,webui:15032320,rpboot:43517284}}}};
const XE_MD5={"cat9k_iosxe.17.12.01.SPA.bin":"8f7a1c0d5e2b9a64c3f18e7d0b5a2c91","cat9k_iosxe.17.06.04.SPA.bin":"5d1e9b3a07c4f2e86b1a9d0c3e7f5b24",
  "cat9k_lite_iosxe.17.12.01.SPA.bin":"3c9e0a7b41d2f58e6a0b7c3d9e1f2a48","cat9k_lite_iosxe.17.06.04.SPA.bin":"a04f6c2e9b7d1358e0c4a9f2b6d7e1c3","cat9k_lite_iosxe.17.03.03.SPA.bin":"61b8e2d0c9f4a7351e6d8b0a2c4f9e57"};
const XE_DIRS=[".installer","core",".prst","license_evlog","tech_support","guest-share",".rollback_timer","pnp-info",".images"];
const XE_T0=Date.UTC(2025,9,14,2,10,0);   /* いまの版（17.06.04）を入れた日 */

function xeDev(dv){ return !!dv&&dv.type==="l3switch"&&!!dv.stack&&!dv.vss&&!isChassis(dv); }
function xeFk(dv){ return dv&&dv.m9200?"lite":"std"; }
function xeBinName(fk,ver){ return XE_FAM[fk].bin+"."+ver+".SPA.bin"; }
function xeConfName(fk,ver){ return XE_FAM[fk].bin+"."+ver+".SPA.conf"; }
function xePkgName(fk,ver,n){ return XE_FAM[fk].pk+"-"+n+"."+ver+".SPA.pkg"; }
/* イメージのファイル名を読む：{fk, ver} */
function xeImgOf(name){ const m=/^(cat9k(?:_lite)?)_iosxe\.(\d\d\.\d\d\.\d\d\w*)\.SPA\.bin$/.exec(String(name||"")); if(!m) return null; return {fk:m[1]==="cat9k_lite"?"lite":"std",ver:m[2]}; }
function xePkgsSize(fk,ver){ const Z=XE_SZ[fk][ver]; if(!Z) return 0; return Object.keys(Z.pk).reduce(function(a,k){ return a+Z.pk[k]; },0)+Z.conf; }
/* TFTP サーバー・USB メモリに置くイメージ：中身は目印（XEIMG ファイル名 [CORRUPT]） */
function xeMarker(name,bad){ const I=xeImgOf(name), Z=I&&XE_SZ[I.fk][I.ver];
  return "XEIMG "+name+(bad?" CORRUPT":"")+"\n# ラボ用の IOS XE イメージ（中身はダミー）。大きさ "+(Z?(bad?Z.bin-73728:Z.bin):0)+" bytes"+(bad?"（途中で切れている）":"")+"\n"; }
function xeMarkerOf(text){ const m=/^XEIMG (\S+)( CORRUPT)?/.exec(String(text||"")); if(!m) return null; const I=xeImgOf(m[1]), Z=I&&XE_SZ[I.fk][I.ver]; if(!Z) return null;
  return {name:m[1],fk:I.fk,ver:I.ver,bad:!!m[2],sz:m[2]?Z.bin-73728:Z.bin}; }
function xeHex(seed){ let h=h32(seed), out=""; while(out.length<32){ h=h32(h.toString(16)+seed); out+=("00000000"+h.toString(16)).slice(-8); } return out.slice(0,32); }
function xeMd5(name,f){ if(f&&f.k==="bin"&&!f.bad&&XE_MD5[name]) return XE_MD5[name]; return xeHex(name+"|"+(f?f.sz:0)+(f&&f.bad?"|bad":"")); }

/* ---------- 状態 ---------- */
function xeSys(t){ return {nvram_config:{sz:2097152,t:t,k:"sys"},nvram_config_bkup:{sz:2097152,t:t,k:"sys"},"vlan.dat":{sz:3436,t:t,k:"sys"}}; }
function xePutPkgs(F,fk,ver,t){ const Z=XE_SZ[fk][ver]; Object.keys(Z.pk).forEach(function(n,i){ F[xePkgName(fk,ver,n)]={sz:Z.pk[n],t:t+i*1300,k:"pkg",ver:ver}; }); F[xeConfName(fk,ver)]={sz:Z.conf,t:t+16000,k:"conf",ver:ver}; }
function xePutPc(F,fk,ver,t){ F["packages.conf"]={sz:XE_SZ[fk][ver].conf,t:t,k:"pc",ver:ver}; }
function xeNew(dv){ const fk=xeFk(dv), X={v:1,fk:fk,run:{ver:"17.06.04",mode:"INSTALL",img:null},pc:"17.06.04",boot:["flash:packages.conf"],manual:false,rom:XE_FAM[fk].rom0,last:"Reload Command",st:{"17.06.04":"C"},timer:null,fl:{}};
  dv.stack.members.forEach(function(m){ const F=xeSys(XE_T0-86400000*400); xePutPkgs(F,fk,"17.06.04",XE_T0); xePutPc(F,fk,"17.06.04",XE_T0+17000); X.fl[m.n]=F; }); return X; }
function xeOf(dv){ if(!xeDev(dv)) return null; if(!dv.xe||dv.xe.v!==1) dv.xe=xeNew(dv);
  const X=dv.xe; dv.stack.members.forEach(function(m){ if(!X.fl[m.n]){ const F=xeSys(XE_T0-86400000*400); Object.keys(X.fl).slice(0,1).forEach(function(k){ Object.keys(X.fl[k]).forEach(function(n){ const f=X.fl[k][n]; if(f.k!=="bin") F[n]=Object.assign({},f); }); }); X.fl[m.n]=F; } }); return X; }
/* テンプレート用：o = {mode:"BUNDLE", ver, extra:[{ver,k:"pkgs"|"bin",t,bad}], boot:[…], bootCfg:["boot system …"], free:{n:bytes}} */
Net.prototype.xeSetup=function(id,o){ const dv=this.dev(id); if(!xeDev(dv)) return null; o=o||{}; const fk=xeFk(dv), ver=o.ver||"17.06.04", X=xeNew(dv); dv.xe=X; X.run.ver=ver; X.rom=o.rom||XE_REL[ver].rom||X.rom;
  if(o.mode==="BUNDLE"){ const bn=xeBinName(fk,ver); X.run.mode="BUNDLE"; X.run.img=bn; X.pc=null; X.st={}; X.boot=["flash:"+bn];
    dv.stack.members.forEach(function(m){ const F=xeSys(XE_T0-86400000*400); F[bn]={sz:XE_SZ[fk][ver].bin,t:XE_T0-3600000,k:"bin"}; X.fl[m.n]=F; }); }
  else if(ver!=="17.06.04"){ X.pc=ver; X.st={}; X.st[ver]="C"; dv.stack.members.forEach(function(m){ const F=xeSys(XE_T0-86400000*400); xePutPkgs(F,fk,ver,XE_T0); xePutPc(F,fk,ver,XE_T0+17000); X.fl[m.n]=F; }); }
  (o.extra||[]).forEach(function(e){ dv.stack.members.forEach(function(m){ const F=X.fl[m.n], t=e.t||XE_T0-86400000*30;
    if(e.k==="bin"){ const bn=xeBinName(fk,e.ver), Z=XE_SZ[fk][e.ver]; if(e.only&&e.only!==m.n) return; F[bn]={sz:e.bad?Z.bin-73728:Z.bin,t:t,k:"bin",bad:!!e.bad}; }
    else xePutPkgs(F,fk,e.ver,t); }); });
  if(o.boot) X.boot=o.boot.slice(); if(o.bootCfg){ dv.cfg.bootSys=o.bootCfg.slice(); if(dv.start) dv.start.bootSys=o.bootCfg.slice(); }
  if(o.st) X.st=Object.assign({},o.st); if(o.last) X.last=o.last; if(o.pc!==undefined) X.pc=o.pc;
  return X; };
function xeAct(net,dv){ const st=net.stackState?net.stackState(dv.id):null; return st&&st.act||dv.stack.members[0].n; }
function xeUp(net,dv){ const st=net.stackState(dv.id); return st.members.filter(function(m){ return m.up; }).map(function(m){ return m.n; }); }
function xeUsed(X,n,dv){ const F=X.fl[n]||{}; let u=Object.keys(F).reduce(function(a,k){ return a+F[k].sz; },0);
  if(dv&&dv.flash) Object.keys(dv.flash).forEach(function(k){ u+=String(dv.flash[k].text||"").length; }); return u; }
function xeFree(X,n,dv,net){ const isAct=net?xeAct(net,dv)===n:true; return Math.max(0,XE_FAM[X.fk].total-XE_FAM[X.fk].hidden-xeUsed(X,n,isAct?dv:null)); }
/* 時刻：機器の clock timezone で */
function xeTz(dv){ const tz=dv.cfg.tz; return tz?{off:(tz.h*60+(tz.h<0?-tz.m:tz.m))*60000,name:tz.name}:{off:0,name:"UTC"}; }
function xeDate(dv,t){ const z=xeTz(dv), d=new Date((t||Date.now())+z.off); return DOW[d.getUTCDay()]+" "+MON[d.getUTCMonth()]+" "+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+z.name+" "+d.getUTCFullYear(); }
function xeDirTime(dv,t){ const z=xeTz(dv), d=new Date(t+z.off), o=Math.abs(z.off/60000);
  return MON[d.getUTCMonth()]+" "+padL(d.getUTCDate(),2)+" "+d.getUTCFullYear()+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+(z.off<0?"-":"+")+p2(Math.floor(o/60))+":"+p2(o%60); }
function xeMembersStr(net,dv){ return xeUp(net,dv).join(" "); }

/* ---------- パス：flash: / bootflash: / flash-N: ---------- */
function xePath(net,dv,p){ const m=/^(flash|bootflash)(?:-(\d+))?:\/?(.*)$/i.exec(String(p||"").trim()); if(!m) return null;
  const n=m[2]?+m[2]:xeAct(net,dv); return {n:n,name:m[3],fs:(m[2]?"flash-"+m[2]:"flash")+":",own:!m[2]||+m[2]===xeAct(net,dv)}; }
function xeFsLabel(net,dv,n){ return n===xeAct(net,dv)?"flash:":"flash-"+n+":"; }
function xeInode(n,name){ return 98000+n*137000+(h32(name)%90000); }

/* ---------- dir ---------- */
function xeDir(s,arg){ const net=s.net, dv=s.dv, X=xeOf(dv); let a=arg||"flash:";
  if(/^usbflash0:/i.test(a)) return xeDirUsb(s,a);
  const P=xePath(net,dv,a); if(!P) return null;
  if(!X.fl[P.n]||xeUp(net,dv).indexOf(P.n)<0) return ["%Error opening "+P.fs+"/ (No such device)"];
  const F=X.fl[P.n], pat=P.name, rows=[];
  XE_DIRS.forEach(function(n,i){ rows.push({name:n,sz:4096,t:XE_T0-86400000*400+i*61000,dir:true}); });
  Object.keys(F).forEach(function(n){ rows.push({name:n,sz:F[n].sz,t:F[n].t}); });
  if(P.n===xeAct(net,dv)&&dv.flash) Object.keys(dv.flash).forEach(function(n){ rows.push({name:n,sz:String(dv.flash[n].text||"").length,t:dv.flash[n].t||Date.now()}); });
  let sel=rows, head=["Directory of "+xeFsLabel(net,dv,P.n)+"/"];
  if(pat){ if(pat.indexOf("*")>=0){ const re=new RegExp("^"+pat.replace(/[.+^${}()|[\]\\]/g,"\\$&").replace(/\*/g,".*")+"$"); sel=rows.filter(function(r){ return re.test(r.name); }); head=["Directory of "+xeFsLabel(net,dv,P.n)+"/"+pat,"","Directory of "+xeFsLabel(net,dv,P.n)+"/"]; }
    else { sel=rows.filter(function(r){ return r.name===pat; }); if(!sel.length) return ["%Error opening "+xeFsLabel(net,dv,P.n)+"/"+pat+" (No such file or directory)"]; } }
  sel.sort(function(x,y){ return y.t-x.t; });
  const L=head.concat([""]); sel.forEach(function(r){ L.push(padL(xeInode(P.n,r.name),6)+"  "+(r.dir?"drwx":"-rw-")+padL(r.sz,17)+"  "+xeDirTime(dv,r.t)+"  "+r.name); });
  if(!sel.length) L.push("No files in directory");
  L.push("",XE_FAM[X.fk].total+" bytes total ("+xeFree(X,P.n,dv,net)+" bytes free)"); return L; }
function xeDirUsb(s,a){ const U=(s.net.data.usb||{files:{}}).files, ks=Object.keys(U).sort(); let tot=0; const L=["","Directory of usbflash0:/",""];
  ks.forEach(function(k,i){ const f=U[k], M=xeMarkerOf(f.text), n=M?M.sz:String(f.text||"").length; tot+=n; L.push(padL(String(100+i*7+(h32(k)%5)),8)+"  -rw-"+padL(n,13)+"  "+xeDirTime(s.dv,f.t||Date.now())+"  "+k); });
  if(!ks.length) L.push("No files in directory"); L.push("","15728640000 bytes total ("+(15728640000-tot)+" bytes free)"); return L; }

/* ---------- more：packages.conf と <版>.conf ---------- */
function xeConfText(fk,ver){ const P=XE_FAM[fk].pk, L=[];
  [0,1].forEach(function(r){ L.push("boot rp "+r+" 0 rp_boot "+P+"-rpboot."+ver+".SPA.pkg","iso rp "+r+" 0 rp_base "+P+"-rpbase."+ver+".SPA.pkg","iso rp "+r+" 0 rp_daemons "+P+"-rpbase."+ver+".SPA.pkg");
    if(fk==="std") L.push("iso rp "+r+" 0 rp_wlc "+P+"-wlc."+ver+".SPA.pkg"); L.push("iso rp "+r+" 0 rp_webui "+P+"-webui."+ver+".SPA.pkg","iso rp "+r+" 0 srdriver "+P+"-srdriver."+ver+".SPA.pkg");
    if(fk==="std") L.push("iso rp "+r+" 0 guestshell "+P+"-guestshell."+ver+".SPA.pkg"); });
  return L; }
function xeMore(s,a){ const net=s.net, dv=s.dv, X=xeOf(dv), P=xePath(net,dv,a); if(!P) return null; const f=X.fl[P.n]&&X.fl[P.n][P.name]; if(!f) return null;
  if(f.k==="pc"||f.k==="conf") return xeConfText(X.fk,f.ver);
  if(f.k==="bin"||f.k==="pkg") return ["%Error opening "+xeFsLabel(net,dv,P.n)+"/"+P.name+" (Not a text file)"];   /* シミュレータ：中身は表示しない */
  return null; }

/* ---------- verify /md5 ---------- */
function xeVerify(s,a,want){ const net=s.net, dv=s.dv, X=xeOf(dv), P=xePath(net,dv,a); if(!P) return null; const F=X.fl[P.n]||{};
  let f=F[P.name]; if(!f&&P.n===xeAct(net,dv)&&dv.flash&&dv.flash[P.name]) f={sz:String(dv.flash[P.name].text||"").length,k:"txt"};
  const shown=xeFsLabel(net,dv,P.n)+P.name;
  if(!f) return ["%Error opening "+xeFsLabel(net,dv,P.n)+"/"+P.name+" (No such file or directory)"];
  const h=xeMd5(P.name,f), nd=Math.max(1,Math.min(320,Math.ceil(f.sz/2000000))), dots=".".repeat(nd), L=[];
  for(let i=0;i<dots.length;i+=79) L.push(dots.slice(i,i+79)); L[L.length-1]+="Done!";
  if(!want){ L.push("verify /md5 ("+shown+") = "+h); return L; }
  if(want.toLowerCase()===h) L.push("Verified ("+shown+") = "+h); else L.push("%Error verifying "+shown,"Computed signature = "+h,"Submitted signature = "+want.toLowerCase());
  return L; }

/* ---------- copy ---------- */
function xeBang(n){ const L=[]; for(let i=0;i<n;i++) L.push("!".repeat(70)); return L; }
function xeStore(s,n,name,meta,text){ const net=s.net, dv=s.dv, X=xeOf(dv);
  if(meta){ X.fl[n][name]={sz:meta.sz,t:Date.now(),k:"bin",bad:!!meta.bad}; if(dv.flash) delete dv.flash[name]; }
  else if(n===xeAct(net,dv)){ (dv.flash||(dv.flash={}))[name]={text:text,t:Date.now()}; }
  else X.fl[n][name]={sz:String(text).length,t:Date.now(),k:"txt"}; }
function xeExists(s,n,name){ const dv=s.dv, X=xeOf(dv); return !!(X.fl[n]&&X.fl[n][name])||(n===xeAct(s.net,dv)&&!!(dv.flash&&dv.flash[name])); }
function xeAskDst(s,P,def,go){ s.ask("Destination filename ["+(P.name||def)+"]? ",function(x){ const name=(x.trim()||P.name||def).replace(/^\/+/,"");
  if(xeExists(s,P.n,name)){ s.print("%Warning:There is a file already existing with this name"); s.ask("Do you want to over write? [confirm]",function(y){ if(/^n/i.test(y.trim())) return; go(name); }); return; }
  go(name); }); }
function xeTftpIn(s,ip,path,P){ const def=path.split("/").pop();
  xeAskDst(s,P,def,function(name){ const net=s.net, dv=s.dv, X=xeOf(dv), url="tftp://"+n2ip(ip)+"/"+path;
    s.print("Accessing "+url+"...");
    const r=net.tftpGet(s.id,ip,path); if(r.x&&r.x.fw&&net.onPing) net.onPing(s.id,{ok:r.ok,fw:r.x.fw,rv:r.x.rv||{anim:[],hops:[]},self:false});
    if(!r.ok){ s.print("%Error opening "+url+" ("+r.why+")"); return; }
    const M=xeMarkerOf(r.text), sz=M?M.sz:r.text.length, free=xeFree(X,P.n,dv,net), via=r.via||"?";
    const head="Loading "+path+" from "+n2ip(ip)+" (via "+via+"): ";
    if(sz>free){ const k=Math.max(1,Math.floor(free/(sz/210))); s.print([head+"!".repeat(Math.min(k,40))].concat(k>40?xeBang(Math.ceil((k-40)/70)):[]).concat(["%Error writing "+xeFsLabel(net,dv,P.n)+"/"+name+" (No space left on device)"])); return; }
    const secs=sz/(11200000+(h32(path)%900000)); xeStore(s,P.n,name,M?{sz:sz,bad:M.bad}:null,r.text);
    s.print([head+"!".repeat(30)].concat(xeBang(M?3:0)).concat(["[OK - "+sz+" bytes]","",sz+" bytes copied in "+Math.max(0.03,secs).toFixed(3)+" secs ("+Math.round(sz/Math.max(0.03,secs))+" bytes/sec)"])); }); }
function xeLocalCopy(s,src,P){ const net=s.net, dv=s.dv, X=xeOf(dv);
  let f=null, M=null, text=null, sname;
  if(/^usbflash0:/i.test(src)){ sname=src.replace(/^usbflash0:\/?/i,""); const U=(net.data.usb||{files:{}}).files; if(!U[sname]) return ["%Error opening usbflash0:/"+sname+" (No such file or directory)"]; M=xeMarkerOf(U[sname].text); text=U[sname].text; }
  else { const S=xePath(net,dv,src); if(!S) return null; sname=S.name; f=X.fl[S.n]&&X.fl[S.n][S.name]; if(!f&&S.n===xeAct(net,dv)&&dv.flash&&dv.flash[S.name]) text=dv.flash[S.name].text; if(!f&&text==null) return ["%Error opening "+xeFsLabel(net,dv,S.n)+"/"+S.name+" (No such file or directory)"];
    if(f&&f.k==="bin"){ const I=xeImgOf(S.name); M={sz:f.sz,bad:f.bad,fk:I&&I.fk,ver:I&&I.ver}; } }
  xeAskDst(s,P,sname,function(name){ const sz=M?M.sz:f?f.sz:String(text).length, free=xeFree(X,P.n,dv,net);
    if(sz>free){ s.print(["Copy in progress...CCCCCCCC","%Error writing "+xeFsLabel(net,dv,P.n)+"/"+name+" (No space left on device)"]); return; }
    if(f&&!M) X.fl[P.n][name]=Object.assign({},f,{t:Date.now()}); else xeStore(s,P.n,name,M?{sz:sz,bad:M.bad}:null,text);
    const secs=sz/((/^usbflash0:/i.test(src)?21500000:48000000)+(h32(name)%400000)); s.print(["Copy in progress..."+"C".repeat(Math.min(120,Math.max(8,Math.ceil(sz/5000000)))),sz+" bytes copied in "+Math.max(0.03,secs).toFixed(3)+" secs ("+Math.round(sz/Math.max(0.03,secs))+" bytes/sec)"]); });
  return true; }
function xeCopy(s,src,dst){ const net=s.net, dv=s.dv, P=xePath(net,dv,dst); if(!P) return false;
  if(xeUp(net,dv).indexOf(P.n)<0){ s.print("%Error opening "+P.fs+"/"+P.name+" (No such device)"); return true; }
  let m;
  if((m=/^tftp:\/\/([^/]+)\/(.+)$/i.exec(src))){ const r=iosResolve(s,m[1]); if(r.err||r.ip==null){ s.print(r.err||["%Error parsing filename (Invalid IP address)"]); return true; } if(r.pre&&r.pre.length) s.print(r.pre); xeTftpIn(s,r.ip,m[2],P); return true; }
  if(/^tftp:\/?\/?$/i.test(src)){ tftpAskHost(s,"",function(ip){ s.ask("Source filename []? ",function(x){ const f=x.trim().replace(/^\/+/,""); if(!f){ s.print("%Error parsing filename (Bad file name)"); return; } xeTftpIn(s,ip,f,P); }); }); return true; }
  if(/^(flash|bootflash)(-\d+)?:|^usbflash0:/i.test(src)){ const r=xeLocalCopy(s,src,P); if(r===null) return false; if(Array.isArray(r)) s.print(r); return true; }
  return false; }

/* ---------- delete ---------- */
function xeDelete(s,a){ const net=s.net, dv=s.dv, X=xeOf(dv), P=xePath(net,dv,a); if(!P||!P.name) return false; const F=X.fl[P.n]; if(!F||!F[P.name]) return false;
  s.ask("Delete filename ["+P.name+"]? ",function(x){ const nm=(x.trim()||P.name).replace(/^\/+/,""); if(!F[nm]){ s.print("%Error deleting "+xeFsLabel(net,dv,P.n)+"/"+nm+" (No such file or directory)"); return; }
    s.ask("Delete "+xeFsLabel(net,dv,P.n)+"/"+nm+"? [confirm]",function(y){ if(/^n/i.test(y.trim())) return; delete F[nm]; }); });
  return true; }

/* ---------- 起動：ROMMON の BOOT 変数を前から順に ---------- */
function xeBootSel(net,dv){ const X=xeOf(dv), n=xeAct(net,dv), F=X.fl[n]||{};
  for(let i=0;i<X.boot.length;i++){ const p=X.boot[i], m=/^(?:flash|bootflash)(?:-\d+)?:\/?(.+)$/i.exec(p); if(!m) continue; const f=F[m[1]]; if(!f) continue;
    if(m[1]==="packages.conf"||f.k==="pc"){ if(f.ver&&XE_REL[f.ver]) return {mode:"INSTALL",ver:f.ver,img:null}; continue; }
    if(f.k==="bin"&&!f.bad){ const I=xeImgOf(m[1]); if(I&&I.fk===X.fk&&XE_REL[I.ver]) return {mode:"BUNDLE",ver:I.ver,img:m[1]}; } }
  return null; }
function xeBootNow(net,dv,why){ const X=xeOf(dv), b=xeBootSel(net,dv); if(b) X.run={ver:b.ver,mode:b.mode,img:b.img}; if(why) X.last=why; X.bootT=Date.now(); }
(function(){ const r0=doReload; doReload=function(s){ const dv=s.dv; if(xeDev(dv)){ const X=xeOf(dv); xeBootNow(s.net,dv,X._why||"Reload Command"); delete X._why; }
  const r=r0.apply(this,arguments); if(xeDev(dv)) xeAfterBoot(s.net,s.id); return r; }; })();
(function(){ const r0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const dv=this.dev(d); if(xeDev(dv)){ const X=xeOf(dv); xeBootNow(this,dv,X._why||null); delete X._why; }
  const r=r0.apply(this,arguments); if(xeDev(dv)) xeAfterBoot(this,d); return r; }; })();
function xeAfterBoot(net,d){ const dv=net.dev(d), X=xeOf(dv); if(!X||!X.timer||X.timer.stop) return; const left=Math.max(0,Math.round((X.timer.exp-Date.now())/1000));
  net.log(d,"%INSTALL-5-INSTALL_AUTO_ABORT_TIMER_PROGRESS: Switch "+xeAct(net,dv)+" R0/0: rollback_timer: Install auto abort timer will expire in "+left+" seconds",2600); }
/* 再起動（install のあと・自動ロールバック）。doReload の「%SYS-5-RELOAD」の行は出さない */
function xeReboot(s,why){ const X=xeOf(s.dv); X._why=why; const own=Object.prototype.hasOwnProperty.call(s,"print"), p0=s.print;
  s.print=function(x){ const L=(Array.isArray(x)?x:String(x).split("\n")).filter(function(l){ return !/%SYS-5-RELOAD: Reload requested by console/.test(l); }); return p0.call(s,L); };
  try{ doReload(s); } finally{ if(own) s.print=p0; else delete s.print; } }
/* 自動ロールバックのタイマー */
function xeTickDev(net,d,s){ const dv=net.dev(d); if(!xeDev(dv)||!dv.xe||!dv.xe.timer||dv.off) return false; const X=dv.xe, T=X.timer; if(T.stop||Date.now()<T.exp) return false;
  const a=xeAct(net,dv);
  net.log(d,"%INSTALL-5-INSTALL_AUTO_ABORT: Switch "+a+" R0/0: rollback_timer: Install auto abort timer expired: initiating abort",0);
  net.log(d,"%INSTALL-5-INSTALL_START_INFO: Switch "+a+" R0/0: install_engine: Started install abort",40);
  xeRollback(X,T); X.hist=(X.hist||[]).concat([{t:Date.now(),op:"auto-abort",ver:T.to}]).slice(-20);
  if(s) xeReboot(s,"Image Install Abort"); else { X._why="Image Install Abort"; net.reloadDev(d); if(net.onChange) net.onChange(d); }
  return true; }
function xeRollback(X,T){ if(T.to) X.st[T.to]="I"; if(T.from){ X.st[T.from]="C"; X.pc=T.from; Object.keys(X.fl).forEach(function(n){ const pc=X.fl[n]["packages.conf"]; if(pc) Object.assign(pc,{ver:T.from,sz:XE_SZ[X.fk][T.from]?XE_SZ[X.fk][T.from].conf:pc.sz,t:Date.now()}); }); } X.timer=null; }
function xeTick(net,getSess){ (net.data.devs||[]).forEach(function(dv){ if(dv.xe&&dv.xe.timer&&!dv.xe.timer.stop&&Date.now()>=dv.xe.timer.exp){ try{ xeTickDev(net,dv.id,getSess?getSess(dv.id):null); }catch(e){ if(typeof console!=="undefined") console.error(e); } } }); }

/* ---------- show install ---------- */
const XE_LEG=["State (St): I - Inactive, U - Activated & Uncommitted,","            C - Activated & Committed, D - Deactivated & Uncommitted"], XE_DASH="--------------------------------------------------------------------------------";
function xeRows(X,want){ const rows=[]; let st=X.st;
  if(X.run.mode==="BUNDLE"&&!Object.keys(st).length){ st={}; st[X.run.ver]="C"; }
  const hasU=Object.keys(st).some(function(v){ return st[v]==="U"; });
  Object.keys(st).sort(function(a,b){ return a<b?1:-1; }).forEach(function(v){ if(hasU&&st[v]==="C") return; if(!want||want.indexOf(st[v])>=0) rows.push("IMG   "+st[v]+"    "+((XE_REL[v]&&XE_REL[v].bld)||v+".0")); }); return rows; }
function xeTimerLine(X){ if(!X.timer||X.timer.stop) return "Auto abort timer: inactive"; const left=Math.max(0,Math.floor((X.timer.exp-Date.now())/1000));
  return "Auto abort timer: active on install_activate, time before rollback - "+p2(Math.floor(left/3600))+":"+p2(Math.floor(left/60)%60)+":"+p2(left%60); }
function xeShowInstall(s,kind){ const dv=s.dv, X=xeOf(dv), net=s.net; xeTickDev(net,s.id,s); const ms="[ Switch "+xeMembersStr(net,dv)+" ] ";
  const K={summary:["Installed",null],active:["Active",["U","C"]],committed:["Committed",["C"]],uncommitted:["Uncommitted",["U"]],inactive:["Inactive",["I"]]}[kind];
  const rows=xeRows(X,K[1]);
  if(kind==="uncommitted"&&!rows.length) return ["No Uncommitted Packages"]; if(kind==="inactive"&&!rows.length) return ["No Inactive Packages"];
  return [ms+K[0]+" Package(s) Information:"].concat(XE_LEG,[XE_DASH,"Type  St   Filename/Version",XE_DASH],rows,["",XE_DASH,xeTimerLine(X),XE_DASH]); }
["summary","active","inactive","committed","uncommitted"].forEach(function(k){ def("U P","show install "+k,function(s){ if(!xeDev(s.dv)) return NOSTK; return xeShowInstall(s,k); },{user:true,types:STK}); });
Object.assign(KWP,{"show install":"Show install information","show install summary":"Show the summary of all packages","show install active":"Show the active package information","show install inactive":"Show the inactive package information",
  "show install committed":"Show the committed package information","show install uncommitted":"Show the uncommitted package information","show boot":"show boot attributes","show boot system":"show boot attributes"});

/* ---------- show boot ---------- */
function xeShowBoot(s){ const dv=s.dv, X=xeOf(dv), net=s.net, v=X.boot.length?"BOOT variable = "+X.boot.join(";")+";":"BOOT variable does not exist", L=[];
  xeUp(net,dv).forEach(function(n){ L.push("---------------------------","Switch "+n,"---------------------------","Current Boot Variables:",v,"","Boot Variables on next reload:",v,"Manual Boot = "+(X.manual?"yes":"no"),"Enable Break = yes","Boot Mode = DEVICE","iPXE Timeout = 0"); });
  return L; }
def("U P","show boot",function(s){ if(!xeDev(s.dv)) return NOSTK; return xeShowBoot(s); },{user:true,types:STK});
def("U P","show boot system",function(s){ if(!xeDev(s.dv)) return NOSTK; return xeShowBoot(s); },{user:true,types:STK});

/* ---------- boot system / boot manual（設定） ---------- */
function xeBootRecalc(dv){ const X=xeOf(dv); X.boot=(dv.cfg.bootSys||[]).map(function(l){ return l.split(/\s+/).pop(); }).filter(function(p,i,a){ return a.indexOf(p)===i; }); }
def("G","boot system <line~WORD__Boot_image_URL>",function(s,a,neg){ if(!xeDev(s.dv)) return NOSTK; const t=a[0].trim().split(/\s+/); let i=0;
  if(/^sw/i.test(t[0]||"")){ if(!t[1]||!(/^all$/i.test(t[1])||/^\d$/.test(t[1]))) return ["% Invalid input detected at '^' marker."]; i=2; }
  const p=t[i]; if(!p||t.length>i+1||!/^(flash|bootflash)(-\d+)?:\S+$|^tftp:\/\/\S+$/i.test(p)) return ["% Invalid input detected at '^' marker."];
  const line="boot system "+(i?"switch "+t[1].toLowerCase()+" ":"")+p, c=s.c; c.bootSys=c.bootSys||[];
  if(neg){ c.bootSys=c.bootSys.filter(function(l){ return l.split(/\s+/).pop()!==p; }); } else if(c.bootSys.indexOf(line)<0) c.bootSys.push(line);
  xeBootRecalc(s.dv); changed(s); },{neg:true,types:STK});
def("G","boot system",function(s,a,neg){ if(!xeDev(s.dv)) return NOSTK; if(!neg) return ["% Incomplete command."]; s.c.bootSys=[]; xeBootRecalc(s.dv); changed(s); },{neg:true,types:STK});
def("G","boot manual",function(s,a,neg){ if(!xeDev(s.dv)) return NOSTK; xeOf(s.dv).manual=!neg; changed(s); },{neg:true,types:STK});
Object.assign(KWP,{"boot system":"System image file","boot manual":"Manual Boot"});
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c){ const L=rc.apply(this,arguments); if(!xeDev(dv)||!Array.isArray(L)) return L; const X=xeOf(dv), mm=/^(\d+)\.0?(\d+)/.exec(X.run.ver);
  const out=L.map(function(l){ return /^version 17\.\d+$/.test(l)?"version "+(+mm[1])+"."+(+mm[2]):l; });
  const B=(c&&c.bootSys)||[]; if(B.length){ const i=out.indexOf("boot-start-marker"); if(i>=0) out.splice.apply(out,[i+1,0].concat(B)); }
  if(X.manual){ const j=out.indexOf("boot-end-marker"); if(j>=0) out.splice(j,0,"boot manual"); }
  return out; }; })();

/* ---------- install ---------- */
function xeSw(L){ return L.join(" "); }
function xeFail(s,cmd,msg){ s.print([cmd+": START "+xeDate(s.dv)].concat(msg?[msg]:[]).concat(["FAILED: "+cmd+" exit(1) "+xeDate(s.dv)])); }
function xeActivatedList(X,ver){ const fk=X.fk; return XE_FAM[fk].names.map(function(n){ return "/flash/"+xePkgName(fk,ver,n); }); }
function xeInstallAdd(s,path,o){ const net=s.net, dv=s.dv, X=xeOf(dv), d=xeDate(dv), cmd=o.act?(o.commit?"install_add_activate_commit":"install_add_activate"):"install_add";
  const P=xePath(net,dv,path); if(!P||!P.name) return ["% Invalid input detected at '^' marker."];
  const F=X.fl[P.n]||{}, f=F[P.name], up=xeUp(net,dv), act=xeAct(net,dv);
  if(!f) return ["% （シミュレータ）"+xeFsLabel(net,dv,P.n)+P.name+" がありません。dir flash: でファイル名を確かめてください"];
  if(X.run.mode==="BUNDLE"&&!o.act) return ["install_add: START "+d,"install_add: Checking whether new add is allowed ....","ERROR: install_add: Booted in bundle mode. For Bundle-to-Install mode conversion, please use one-shot CLI - install add file <> activate commit","FAILED: install_add exit(1) "+d];
  const I=xeImgOf(P.name);
  if(!I||I.fk!==X.fk||f.k!=="bin"||f.bad||!XE_SZ[X.fk][I.ver]){ const tag=o.act?cmd:"install_add";
    return [cmd+": START "+d,"install_add: START "+d,"install_add: Adding IMG","Error: Failed to "+tag+" package "+xeFsLabel(net,dv,P.n)+P.name+", Error: File "+xeFsLabel(net,dv,P.n)+P.name+" is corrupt or is not a valid package","FAILED: "+cmd+" exit(1) "+d]; }
  const ver=I.ver;
  if(X.st[ver]||(X.run.mode==="INSTALL"&&X.run.ver===ver)) return [cmd+": START "+d,"FAILED: "+cmd+" : Super package already added. Add operation not allowed. 'install remove inactive' can be used to discard added packages"];
  const L=[cmd+": START "+d]; if(o.act) L.push("install_add: START "+d); L.push("install_add: Adding IMG","--- Starting initial file syncing ---","Copying "+xeFsLabel(net,dv,P.n)+P.name+" from Switch "+act+" to Switch "+xeSw(up),"Info: Finished copying to the selected Switch","Finished initial file syncing","","--- Starting Add ---","Performing Add on all members");
  const need=xePkgsSize(X.fk,ver), bad=[];
  up.forEach(function(n){ const extra=(X.fl[n]&&X.fl[n][P.name])?0:f.sz, fr=xeFree(X,n,dv,net)-extra;
    if(fr<need){ bad.push(n); L.push("["+n+"]: Validating package type","["+n+"]: FAILED: flash: requires "+Math.ceil(need/1024)+" KB of free space, but only "+Math.max(0,Math.floor(fr/1024))+" KB is available"); }
    else L.push(" ["+n+"] Finished Add package(s) on Switch "+n); });
  L.push("Checking status of Add on ["+xeSw(up)+"]");
  if(bad.length){ const ok=up.filter(function(n){ return bad.indexOf(n)<0; }); L.push("Add: Passed on ["+xeSw(ok)+"]. Failed on ["+xeSw(bad)+"]","Finished Add","","FAILED: "+cmd+" exit(1) "+xeDate(dv)); return L; }
  up.forEach(function(n){ if(!X.fl[n][P.name]) X.fl[n][P.name]=Object.assign({},f); xePutPkgs(X.fl[n],X.fk,ver,Date.now()); });
  X.st[ver]="I"; X.hist=(X.hist||[]).concat([{t:Date.now(),op:"add",ver:ver}]).slice(-20);
  L.push("Add: Passed on ["+xeSw(up)+"]","Finished Add","","Image added. Version: "+ver+".0"); if(X.fk==="std"&&up.length>1) L.push("Warning: ISSU compatibility check failed for "+ver+".0");
  if(!o.act){ L.push("SUCCESS: install_add "+xeDate(dv)); return L; }
  s.print(L); xeActivate(s,ver,o,cmd); return null; }
function xeActivate(s,ver,o,cmd){ const net=s.net, dv=s.dv, X=xeOf(dv), up=xeUp(net,dv), act=xeAct(net,dv);
  s.print(["install_activate: START "+xeDate(dv),"install_activate: Activating IMG","Following packages shall be activated:"].concat(xeActivatedList(X,ver),[""]));
  const go=function(){ const L=["--- Starting Activate ---","Performing Activate on all members"];
    up.forEach(function(n){ L.push(" ["+n+"] Activate package(s) on Switch "+n); }); up.slice().reverse().forEach(function(n){ L.push(" ["+n+"] Finished Activate on Switch "+n); });
    L.push("Checking status of Activate on ["+xeSw(up)+"]","Activate: Passed on ["+xeSw(up)+"]","Finished Activate","");
    if(o.commit){ L.push("--- Starting Commit ---","Performing Commit on all members"); up.forEach(function(n){ L.push(" ["+n+"] Commit package(s) on Switch "+n); }); up.forEach(function(n){ L.push(" ["+n+"] Finished Commit on Switch "+n); });
      L.push("Checking status of Commit on ["+xeSw(up)+"]","Commit: Passed on ["+xeSw(up)+"]","Finished Commit operation",""); }
    const R=XE_REL[ver]; if(R&&R.rom&&R.rom!==X.rom&&ver>X.run.ver){ const t=Date.now();
      L.push(stamp(t)+": %IOSXEBOOT-4-BOOTLOADER_UPGRADE: (rp/0): Starting boot preupgrade","### "+xeDate(dv,t)+" PLEASE DO NOT POWER CYCLE ### BOOT LOADER UPGRADING");
      if(X.fk==="std") L.push(stamp(t+49800)+": %IOSXEBOOT-4-flashcp: (rp/0): polaris_adelphi_rommon_sb.bin");
      L.push(stamp(t+55100)+": %IOSXEBOOT-4-BOOTLOADER_UPGRADE: (rp/0): boot loader upgrade successful",""); X.rom=R.rom; }
    const from=Object.keys(X.st).find(function(v){ return X.st[v]==="C"; })||(X.run.mode==="BUNDLE"?null:X.pc);
    X.pc=ver; up.forEach(function(n){ xePutPc(X.fl[n],X.fk,ver,Date.now()); });
    if(o.commit){ X.st={}; X.st[ver]="C"; X.timer=null; }
    else { Object.keys(X.st).forEach(function(v){ if(X.st[v]==="U") X.st[v]="I"; }); X.st[ver]="U"; X.timer={exp:Date.now()+(o.timer||120)*60000,to:ver,from:from,min:o.timer||120}; }
    X.hist=(X.hist||[]).concat([{t:Date.now(),op:o.commit?"activate-commit":"activate",ver:ver}]).slice(-20);
    L.push("SUCCESS: "+cmd+" "+xeDate(dv)); up.filter(function(n){ return n!==act; }).concat([act]).forEach(function(n){ L.push("Chassis "+n+" reloading, reason - Reload command"); });
    s.print(L); xeReboot(s,"Image Install"); };
  if(o.none){ go(); return; }
  s.ask("This operation may require a reload of the system. Do you want to proceed? [y/n]",function(x){ if(/^y/i.test(x.trim())) go(); else s.print("FAILED: "+cmd+" exit(1) "+xeDate(dv)); }); }
function xeInstallActivate(s,o){ const dv=s.dv, X=xeOf(dv); if(X.run.mode==="BUNDLE") return ["% （シミュレータ）BUNDLE モードで動いています。INSTALL モードへの切りかえは install add file … activate commit（1 回でまとめて行う形）で行います"];
  const v=Object.keys(X.st).filter(function(k){ return X.st[k]==="I"; }).sort().pop(); if(!v) return ["% （シミュレータ）有効にできるイメージ（show install summary で I のもの）がありません。先に install add file … を実行します"];
  xeActivate(s,v,o,"install_activate"); return null; }
function xeInstallCommit(s){ const net=s.net, dv=s.dv, X=xeOf(dv), up=xeUp(net,dv); xeTickDev(net,s.id,s);
  const v=Object.keys(X.st).find(function(k){ return X.st[k]==="U"; }); if(!v) return ["% （シミュレータ）コミットするもの（show install summary で U のもの）がありません"];
  const L=["install_commit: START "+xeDate(dv),"--- Starting Commit ---","Performing Commit on all members"]; up.forEach(function(n){ L.push(" ["+n+"] Commit package(s) on Switch "+n); }); up.forEach(function(n){ L.push(" ["+n+"] Finished Commit on Switch "+n); });
  L.push("Checking status of Commit on ["+xeSw(up)+"]","Commit: Passed on ["+xeSw(up)+"]","Finished Commit operation","","SUCCESS: install_commit "+xeDate(dv));
  Object.keys(X.st).forEach(function(k){ if(X.st[k]==="C") delete X.st[k]; }); X.st[v]="C"; X.timer=null; X.hist=(X.hist||[]).concat([{t:Date.now(),op:"commit",ver:v}]).slice(-20); return L; }
function xeInstallAbort(s,none){ const net=s.net, dv=s.dv, X=xeOf(dv), up=xeUp(net,dv), act=xeAct(net,dv);
  if(!X.timer) return ["% （シミュレータ）取り消せる install の操作（activate したまま commit していないもの）がありません"];
  s.print(["install_abort: START "+xeDate(dv)]);
  const go=function(){ const T=X.timer, L=["--- Starting Abort ---","Performing Abort on all members"]; up.forEach(function(n){ L.push(" ["+n+"] Abort package(s) on Switch "+n); }); up.forEach(function(n){ L.push(" ["+n+"] Finished Abort on Switch "+n); });
    L.push("Checking status of Abort on ["+xeSw(up)+"]","Abort: Passed on ["+xeSw(up)+"]","Finished Abort","","SUCCESS: install_abort "+xeDate(dv)); up.filter(function(n){ return n!==act; }).concat([act]).forEach(function(n){ L.push("Chassis "+n+" reloading, reason - Reload command"); });
    xeRollback(X,T); X.hist=(X.hist||[]).concat([{t:Date.now(),op:"abort",ver:T.to}]).slice(-20); s.print(L); xeReboot(s,"Image Install Abort"); };
  if(none){ go(); return null; }
  s.ask("This install abort would require a reload. Do you want to proceed? [y/n]",function(x){ if(/^y/i.test(x.trim())) go(); }); return null; }
function xeRIdx(net,dv){ const st=net.stackState(dv.id), up=xeUp(net,dv), o=[st.act].concat(st.sby?[st.sby]:[]).concat(up.filter(function(n){ return n!==st.act&&n!==st.sby; })); return o.filter(function(n){ return up.indexOf(n)>=0; }); }
function xeInstallRemove(s){ const net=s.net, dv=s.dv, X=xeOf(dv), d=xeDate(dv), R=xeRIdx(net,dv), act=xeAct(net,dv), F=X.fl[act];
  const keepVer={}; if(X.run.mode==="INSTALL") keepVer[X.run.ver]=1; if(X.pc) keepVer[X.pc]=1; if(X.timer&&X.timer.from) keepVer[X.timer.from]=1; if(X.timer&&X.timer.to) keepVer[X.timer.to]=1;
  const inUse=[], del=[];
  Object.keys(F).sort().forEach(function(n){ const f=F[n]; if(f.k==="pc") inUse.push(n); else if(f.k==="pkg"||f.k==="conf"){ (keepVer[f.ver]?inUse:del).push(n); } else if(f.k==="bin"){ (X.run.mode==="BUNDLE"&&X.run.img===n?inUse:del).push(n); } });
  const ord=function(a){ return a.slice().sort(function(x,y){ const fx=F[x], fy=F[y], kx=fx.k==="bin"?0:fx.k==="pc"?-1:1, ky=fy.k==="bin"?0:fy.k==="pc"?-1:1; return kx-ky||(/rpboot/.test(x)?1:0)-(/rpboot/.test(y)?1:0)||(x<y?-1:1); }); };
  const rl=function(list,suf){ const L=[]; ord(list).forEach(function(n){ R.forEach(function(r,i){ L.push("    [R"+i+"]: /flash/"+n+suf); }); }); return L; };
  const L=["install_remove: START "+d,"install_remove: Removing IMG","Cleaning up unnecessary package files","No path specified, will use booted path /flash/"+(X.run.mode==="BUNDLE"?X.run.img:"packages.conf"),"Cleaning /flash","  Scanning boot directory for packages ... done.","  Preparing packages list to delete ..."].concat(rl(inUse," File is in use, will not delete."));
  if(!del.length){ s.print(L.concat(["","SUCCESS: No extra package or provisioning files found on media. Nothing to clean.","","SUCCESS: install_remove "+xeDate(dv)])); return null; }
  s.print(L.concat(["","  The following files will be deleted:"],rl(del,""),[""]));
  s.ask("Do you want to remove the above files? [y/n]",function(x){ if(!/^y/i.test(x.trim())) return; const out=[], vers={};
    ord(del).forEach(function(n){ out.push("Deleting file /flash/"+n+" ... done."); const f=F[n]; if(f&&f.ver) vers[f.ver]=1; Object.keys(X.fl).forEach(function(k){ delete X.fl[k][n]; }); });
    Object.keys(vers).sort().forEach(function(v){ out.push("Deleting /flash/.images/"+((XE_REL[v]&&XE_REL[v].bld)||v)+"."+(1600000000+h32(v)%90000000)+" ... done."); if(X.st[v]==="I") delete X.st[v]; });
    Object.keys(X.st).forEach(function(v){ if(X.st[v]==="I"&&!Object.keys(X.fl[act]).some(function(n){ const f=X.fl[act][n]; return f.k==="pkg"&&f.ver===v; })) delete X.st[v]; });
    X.hist=(X.hist||[]).concat([{t:Date.now(),op:"remove",n:del.length}]).slice(-20);
    s.print(out.concat(["SUCCESS: Files deleted.","--- Starting Post_Remove_Cleanup ---","Performing REMOVE_POSTCHECK on all members","Finished Post_Remove_Cleanup","","SUCCESS: install_remove "+xeDate(dv)])); });
  return null; }
(function(){ const W="<word~WORD__Specify_location_and_name_of_the_bundle>", T="<n:30-1200~Number_of_minutes_to_wait>", D=function(p,fn){ def("P",p,function(s,a){ if(!xeDev(s.dv)) return NOSTK; xeTickDev(s.net,s.id,s); return fn(s,a); },{types:STK}); };
  D("install add file "+W,function(s,a){ return xeInstallAdd(s,a[0],{}); });
  D("install add file "+W+" activate",function(s,a){ return xeInstallAdd(s,a[0],{act:true}); });
  D("install add file "+W+" activate prompt-level none",function(s,a){ return xeInstallAdd(s,a[0],{act:true,none:true}); });
  D("install add file "+W+" activate commit",function(s,a){ return xeInstallAdd(s,a[0],{act:true,commit:true}); });
  D("install add file "+W+" activate commit prompt-level none",function(s,a){ return xeInstallAdd(s,a[0],{act:true,commit:true,none:true}); });
  D("install add file "+W+" activate auto-abort-timer "+T,function(s,a){ return xeInstallAdd(s,a[0],{act:true,timer:a[1]}); });
  D("install add file "+W+" activate auto-abort-timer "+T+" prompt-level none",function(s,a){ return xeInstallAdd(s,a[0],{act:true,timer:a[1],none:true}); });
  D("install activate",function(s){ return xeInstallActivate(s,{}); });
  D("install activate prompt-level none",function(s){ return xeInstallActivate(s,{none:true}); });
  D("install activate auto-abort-timer "+T,function(s,a){ return xeInstallActivate(s,{timer:a[0]}); });
  D("install activate auto-abort-timer "+T+" prompt-level none",function(s,a){ return xeInstallActivate(s,{timer:a[0],none:true}); });
  D("install commit",function(s){ return xeInstallCommit(s); });
  D("install abort",function(s){ return xeInstallAbort(s,false); });
  D("install abort prompt-level none",function(s){ return xeInstallAbort(s,true); });
  D("install remove inactive",function(s){ return xeInstallRemove(s); });
  D("install auto-abort-timer stop",function(s){ const X=xeOf(s.dv); if(!X.timer) return ["% （シミュレータ）自動ロールバックのタイマーは動いていません"]; X.timer.stop=true; return []; });
  Object.assign(KWP,{"install":"Install commands","install add":"Install add","install add file":"Specify file to be added","install add file * activate":"Activate the package","install add file * activate commit":"Commit the package",
    "install add file * activate prompt-level":"Set prompt level","install add file * activate prompt-level none":"No prompts","install add file * activate commit prompt-level":"Set prompt level","install add file * activate commit prompt-level none":"No prompts",
    "install add file * activate auto-abort-timer":"Set the auto-abort timer","install add file * activate auto-abort-timer * prompt-level":"Set prompt level","install add file * activate auto-abort-timer * prompt-level none":"No prompts",
    "install activate":"Install activate","install activate auto-abort-timer":"Set the auto-abort timer","install activate prompt-level":"Set prompt level","install activate prompt-level none":"No prompts","install activate auto-abort-timer * prompt-level":"Set prompt level","install activate auto-abort-timer * prompt-level none":"No prompts",
    "install commit":"Commit the changes to the loadpath","install abort":"Abort the current install operation","install abort prompt-level":"Set prompt level","install abort prompt-level none":"No prompts","install remove":"Remove installed packages","install remove inactive":"Remove all inactive packages","install auto-abort-timer":"Install auto-abort-timer","install auto-abort-timer stop":"Stop auto-abort timer"}); })();

/* ---------- show version・起動時の表示・show redundancy：いま動いている版 ---------- */
function xeVerMap(X,l){ const R=XE_REL[X.run.ver]||XE_REL["17.06.04"];
  if(/^Cisco IOS XE Software, Version /.test(l)) return "Cisco IOS XE Software, Version "+X.run.ver;
  if(/^Cisco IOS Software \[/.test(l)||/Image Version = Cisco IOS Software \[/.test(l)) return l.replace(/\[[^\]]+\]/,"["+R.code+"]").replace(/Version \d+\.\d+\.\d+\w*/,"Version "+R.l).replace(/\(fc\d+\)/,"("+R.fc+")");
  if(/^Copyright \(c\) 1986-\d{4}/.test(l)) return l.replace(/1986-\d{4}/,"1986-"+R.cy);
  if(/^Compiled .* by mcpre$/.test(l)) return "Compiled "+R.built+" by mcpre";
  if(/^Cisco IOS-XE software, Copyright \(c\) 2005-/.test(l)) return l.replace(/2005-\d{4}/,"2005-"+R.cy);
  if(/^BOOTLDR: /.test(l)) return "BOOTLDR: System Bootstrap, Version "+X.rom+", RELEASE SOFTWARE (P)";
  if(/^System returned to ROM by /.test(l)) return "System returned to ROM by "+X.last;
  if(/^Last reload reason: /.test(l)) return "Last reload reason: "+X.last;
  if(/^System image file is /.test(l)) return 'System image file is "'+(X.run.mode==="BUNDLE"?"flash:"+X.run.img:"flash:packages.conf")+'"';
  const m=/^([* ]\s*\d+\s+\d+\s+\S+\s+)(\d\d\.\d\d\.\d\d\w*)(\s+\S+\s+)(INSTALL|BUNDLE)\s*$/.exec(l); if(m) return m[1]+X.run.ver+m[3]+X.run.mode;
  return l.replace(/17\.06\.04/g,X.run.ver); }
(function(){ const v0=shVer; shVer=function(s){ const L=v0.apply(this,arguments); const d=s.dv; if(!xeDev(d)||!Array.isArray(L)) return L; const X=xeOf(d); xeTickDev(s.net,s.id,s); return L.map(function(l){ return xeVerMap(X,l); }); }; })();
(function(){ const b0=bootLines; bootLines=function(d){ const L=b0(d); if(!xeDev(d)||!Array.isArray(L)) return L; const X=xeOf(d); return L.map(function(l){ return xeVerMap(X,l); }); }; })();

/* ---------- CLI：ファイルの操作（dir・copy・delete・more・verify）は exec の前で受ける ---------- */
(function(){ const ex=Session.prototype.exec; Session.prototype.exec=function(raw,forceMode){ const s=this;
  if(typeof raw==="string"&&!forceMode&&(s.mode==="P"||s.mode==="U")&&xeDev(s.dv)){
    try{ if(xeTickDev(s.net,s.id,s)) return; }catch(e){}
    let line=raw, filt=null; const pm=/\s\|\s*(\S+)\s*(.*)$/.exec(raw); if(pm){ line=raw.slice(0,pm.index); filt={k:pm[1].toLowerCase(),re:pm[2]}; }
    const t=line.trim(), out=function(L){ s.print(filt?applyFilter(L,filt):L); }; let m;
    if((m=/^dir(?:\s+(?:\/\S+\s+)*(\S+))?$/i.exec(t))||(m=/^sh(?:o(?:w)?)?\s+(flash(?:-\d+)?:\S*)$/i.exec(t))){ const r=xeDir(s,m[1]); if(r){ out(r); return; } }
    if((m=/^sh(?:o(?:w)?)?\s+flash$/i.exec(t))){ out(xeDir(s,"flash:")); return; }
    if((m=/^verify\s+\/md5\s+(\S+)(?:\s+(\S+))?$/i.exec(t))){ const r=xeVerify(s,m[1],m[2]); if(r){ out(r); return; } }
    if((m=/^more\s+(?:\/\S+\s+)*(\S+)$/i.exec(t))){ const r=xeMore(s,m[1]); if(r){ out(r); return; } }
    if(s.mode==="P"&&(m=/^copy\s+(?:\/\S+\s+)*(\S+)\s+(\S+)$/i.exec(t))){ if(xeCopy(s,m[1],m[2])) return; }
    if(s.mode==="P"&&(m=/^del(?:e(?:t(?:e)?)?)?\s+(?:\/\S+\s+)*(\S+)$/i.exec(t))){ if(xeDelete(s,m[1])) return; }
    if(/^sh(?:o(?:w)?)?\s+red/i.test(t)){ const X=xeOf(s.dv), own=Object.prototype.hasOwnProperty.call(s,"print"), p0=s.print;
      s.print=function(x){ const L=(Array.isArray(x)?x:String(x).split("\n")).map(function(l){ return xeVerMap(X,l); }); return p0.call(s,L); };
      try{ return ex.apply(this,arguments); } finally{ if(own) s.print=p0; else delete s.print; } }
  }
  return ex.apply(this,arguments); }; })();
