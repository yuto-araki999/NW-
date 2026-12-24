/* =====================================================================
   #240-5 — Cisco Secure Network Analytics（SNA。前の名前は Stealthwatch）エンジン
     機器：type server＋dv.sna（Manager と Flow Collector をラボでは 1 台にした）。状態は cfg.sna。
     受け取り：ルーターの Flexible NetFlow の出力（base の nfExportBatch）をラップし、宛先が SNA で UDP ポートが Flow Collector のポート（既定 2055）なら取り込む。
       Flow Collector が使うには、レコードに 送信元・宛先の IP、ポート、プロトコル、バイト数、パケット数 がいる（Cisco の文書 220518）。
       match が足りないレコードは取り込めない（数える）。collect counter bytes がないとバイト数は 0。
     Host Groups：Inside Hosts の下に自分で作るグループ（CIDR）。どれにも当たらないホストは Outside Hosts（Catch All）。
     アラーム（このラボの判定。しきい値はラボの値）：
       Recon … Inside のホストが、短いフロー（パケット 3 つ以下）で 15 以上の「宛先・ポート」に触った
       Suspect Data Hoarding … Inside のホストが、Inside のホストから 100 MB 以上を受け取った
       Suspect Data Loss（Exfiltration）… Inside のホストが、Outside のホストへ 100 MB 以上を送った
       Custom Security Event … 自分で作るルール（送信元のホスト グループ・宛先のホスト グループ・宛先ポート）に当たるフロー
     iperf3 に -R（逆向き：サーバーからクライアントへ送る）を足した。
   ===================================================================== */
var SNA_TH={recon:15,hoard:100e6,loss:100e6};
function snaDev(d){ return !!(d&&d.sna); }
function snaFactory(){ return {host:"sna-mgr",port:2055,groups:[],cse:[],flows:[],exp:{},drop:{port:0,template:0},alarms:[],n:0}; }
function SNAC(c){ return c.sna||(c.sna=snaFactory()); }
function snaOf(dv){ return dv&&dv.sna?SNAC(dv.cfg):null; }
function snaGroupOf(T,ip){ let best=null; T.groups.forEach(function(G){ G.cidrs.forEach(function(c){ const C=m365Cidr(c); if(C&&((ip&C.mask)>>>0)===C.net&&(!best||C.len>best.len)) best={name:G.name,len:C.len}; }); }); return best?best.name:null; }
function snaInside(T,ip){ return !!snaGroupOf(T,ip); }
function snaGrpTxt(T,ip){ const g=snaGroupOf(T,ip); return g?"Inside Hosts › "+g:"Outside Hosts（Catch All）"; }
function snaFmtB(b){ return b>=1e9?(b/1e9).toFixed(2)+" GB":b>=1e6?(b/1e6).toFixed(1)+" MB":b>=1e3?(b/1e3).toFixed(1)+" KB":b+" B"; }
/* ---------- 取り込み ---------- */
function snaIngest(net,sd,d,name,recs,x){ const T=snaOf(sd), dv=net.dev(d), c=dv.cfg, M=c.flow&&c.flow.monitors[name], R=M&&c.flow.records[M.record]||null;
  /* エクスポーターの送信元：flow exporter の source があればそのインターフェースのアドレス、なければ出ていくインターフェースのアドレス */
  const exIp=(function(){ const XE=x&&c.flow&&c.flow.exporters&&c.flow.exporters[x.name], sf=XE&&XE.src&&c.ifs&&c.ifs[XE.src]; if(sf&&sf.ip) return ip2n(sf.ip); const V=net.view||net.recompute(); return net.srcIpFor(d,ip2n(sd.cfg.ip)); })(), E=T.exp[c.host]||(T.exp[c.host]={host:c.host,ip:exIp!=null?n2ip(exIp):"",flows:0,last:0,ifs:{}});
  if(exIp!=null) E.ip=n2ip(exIp);
  const m=R?R.match:{}, need=["src","dst","proto","sport","dport"].filter(function(k){ return !m[k]; });
  if(R&&need.length){ T.drop.template+=recs.length; E.bad="レコードに "+need.map(function(k){ return {src:"ipv4 source address",dst:"ipv4 destination address",proto:"ipv4 protocol",sport:"transport source-port",dport:"transport destination-port"}[k]; }).join("・")+" の match がない"; return; }
  const noBytes=R&&!R.collect.bytes, noPk=R&&!R.collect.pkts; E.bad=noBytes||noPk?"レコードに collect counter "+[noBytes?"bytes":null,noPk?"packets":null].filter(Boolean).join("・")+" がない（"+(noBytes?"バイト数":"パケット数")+"は 0 として扱う）":null;
  recs.forEach(function(e){ E.flows++; E.last=Date.now(); if(e.inIf) E.ifs[e.inIf]=(E.ifs[e.inIf]||0)+1;
    T.flows.push({ts:Date.now(),exp:c.host,src:e.src,dst:e.dst,proto:e.proto,sport:e.sport,dport:e.dport,bytes:noBytes?0:e.bytes,pkts:noPk?0:e.pkts,inIf:e.inIf||"",outIf:e.outIf||""}); });
  if(T.flows.length>2000) T.flows.splice(0,T.flows.length-2000); snaAnalyze(T); }
