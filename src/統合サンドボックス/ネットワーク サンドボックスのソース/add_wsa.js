/* =====================================================================
   #240-3 — Cisco Secure Web Appliance（WSA。AsyncOS）エンジン＋Talos の Web の評価（WBRS）と URL カテゴリー＋AMP（File Reputation）
     機器：type server＋dv.wsa、設定は cfg.wsa。画面で変えた設定は stg に入り、Commit で cur になる（ESA と同じ）。
     明示プロキシ（PC が -Proxy／curl.exe -x で WSA の HTTP ポートにつなぐ）。add_sv10.js の sqViaProxy をラップして、つないだ先が WSA なら wsaHandle。
     判定の順：Identification Profile（送信元のサブネット、上から順。どれにも当たらないと Global）→ そのプロファイルを持つ Access Policy（上から順。なければ Global Policy）
       → Custom URL Category（上から順に最初に当たったもの：Block・Allow（以降を調べない）・Monitor）→ 定義済みの URL カテゴリー（Block・Monitor）
       → Web Reputation（既定 -10〜-6.0 Block、-5.9〜5.9 Scan、6.0〜10 Allow）→ 元のサーバーから取ってくる → AMP（Scan のときだけ。応答のファイルの SHA-256 を SE_DISP で判定）。
     accesslogs の行は Cisco の文書（225832・221974・118152）の例の形：時刻 経過 送信元 結果/コード バイト メソッド URL - 階層/サーバー MIME ACLタグ-Access Policy-Identification Profile-NONE-NONE-NONE-DefaultGroup-NONE <カテゴリーの略号,WBRS,…> -
     HTTPS は復号しない（CONNECT のホスト名で URL カテゴリーと WBRS を見る。中のファイルは調べない）。
   ===================================================================== */
var WSA_SITES={   /* Talos の URL カテゴリーと WBRS（ラボの値） */
  "www.news.example":{cat:"News",ab:"IW_news",wbrs:7.4,title:"Minato News"},
  "www.partner.example":{cat:"Business and Industry",ab:"IW_busi",wbrs:5.2,title:"Partner Trading"},
  "www.games.example":{cat:"Games",ab:"IW_game",wbrs:3.1,title:"Play Games Online"},
  "www.bad.example":{cat:"Computers and Internet",ab:"IW_comp",wbrs:-8.7,title:"Free Software Download"},
  "www.vendor.example":{cat:"Business and Industry",ab:"IW_busi",wbrs:-6.4,title:"Vendor Support Portal"},
  "dl.example":{cat:"Computers and Internet",ab:"IW_comp",wbrs:-2.3,title:"Tools"}};
var WSA_CATS=["Business and Industry","Computers and Internet","Gambling","Games","News","Social Networking"];
function wsaDev(d){ return !!(d&&d.wsa); }
function wsaWebDev(d){ return !!(d&&d.wsaweb); }
function wsaDefCfg(){ return {ports:[80,3128],ids:[],aps:[],cust:[],glob:{cats:{},custom:{},rep:{on:true,block:-6.0,allow:6.0},amp:true}}; }
function wsaFactory(){ const c=wsaDefCfg(); return {host:"wsa.minato.example",cur:c,stg:JSON.parse(JSON.stringify(c)),dirty:false,commitAt:null,logs:[],trk:[],n:0}; }
function WSAC(c){ return c.wsa||(c.wsa=wsaFactory()); }
function wsaOf(dv){ return dv&&dv.wsa?WSAC(dv.cfg):null; }
function wsaSite(host){ host=String(host||"").toLowerCase(); return WSA_SITES[host]||{cat:"Uncategorized URLs",ab:"nc",wbrs:null,title:host}; }
function wsaWb(s){ return s==null?"ns":(Math.round(s*10)/10).toFixed(1); }
function wsaSubOk(s){ s=String(s||"").trim(); if(!/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(s)) return null; const c=m365Cidr(s.indexOf("/")<0?s+"/32":s); return c?(s.indexOf("/")<0?s:c.txt):null; }
function wsaInSub(ip,s){ return s.indexOf("/")<0?n2ip(ip)===s:m365InCidr(ip,s); }
function wsaHostIn(host,list){ host=String(host||"").toLowerCase(); return (list||[]).some(function(x){ x=String(x).toLowerCase(); return x.charAt(0)==="."?(host===x.slice(1)||host.slice(-x.length)===x):host===x; }); }
function wsaIdent(C,cip){ for(let i=0;i<C.ids.length;i++){ const P=C.ids[i]; if(P.subs.some(function(s){ return wsaInSub(cip,s); })) return P.name; } return "DefaultGroup"; }
function wsaPolicy(C,idn){ for(let i=0;i<C.aps.length;i++){ const A=C.aps[i]; if(A.ids.indexOf(idn)>=0) return A; } return null; }
function wsaLog(T,line){ T.logs.push(line); if(T.logs.length>400) T.logs.splice(0,T.logs.length-400); }
function wsaTrk(T,e){ T.trk.unshift(Object.assign({ts:Date.now()},e)); if(T.trk.length>80) T.trk.length=80; }
function wsaTs(t){ return esaTs(t); }
/* accesslogs の 1 行 */
function wsaLine(e){ const now=Date.now(); return String(Math.floor(now/1000))+"."+String(now%1000).padStart(3,"0")+" "+(e.ms!=null?e.ms:(20+Math.floor(Math.random()*180)))+" "+e.ip+" "+e.res+"/"+String(e.code).padStart(3,"0")+" "+(e.bytes||0)+" "+e.method+" "+e.url+" - "+e.hier+" "+(e.mime||"-")+" "+
  e.tag+"-"+e.ap+"-"+e.id+"-NONE-NONE-NONE-DefaultGroup-NONE <"+e.ab+","+wsaWb(e.wbrs)+",-,-,-,-,-,-,-,-,-,-,-,-,-> -"; }