/* ---------- 判定（毎回、保存しているフロー全部から作り直す） ---------- */
function snaAnalyze(T){ const al=[], add=function(host,name,cat,peer,detail){ const k=host+"|"+name+"|"+(peer||""); if(al.some(function(a){ return a.k===k; })) return; al.push({k:k,host:host,name:name,cat:cat,peer:peer||"",detail:detail}); };
  const by={}; T.flows.forEach(function(f){ const s=f.src, d=f.dst;
    if(snaInside(T,s)){ const X=by[s]||(by[s]={scan:{},hoard:0,loss:0,lossPeer:{},hoardPeer:{}}); if(f.pkts<=3&&f.proto===6&&f.dport<49152) X.scan[d+":"+f.dport]=1; if(!snaInside(T,d)){ X.loss+=f.bytes; X.lossPeer[d]=(X.lossPeer[d]||0)+f.bytes; } }
    if(snaInside(T,d)&&snaInside(T,s)){ const Y=by[d]||(by[d]={scan:{},hoard:0,loss:0,lossPeer:{},hoardPeer:{}}); Y.hoard+=f.bytes; Y.hoardPeer[s]=(Y.hoardPeer[s]||0)+f.bytes; }
    T.cse.forEach(function(r){ if(r.off) return; const gs=snaGroupOf(T,s), gd=snaGroupOf(T,d); const okS=r.src==="Any"||(r.src==="Outside Hosts"?!gs:gs===r.src), okD=r.dst==="Any"||(r.dst==="Outside Hosts"?!gd:gd===r.dst);
      if(okS&&okD&&(r.port==="any"||+r.port===f.dport)&&(r.proto==="any"||(r.proto==="tcp"?f.proto===6:f.proto===17))) add(n2ip(s),"Custom Security Event："+r.name,"Custom",n2ip(d)+(f.dport?":"+f.dport:""),"ルール「"+r.name+"」に当たるフロー（"+(r.src)+" → "+(r.dst)+(r.port!=="any"?"・ポート "+r.port:"")+"）"); }); });
  Object.keys(by).forEach(function(ip){ const X=by[ip], h=n2ip(+ip), n=Object.keys(X.scan).length;
    if(n>=SNA_TH.recon) add(h,"Recon","Recon","","短いフローで "+n+" 個の宛先・ポートに触った（ポート スキャンのような動き。このラボのしきい値 "+SNA_TH.recon+"）");
    if(X.hoard>=SNA_TH.hoard){ const p=Object.keys(X.hoardPeer).sort(function(a,b){ return X.hoardPeer[b]-X.hoardPeer[a]; })[0]; add(h,"Suspect Data Hoarding","Data Hoarding",n2ip(+p),"Inside のホストから "+snaFmtB(X.hoard)+" を受け取った（このラボのしきい値 100 MB）"); }
    if(X.loss>=SNA_TH.loss){ const p=Object.keys(X.lossPeer).sort(function(a,b){ return X.lossPeer[b]-X.lossPeer[a]; })[0]; add(h,"Suspect Data Loss","Exfiltration",n2ip(+p),"Outside のホストへ "+snaFmtB(X.loss)+" を送った（このラボのしきい値 100 MB）"); } });
  const old={}; (T.alarms||[]).forEach(function(a){ old[a.k]=a.ts; }); al.forEach(function(a){ a.ts=old[a.k]||Date.now(); }); T.alarms=al.sort(function(a,b){ return b.ts-a.ts; }); }