/* ---------- 画面の操作（画面とテストで共通） ---------- */
var WSA_ACTS=["block","monitor","allow"];
function wsaAct(net,dv,act,o){ const T=wsaOf(dv); o=o||{}; const R=function(ok,msg,x){ return Object.assign({ok:ok,msg:msg},x||{}); }; if(!T) return R(false,"Secure Web Appliance ではありません");
  const S=T.stg, chg=function(msg){ T.dirty=JSON.stringify(T.stg)!==JSON.stringify(T.cur); return R(true,msg+(T.dirty?"（まだ反映していません。Commit Changes で反映します）":"")); };
  const nameOk=function(n){ return /^[A-Za-z0-9][A-Za-z0-9._-]{0,30}$/.test(String(n||"")); };
  const ID=function(n){ return S.ids.filter(function(x){ return x.name===n; })[0]; }, AP=function(n){ return S.aps.filter(function(x){ return x.name===n; })[0]; }, CC=function(n){ return S.cust.filter(function(x){ return x.name===n; })[0]; };
  const mv=function(L,i,dir){ const j=dir==="up"?i-1:i+1; if(i<0||j<0||j>=L.length) return false; const t=L[i]; L[i]=L[j]; L[j]=t; return true; };
  if(act==="portsSet"){ const P=String(o.ports||"").split(/[\s,]+/).filter(Boolean).map(Number); if(!P.length||P.some(function(p){ return !(p>=1&&p<=65535); })) return R(false,"ポートは 1〜65535 の数を , で区切って入れます（例 80, 3128）");
    S.ports=P.filter(function(p,i){ return P.indexOf(p)===i; }); return chg("Web Proxy の HTTP Ports to Proxy を "+S.ports.join(", ")+" にしました"); }
  if(act==="idAdd"||act==="idSet"){ const n=String(o.name||"").trim(); if(!nameOk(n)) return R(false,"名前は英数字と . _ - で入れます（例 ID.HQ）"); const subs=String(o.subs||"").split(/[\s,]+/).filter(Boolean).map(wsaSubOk);
    if(!subs.length||subs.some(function(x){ return !x; })) return R(false,"メンバーのサブネットは IP か CIDR で入れます（例 10.247.10.0/24・10.247.10.22）");
    if(act==="idAdd"){ if(ID(n)) return R(false,"同じ名前の Identification Profile があります"); const P={name:n,subs:subs}; if(o.top) S.ids.unshift(P); else S.ids.push(P); return chg("Identification Profile "+n+"（"+subs.join(", ")+"）を"+(o.top?"いちばん上に":"")+"足しました"); }
    const P=ID(n); if(!P) return R(false,"その Identification Profile はありません"); P.subs=subs; return chg("Identification Profile "+n+" のメンバーを "+subs.join(", ")+" にしました"); }
  if(act==="idDel"){ const n=String(o.name||""); if(S.aps.some(function(a){ return a.ids.indexOf(n)>=0; })) return R(false,"この Identification Profile を使っている Access Policy があります。先に Access Policy のメンバーを変えます"); S.ids=S.ids.filter(function(x){ return x.name!==n; }); return chg("Identification Profile "+n+" を消しました"); }
  if(act==="idMove"){ const i=S.ids.findIndex(function(x){ return x.name===o.name; }); if(!mv(S.ids,i,o.dir)) return R(false,"それ以上は動かせません"); return chg("Identification Profile "+o.name+" を"+(o.dir==="up"?"上":"下")+"に動かしました"); }
  if(act==="catAdd"||act==="catSet"){ const n=String(o.name||"").trim(); if(!nameOk(n)) return R(false,"名前は英数字と . _ - で入れます（例 ALLOW-VENDOR）"); const sites=String(o.sites||"").split(/[\s,]+/).filter(Boolean).map(function(x){ return x.toLowerCase(); });
    if(!sites.length||sites.some(function(x){ return !/^\.?([a-z0-9-]+\.)+[a-z]{2,}$/.test(x); })) return R(false,"サイトはホスト名かドメインで入れます（例 www.vendor.example・.vendor.example）");
    if(act==="catAdd"){ if(CC(n)) return R(false,"同じ名前の Custom URL Category があります"); S.cust.push({name:n,sites:sites}); return chg("Custom URL Category "+n+"（"+sites.join(", ")+"）を足しました"); }
    const C=CC(n); if(!C) return R(false,"その Custom URL Category はありません"); C.sites=sites; return chg("Custom URL Category "+n+" のサイトを変えました"); }
  if(act==="catDel"){ const n=String(o.name||""); S.cust=S.cust.filter(function(x){ return x.name!==n; }); S.aps.concat([S.glob]).forEach(function(a){ if(a.custom) delete a.custom[n]; }); return chg("Custom URL Category "+n+" を消しました"); }
  if(act==="apAdd"){ const n=String(o.name||"").trim(); if(!nameOk(n)) return R(false,"名前は英数字と . _ - で入れます（例 AP.HQ）"); if(AP(n)) return R(false,"同じ名前の Access Policy があります"); if(!ID(o.id)) return R(false,"メンバーの Identification Profile を選びます");
    const A={name:n,ids:[o.id],cats:null,custom:{},rep:"global",amp:"global"}; if(o.top) S.aps.unshift(A); else S.aps.push(A); return chg("Access Policy "+n+"（メンバー "+o.id+"）を足しました。URL カテゴリーと Web Reputation・AMP は Global Policy と同じです"); }
  if(act==="apDel"){ S.aps=S.aps.filter(function(x){ return x.name!==o.name; }); return chg("Access Policy "+o.name+" を消しました"); }
  if(act==="apMove"){ const i=S.aps.findIndex(function(x){ return x.name===o.name; }); if(!mv(S.aps,i,o.dir)) return R(false,"それ以上は動かせません"); return chg("Access Policy "+o.name+" を"+(o.dir==="up"?"上":"下")+"に動かしました"); }
  if(act==="apSet"){ const A=o.name==="Global Policy"?S.glob:AP(o.name); if(!A) return R(false,"その Access Policy はありません");
    if(o.id!=null&&A!==S.glob){ if(!ID(o.id)) return R(false,"その Identification Profile はありません"); A.ids=[o.id]; }
    if(o.cats){ if(A!==S.glob&&o.cats==="global") A.cats=null; else { const base=A.cats||JSON.parse(JSON.stringify(S.glob.cats)); Object.keys(o.cats).forEach(function(k){ if(WSA_CATS.indexOf(k)<0) return; const v=o.cats[k]; if(v==="monitor"||v==="block") base[k]=v; }); A.cats=base; } }
    if(o.custom){ Object.keys(o.custom).forEach(function(k){ if(!CC(k)) return; const v=o.custom[k]; if(!v||v==="none") delete A.custom[k]; else if(WSA_ACTS.indexOf(v)>=0) A.custom[k]=v; }); }
    if(o.rep!=null){ if(A===S.glob){ A.rep.on=o.rep!=="off"; } else if(["global","on","off"].indexOf(o.rep)>=0) A.rep=o.rep; }
    if(o.amp!=null){ if(A===S.glob){ A.amp=o.amp!=="off"; } else if(["global","on","off"].indexOf(o.amp)>=0) A.amp=o.amp; }
    return chg("Access Policy "+o.name+" を保存しました"); }
  if(act==="commit"){ if(!T.dirty) return R(false,"反映していない変更はありません"); T.cur=JSON.parse(JSON.stringify(T.stg)); T.dirty=false; T.commitAt=Date.now(); return R(true,"Changes committed: "+wsaTs(T.commitAt)); }
  if(act==="clear"){ T.stg=JSON.parse(JSON.stringify(T.cur)); T.dirty=false; return R(true,"反映していない変更を取り消しました"); }
  return R(false,"（シミュレーター）この操作はありません："+act); }
/* Access Policy の中身（Global を引き継いだあとの値） */
function wsaEff(C,A){ const G=C.glob; if(!A) return {name:"DefaultGroup",cats:G.cats,custom:G.custom||{},rep:G.rep.on,amp:G.amp};
  return {name:A.name,cats:A.cats||G.cats,custom:A.custom||{},rep:A.rep==="global"?G.rep.on:A.rep==="on",amp:A.amp==="global"?G.amp:A.amp==="on"}; }

/* ---------- プロキシの処理 ---------- */
var WSA_LAST=null;
function wsaPage(T,e,why){ return ["<html><head><title>This Page Cannot Be Displayed</title></head><body>","<h1>This Page Cannot Be Displayed</h1>","<p>"+why+"</p>",
  "<p>（シミュレーター）この画面の文言は、実機の End-User Notification の画面をまねたものです。</p>","<p>Date: "+wsaTs()+"<br>Source IP: "+e.ip+"<br>URL: "+e.method+" "+e.url+"<br>Category: "+e.cat+"<br>Reason: "+e.tag.replace(/_\d+$/,"").replace(/_/g,"-")+"</p>","</body></html>"]; }
function wsaPageTxt(page){ return page.filter(function(l){ return !/<title>/.test(l); }).join("\n").replace(/<br>/g,"\n").replace(/<[^>]+>/g,"").split("\n").filter(function(l){ return l.trim(); }); }
function wsaHandle(net,dv,cip,q){ const T=wsaOf(dv), C=T.cur, host=String(q.host||"").toLowerCase(), con=q.method==="CONNECT";
  const url=con?"tunnel://"+host+":"+q.port+"/":"http://"+host+(q.port!==80?":"+q.port:"")+(q.path||"/");
  const S=wsaSite(host), idn=wsaIdent(C,cip), A=wsaPolicy(C,idn), E=wsaEff(C,A), ip=n2ip(cip);
  const e={ip:ip,method:con?"CONNECT":(q.method||"GET"),url:url,ab:S.ab,wbrs:S.wbrs,cat:S.cat,ap:E.name,id:idn};
  const deny=function(tag,why,x){ e.tag=tag; e.res="TCP_DENIED"; e.code=403; e.hier=x&&x.hier||"NONE/-"; e.mime=x&&x.mime||"-"; e.bytes=x&&x.bytes||(con?0:1678); wsaLog(T,wsaLine(e));
    const page=wsaPage(T,e,why); wsaTrk(T,Object.assign({},e,{status:"ブロック",why:why,amp:x&&x.amp||null})); WSA_LAST={page:wsaPageTxt(page)};
    return {code:403,body:page,hdr:["Mime-Version: 1.0","Content-Type: text/html"],server:"",ctype:"text/html",denied:true}; };
  /* URL カテゴリー（Custom を上から → 定義済み） */
  let pass=null; const cc=C.cust.filter(function(c){ return wsaHostIn(host,c.sites); })[0];
  if(cc){ e.ab="C_"+cc.name.replace(/[^A-Za-z0-9]/g,"").slice(0,4); e.cat=cc.name; const a=E.custom[cc.name];
    if(a==="block") return deny("BLOCK_CUSTOMCAT_11","Based on your organization's access policies, access to this web site ( "+url+" ) has been blocked because the web category \""+cc.name+"\" is not allowed.");
    if(a==="allow") pass="ALLOW_CUSTOMCAT_11"; }
  else if(E.cats[S.cat]==="block") return deny("BLOCK_WEBCAT_11","Based on your organization's access policies, access to this web site ( "+url+" ) has been blocked because the web category \""+S.cat+"\" is not allowed.");
  /* Web Reputation */
  let scan=!pass; if(!pass&&E.rep&&S.wbrs!=null){ const G=C.glob.rep; if(S.wbrs<=G.block) return deny("BLOCK_WBRS_11","Based on your organization's access policies, access to this web site ( "+url+" ) has been blocked because it has been determined to be a security threat to your computer or the organization's network.（シミュレーター：WBRS "+wsaWb(S.wbrs)+"）");
    if(S.wbrs>=G.allow){ pass="ALLOW_WBRS_11"; scan=false; } }
  /* 元のサーバーへ */
  let dst=ip2n(host); if(dst==null) dst=lxResolveDns(net,dv,host);
  const fail=function(code,msg,res){ e.tag=pass||"DEFAULT_CASE_12"; e.res=res||"TCP_MISS"; e.code=code; e.hier="NONE/-"; e.mime="text/html"; e.bytes=1450; wsaLog(T,wsaLine(e)); wsaTrk(T,Object.assign({},e,{status:"エラー（"+code+"）",why:msg}));
    const page=["<html><head><title>This Page Cannot Be Displayed</title></head><body>","<h1>This Page Cannot Be Displayed</h1>","<p>"+msg+"</p>","<p>（シミュレーター）この画面の文言は、実機の End-User Notification の画面をまねたものです。</p>","</body></html>"];
    WSA_LAST={page:wsaPageTxt(page)}; return {code:code,body:page,hdr:["Content-Type: text/html"],server:"",ctype:"text/html"}; };
  if(dst==null) return fail(503,"The host name resolution (DNS lookup) for this host name ( "+host+" ) has failed. The Internet address may be misspelled or obsolete, the host ( "+host+" ) may be temporarily unavailable, or the DNS server may be unresponsive.（シミュレーター）");
  const r=svHttpReq(net,dv,{host:n2ip(dst),port:q.port,path:q.path||"/",hostHdr:host+((con?q.port!==443:q.port!==80)?":"+q.port:""),tls:con,sni:host,method:con?"GET":(q.method||"GET"),ua:q.ua,xff:ip,__direct:true});
  if(!r||!r.ok) return fail(con?503:504,"The system cannot communicate with the external server ( "+host+" ). The Internet server may be busy, may be permanently down, or may be unreachable because of network problems.（シミュレーター："+(r&&r.why==="refused"?"接続を拒否された":"つながらない（タイムアウト）")+"）");
  /* AMP（応答のファイル。Scan のときだけ、HTTP だけ） */
  const body=r.generic?["<html><body>It works</body></html>"]:(r.body||[]), txt=body.join("\n"); let amp=null;
  if(!con&&scan&&E.amp&&/octet-stream|pdf|zip/.test(String(r.ctype||""))){ const D=SE_DISP[sha256hex(txt)]; amp=D&&D.disp==="Malicious"?"Malicious":"Unknown";
    if(amp==="Malicious") return deny("BLOCK_AMP_RESP_12","This file has been blocked because it was found to contain malware.（シミュレーター：AMP の File Reputation が Malicious。"+String(q.path||"").split("/").pop()+"・SHA-256 "+sha256hex(txt).slice(0,16)+"…）",{hier:"DIRECT/"+host,mime:String(r.ctype||"application/octet-stream").split(";")[0],bytes:txt.length+250,amp:"Malicious"}); }
  e.tag=pass||"DEFAULT_CASE_12"; e.res="TCP_MISS"; e.code=con?200:(r.code||200); e.hier="DIRECT/"+host; e.mime=con?"-":String(r.ctype||"text/html").split(";")[0]; e.bytes=txt.length+(con?4300:250); wsaLog(T,wsaLine(e));
  wsaTrk(T,Object.assign({},e,{status:"許可",amp:amp}));
  if(con) return {code:200,up:r};
  return Object.assign({},r,{body:body,code:r.code||200,hdr:(r.hdr||[]).concat(["Via: 1.1 "+T.host+":"+(q.port||80)+" (Cisco-WSA/X)"])}); }