(function(){ const e0=Net.prototype.nfExportBatch; Net.prototype.nfExportBatch=function(d,name,x,recs){ const st0=((this.r(d).nfx||{})[x.name]||{}).pk||0; e0.apply(this,arguments);
  try{ const st1=((this.r(d).nfx||{})[x.name]||{}).pk||0; if(st1<=st0) return; const sd=svOwnerOfIp(this,ip2n(x.ip),this.dev(d)); if(!sd||!snaDev(sd)||sd.off) return; const T=snaOf(sd);
    if((x.port||9995)!==T.port){ T.drop.port+=recs.length; T.drop.portLast=(x.port||9995); return; } snaIngest(this,sd,d,name,recs,x); }catch(e){ if(typeof console!=="undefined") console.error(e); } }; })();
/* ---------- 画面の操作（画面とテストで共通） ---------- */
function snaAct(net,dv,act,o){ const T=snaOf(dv); o=o||{}; const R=function(ok,msg){ return {ok:ok,msg:msg}; }; if(!T) return R(false,"Secure Network Analytics ではありません");
  const nm=String(o.name||"").trim();
  if(act==="grpAdd"||act==="grpSet"){ if(!/^[A-Za-z0-9][A-Za-z0-9 ._-]{0,30}$/.test(nm)) return R(false,"名前は英数字で入れます（例 Servers）"); const cs=String(o.cidrs||"").split(/[\s,]+/).filter(Boolean).map(function(x){ const c=m365Cidr(x); return c?c.txt:null; });
    if(!cs.length||cs.some(function(x){ return !x; })) return R(false,"範囲は CIDR で入れます（例 10.251.10.0/24）"); const G=T.groups.filter(function(g){ return g.name===nm; })[0];
    if(act==="grpAdd"){ if(G) return R(false,"同じ名前のホスト グループがあります"); T.groups.push({name:nm,cidrs:cs}); } else { if(!G) return R(false,"そのホスト グループはありません"); G.cidrs=cs; }
    snaAnalyze(T); return R(true,"Host Groups：Inside Hosts › "+nm+"（"+cs.join(", ")+"）を保存しました"); }
  if(act==="grpDel"){ T.groups=T.groups.filter(function(g){ return g.name!==nm; }); snaAnalyze(T); return R(true,"ホスト グループ "+nm+" を消しました"); }
  if(act==="cseAdd"){ if(!nm) return R(false,"名前を入れます"); const gs=T.groups.map(function(g){ return g.name; }).concat(["Outside Hosts","Any"]); if(gs.indexOf(o.src)<0||gs.indexOf(o.dst)<0) return R(false,"Subject と Peer のホスト グループを選びます");
    const port=String(o.port||"any").trim(); if(port!=="any"&&!(+port>=1&&+port<=65535)) return R(false,"ポートは any か 1〜65535"); T.cse=T.cse.filter(function(r){ return r.name!==nm; });
    T.cse.push({name:nm,src:o.src,dst:o.dst,port:port,proto:["tcp","udp","any"].indexOf(o.proto)>=0?o.proto:"tcp"}); snaAnalyze(T); return R(true,"Custom Security Event「"+nm+"」（"+o.src+" → "+o.dst+(port!=="any"?"・"+(o.proto||"tcp")+" "+port:"")+"）を保存しました"); }
  if(act==="cseDel"){ T.cse=T.cse.filter(function(r){ return r.name!==nm; }); snaAnalyze(T); return R(true,"Custom Security Event「"+nm+"」を消しました"); }
  if(act==="clear"){ T.flows=[]; T.alarms=[]; T.exp={}; T.drop={port:0,template:0}; return R(true,"（シミュレーター）保存しているフローとアラームを消しました"); }
  return R(false,"（シミュレーター）この操作はありません："+act); }
/* Flow Search（画面とテストで共通） */
function snaSearch(T,o){ o=o||{}; const s=o.subject?ip2n(String(o.subject).trim()):null, p=o.peer?ip2n(String(o.peer).trim()):null, port=o.port?+o.port:null;
  return T.flows.filter(function(f){ return (s==null||f.src===s||f.dst===s)&&(p==null||f.src===p||f.dst===p)&&(port==null||f.dport===port||f.sport===port); }).slice(-200).reverse(); }