/* sqViaProxy（PC の curl.exe -x・Invoke-WebRequest -Proxy・Linux の curl -x）をラップ：つないだ先が WSA なら WSA が処理する */
(function(){ const v0=sqViaProxy; sqViaProxy=function(net,from,q,P){ try{ net.recompute(); const own=svOwnerOfIp(net,P.ip,from); if(own&&wsaDev(own)){ const T=wsaOf(own);
    const f=net.flow(from.id,P.ip,P.port,true); if(!f.ok||own.off||T.cur.ports.indexOf(P.port)<0){ const why=!f.ok?svWhy(f):"refused"; return {ok:true,proxyFail:true,f:f,tlsFail:why==="refused"?"curl: (7) Failed to connect to "+P.name+" port "+P.port+" after 1 ms: Connection refused":why==="acl"?"curl: (7) Failed to connect to "+P.name+" port "+P.port+" after 2 ms: No route to host":"curl: (28) Failed to connect to "+P.name+" port "+P.port+" after 129658 ms: Connection timed out",rc:why==="timeout"?28:7,why:why}; }
    const cip=f.seenSrc!=null?f.seenSrc:(from.lx?lxIp(from):ip2n(from.cfg.ip)), target=String(q.sni||q.hostHdr||q.host).replace(/:\d+$/,"");
    const R=wsaHandle(net,own,cip,{method:q.tls?"CONNECT":(q.method||"GET"),host:target,port:q.port,path:q.path,ua:q.ua});
    if(q.tls){ if(R.code!==200){ WSA_LAST=null; return {ok:true,f:f,end:own,tlsFail:"curl: (56) CONNECT tunnel failed, response "+R.code,rc:56,proxyCode:R.code}; } WSA_LAST=null; return Object.assign({},R.up,{f:f}); }
    return {ok:true,f:f,end:own,code:R.code,body:R.body,hdr:R.hdr,server:R.server||null,ctype:R.ctype,generic:false}; } }catch(e){ if(typeof console!=="undefined") console.error(e); } return v0.apply(this,arguments); }; })();
/* Invoke-WebRequest：WSA のブロックの画面は、PowerShell 5.1 と同じように本文の文字をエラーに出す */
(function(){ const g0=winHttpGet; winHttpGet=function(c,url,o){ WSA_LAST=null; try{ const r=g0.apply(this,arguments); WSA_LAST=null; return r; }catch(e){ const L=WSA_LAST; WSA_LAST=null;
    if(L&&L.page&&e&&e.constructor===WinErr&&!/\((403|503|504)\) /.test(String(e.message||""))) throw new WinErr("Invoke-WebRequest","\n"+L.page.join("\n"),"InvalidOperation: (System.Net.HttpWebRequest:HttpWebRequest) [Invoke-WebRequest], WebException","WebCmdletWebResponseException,Microsoft.PowerShell.Commands.InvokeWebRequestCommand"); throw e; } }; })();
/* WSA はプロキシのポートだけ受ける。WEB（インターネットの Web サーバーの代わり）は 80・443 */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(wsaDev(dv)) return !dv.off&&wsaOf(dv).cur.ports.indexOf(port)>=0?"ok":"refused";
  if(wsaWebDev(dv)) return !dv.off&&(port===80||port===443)?"ok":"refused"; return l0.apply(this,arguments); }; })();
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); try{ if(!r||!r.ok||!r.end) return r; const end=typeof r.end==="string"?net.dev(r.end):r.end; if(!wsaWebDev(end)) return r;
    const host=String(q.sni||q.hostHdr||q.host||"").replace(/:\d+$/,"").toLowerCase(), S=WSA_SITES[host], base={ok:true,f:r.f,end:r.end,dst:r.dst,server:"nginx",cert:q.tls?seCert(host):null}, p=String(q.path||"/").split("?")[0];
    if(!S) return Object.assign(base,{code:404,ctype:"text/html",body:["<html><body><h2>404 Not Found</h2></body></html>"]});
    if(host==="dl.example"){ const c=SE_SAMPLES[p]; if(c!=null) return Object.assign(base,{code:200,ctype:/\.pdf$/.test(p)?"application/pdf":"application/octet-stream",body:[c]});
      if(p==="/"||p==="/tools/") return Object.assign(base,{code:200,ctype:"text/html",body:["<html><body><h1>Tools</h1><a href=\"/tools/invoice_2026.exe\">invoice_2026.exe</a> <a href=\"/tools/report_q3.pdf\">report_q3.pdf</a></body></html>"]}); return Object.assign(base,{code:404,ctype:"text/html",body:["<html><body><h2>404 Not Found</h2></body></html>"]}); }
    return Object.assign(base,{code:200,ctype:"text/html",body:["<html><head><title>"+S.title+"</title></head><body><h1>"+S.title+"</h1><p>"+host+"（シミュレーター：ラボの Web サイト）</p></body></html>"]}); }catch(e){ if(typeof console!=="undefined") console.error(e); } return r; }; })();