/* SNA は NetFlow（UDP）を受けるだけ。管理の画面は右のペイン */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(snaDev(dv)) return !dv.off&&port===443?"ok":"refused"; return l0.apply(this,arguments); }; })();
/* ---------- iperf3 -R（サーバーからクライアントへ送る） ---------- */
(function(){ const i0=LX_CMDS.iperf3; LX_CMDS.iperf3=function(sh,a,io){ const ri=a.indexOf("-R"); if(ri<0) return i0.apply(this,arguments);
  if(!sh.need("iperf3","iperf3",io)) return 127; const b=a.slice(); b.splice(ri,1); const o=lxOpts(b,["c","t","p","b","P","l","n","i"]), net=sh.net, port=+(o.p||5201); if(!o.c) return i0.call(this,sh,b,io);
  const dst=lxResolve(net,sh.dv,o.c); if(dst==null){ io.err("iperf3: error - unable to connect to server: Name or service not known"); return 1; }
  const f=net.flow(sh.id,dst,port,false); if(!f.ok){ io.err("iperf3: error - unable to connect to server: "+(f.why==="refused"?"Connection refused":"Connection timed out")); return 1; }
  const secs=Math.min(30,Math.max(1,+(o.t||10))), src=lxIp(sh.dv), lp=40000+(h32(sh.id+Date.now())%20000), seg=1448+52, per=Math.round(94e6/8/seg), sd=f.end;
  io.out(["Connecting to host "+o.c+", port "+port,"Reverse mode, remote host "+o.c+" is sending","[  5] local "+n2ip(src)+" port "+lp+" connected to "+n2ip(dst)+" port "+port,"[ ID] Interval           Transfer     Bitrate"]);
  let t=0; const t0=Date.now()-1000;
  const tick=function(){ if(sh.abort||t>=secs) return done(); t++; const ctx={nat:{}}, vt=t0+t*1000;
    const w=net.walk(sd,{proto:"tcp",src:f.dstSeen!=null?f.dstSeen:dst,dst:f.seenSrc!=null?f.seenSrc:src,sport:port,dport:lp,len:seg,vt:vt},{learn:true,ctx:ctx,n:per});
    if(w.ok) net.walk(sh.id,{proto:"tcp",src:src,dst:dst,sport:lp,dport:port,len:66,vt:vt},{learn:true,ctx:{nat:{}},n:Math.max(1,Math.round(per/2))});
    io.out("[  5]   "+(t-1).toFixed(2)+"-"+t.toFixed(2)+"   sec  "+padL((per*1448/1048576).toFixed(1)+" MBytes",10)+"  "+padL((per*1448*8/1e6).toFixed(1)+" Mbits/sec",15)); return lxSleep(sh,300).then(tick); };
  const done=function(){ const by=per*1448*t; io.out(["- - - - - - - - - - - - - - - - - - - - - - - - -","[ ID] Interval           Transfer     Bitrate         Retr","[  5]   0.00-"+t.toFixed(2)+"  sec  "+(by/1048576).toFixed(1)+" MBytes  "+(by*8/t/1e6).toFixed(1)+" Mbits/sec    0             sender",
      "[  5]   0.00-"+t.toFixed(2)+"  sec  "+(by/1048576).toFixed(1)+" MBytes  "+(by*8/t/1e6).toFixed(1)+" Mbits/sec                  receiver","","iperf Done."]); return 0; };
  return tick(); }; })();
/* ---------- 置く ---------- */
Net.prototype.makeSna=function(id){ const dv=this.dev(id); if(!dv) return null; dv.sna={v:1}; SNAC(dv.cfg); return dv; };
Builder.prototype.sna=function(id,label,x,y,ip,mask,gw){ this.net.addDevice("server",x,y,{id:id,label:label,host:label}); this.net.makeSna(id); this.pc(id,ip,mask,gw); return this; };
Builder.prototype.snaDo=function(id,act,o){ const r=snaAct(this.net,this.net.dev(id),act,o); if(!r.ok) throw new Error("snaDo "+act+": "+r.msg); return r; };