/* ---------- CLI（AsyncOS をまねた、少しのコマンド） ---------- */
function WsaShell(net,id){ this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="wsa";
  this.print(["AsyncOS（シミュレーター）","Last login: "+wsaTs()+" from 10.247.10.100","Copyright (c) Cisco Systems, Inc."]); }
WsaShell.prototype=Object.create(PcShell.prototype);
WsaShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; const T=wsaOf(this.net.dev(this.id)); return (T?T.host:"wsa")+"> "; };
var WSA_CMDS=["tail","grep","status","commit","clearchanges","help","version"];
WsaShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); this.print([WSA_CMDS.join(" ")]); return input; };
WsaShell.prototype.complete=function(input){ if(/\s/.test(input)) return input; const w=WSA_CMDS.filter(function(x){ return x.indexOf(input)===0; }); return w.length===1?w[0]+" ":input; };
WsaShell.prototype.submit=EsaShell.prototype.submit;
WsaShell.prototype.run=function(line){ const net=this.net, dv=net.dev(this.id), T=wsaOf(dv), a=line.match(/"[^"]*"|\S+/g)||[], c=(a[0]||"").toLowerCase(), uq=function(s){ return String(s||"").replace(/^"|"$/g,""); };
  const note="（シミュレーター）accesslogs の行は Cisco の文書の例の形にそろえた。< > の中は最初の 2 つ（URL カテゴリーの略号・WBRS）だけを入れ、ほかは - にした";
  if(c==="tail"){ if(uq(a[1])!=="accesslogs") return ["（シミュレーター）このラボのログは accesslogs だけです（例 tail accesslogs）"]; const n=+(a[2]||20)||20; return [note,"Press Ctrl-C to stop.（シミュレーター：最後の "+n+" 行を出して止まります）"].concat(T.logs.slice(-n)); }
  if(c==="grep"){ const pat=uq(a[1]); if(!pat||uq(a[2])!=="accesslogs") return ["（シミュレーター）grep \"文字\" accesslogs の形で使います"]; const L=T.logs.filter(function(l){ return l.toLowerCase().indexOf(pat.toLowerCase())>=0; }); return L.length?[note].concat(L):["（シミュレーター）見つかりませんでした"]; }
  if(c==="commit"){ const r=wsaAct(net,dv,"commit"); if(!r.ok) return ["There are no changes to commit."]; return ["Please enter some comments describing your changes:","[]> ","（シミュレーター：コメントの入力は省略）",r.msg]; }
  if(c==="clearchanges"){ const r=wsaAct(net,dv,"clear"); return [r.ok?"Changes cleared: "+wsaTs():"There are no changes to clear."]; }
  if(c==="status"){ const C=T.cur; return ["（シミュレーター）Status as of: "+wsaTs(),"Up since: "+wsaTs(Date.now()-86400000),"System status: Online","Web Proxy: Enabled（HTTP Ports to Proxy: "+C.ports.join(", ")+"）",
      "Identification Profiles: "+(C.ids.map(function(x){ return x.name; }).concat(["Global Identification Profile"]).join(" → ")),"Access Policies: "+(C.aps.map(function(x){ return x.name; }).concat(["Global Policy"]).join(" → ")),
      "Transactions: "+T.logs.length,"Uncommitted changes: "+(T.dirty?"yes":"no")]; }
  if(c==="version") return ["（シミュレーター）Cisco Secure Web Appliance（AsyncOS）。版の数字はこのラボでは出しません"];
  if(c==="help") return [WSA_CMDS.join(" "),"（シミュレーター）このラボで動く CLI のコマンドはこれだけです。設定は右のペインの画面（GUI）で行います"];
  return ["（シミュレーター）このラボの CLI にないコマンドです："+c+"（help で一覧。設定は右のペインの画面で行います）"]; };

/* ---------- 置く・テンプレート ---------- */
Net.prototype.makeWsa=function(id,kind){ const dv=this.dev(id); if(!dv) return null; if(kind==="web") dv.wsaweb={v:1}; else { dv.wsa={v:1}; WSAC(dv.cfg); } return dv; };
Builder.prototype.wsa=function(id,label,x,y,ip,mask,gw,dns,kind){ const d=this.net.addDevice("server",x,y,{id:id,label:label,host:label}); this.net.makeWsa(id,kind); this.pc(id,ip,mask,gw); d.cfg.dns=[].concat(dns||[]); return this; };
Builder.prototype.wsaDo=function(id,act,o){ const r=wsaAct(this.net,this.net.dev(id),act,o); if(!r.ok) throw new Error("wsaDo "+act+": "+r.msg); return r; };
