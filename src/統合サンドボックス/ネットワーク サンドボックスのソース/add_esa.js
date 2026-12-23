/* =====================================================================
   #240-2 — Cisco Secure Email Gateway（ESA。AsyncOS）エンジン＋Talos の評価（SBRS）＋Secure Malware Analytics（File Reputation）
     機器：type server＋dv.esa、設定は cfg.esa。画面で変えた設定は「まだ反映していない設定（stg）」に入り、Commit で「動いている設定（cur）」になる。
     受け取り（リスナー IncomingMail、TCP 25）：HAT（送信元グループ＝IP・CIDR・ドメイン・SBRS の範囲、上から順）→ Mail Flow Policy
       （TRUSTED・ACCEPTED・THROTTLED・BLOCKED・RELAYED）→ RAT（受け取るドメイン。既定は REJECT）→ Incoming Mail Policy の
       アンチスパム（キーワードで判定するラボのエンジン）・アンチウイルス・AMP（添付の SHA-256 を SE_DISP で判定）→ SMTP Routes か MX で配送。
     Postfix のモデル（add_sv10.js の pfRun・pfSmtpIn）とつながる：送る側の pfRun が esaSmtpIn を呼び、ESA は pfSmtpIn で渡す。
     mail_logs の行は Cisco の文書の例の形（New SMTP ICID … / ICID n REJECT SG … match sbrs[…] SBRS … / Rejected by RAT / Message done DCID …）。
     形を確かめられなかった行は「（シミュレーター）」を付けて日本語にした。
   ===================================================================== */
var ESA_SBRS={"198.51.100.25":3.5,"192.0.2.66":-7.8,"198.51.100.40":-2.1};   /* Talos の評価（ラボの値）。ないものは None */
var ESA_POOR="Your access to this mail system has been rejected due to the sending MTA's poor reputation. If you believe that this failure is in error, please contact the intended recipient via alternate means.";
var ESA_SPAMW=["当選","無料プレゼント","今すぐクリック","winner","free gift","act now"];
var ESA_POLS=["TRUSTED","ACCEPTED","THROTTLED","BLOCKED","RELAYED"];
function esaDev(d){ return !!(d&&d.esa); }
function esaDefCfg(){ return {hat:[{name:"RELAYLIST",pol:"RELAYED",snd:[]},{name:"ALLOWED_LIST",pol:"TRUSTED",snd:[]},{name:"BLOCKED_LIST",pol:"BLOCKED",snd:["sbrs[-10.0:-3.0]"]},
    {name:"SUSPECTLIST",pol:"THROTTLED",snd:["sbrs[-3.0:-1.0]"]},{name:"UNKNOWNLIST",pol:"ACCEPTED",snd:["sbrs[-1.0:10.0]"]}],
  rat:[], routes:[], pol:{as:true,asAct:"deliver",av:true,amp:false,ampAct:"drop"}}; }
function esaFactory(){ const c=esaDefCfg(); return {host:"esa.minato.example",cur:c,stg:JSON.parse(JSON.stringify(c)),dirty:false,commitAt:null,icid:100,mid:200,dcid:50,logs:[],trk:[],q:[],quar:[],rdns:{}}; }
function ESAC(c){ return c.esa||(c.esa=esaFactory()); }
function esaOf(dv){ return dv&&dv.esa?ESAC(dv.cfg):null; }
function esaTs(t){ const d=new Date((t||Date.now())+9*3600000); return ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"][d.getUTCDay()]+" "+MON[d.getUTCMonth()]+" "+String(d.getUTCDate()).padStart(2," ")+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+" "+d.getUTCFullYear(); }
function esaLog(T,msg){ T.logs.push(esaTs()+" Info: "+msg); if(T.logs.length>400) T.logs.splice(0,T.logs.length-400); }
function esaSbrs(ip){ const n=ip2n(ip); if(n==null) return null; const a=n>>>24, b=(n>>>16)&255; if(a===10||(a===172&&b>=16&&b<=31)||(a===192&&b===168)) return "rfc1918"; return ESA_SBRS[n2ip(n)]!=null?ESA_SBRS[n2ip(n)]:null; }
function esaSbTxt(sb){ return sb==="rfc1918"?"rfc1918":sb==null?"None":(sb>=0?"":"")+sb.toFixed(1); }
/* 送信元の書き方：IP・CIDR・ドメイン（.partner.example で下も）・sbrs[a:b]・sbrs[none] */
function esaSndOk(s){ s=String(s||"").trim().toLowerCase(); if(/^sbrs\[none\]$/.test(s)) return s; const m=/^sbrs\[(-?\d+(?:\.\d+)?):(-?\d+(?:\.\d+)?)\]$/.exec(s);
  if(m){ const a=+m[1], b=+m[2]; if(a<-10||b>10||a>b) return null; return "sbrs["+a.toFixed(1)+":"+b.toFixed(1)+"]"; }
  if(/^\d{1,3}(\.\d{1,3}){3}(\/\d{1,2})?$/.test(s)){ const c=m365Cidr(s.indexOf("/")<0?s+"/32":s); return c?(s.indexOf("/")<0?s:c.txt):null; }
  if(/^\.?([a-z0-9-]+\.)+[a-z]{2,}$/.test(s)) return s; return null; }
function esaSndHit(s,ip,host,sb){ if(s==="sbrs[none]") return sb==null; const m=/^sbrs\[(-?[\d.]+):(-?[\d.]+)\]$/.exec(s); if(m) return typeof sb==="number"&&sb>=+m[1]&&sb<=+m[2];
  if(/^\d/.test(s)) return s.indexOf("/")<0?s===ip:m365InCidr(ip2n(ip),s);
  if(!host) return false; host=host.toLowerCase(); return s.charAt(0)==="."?host.slice(-s.length)===s:host===s; }
function esaHat(C,ip,host,sb){ for(let i=0;i<C.hat.length;i++){ const G=C.hat[i]; for(let j=0;j<G.snd.length;j++) if(esaSndHit(G.snd[j],ip,host,sb)) return {g:G.name,pol:G.pol,rule:G.snd[j]}; } return {g:null,pol:"ACCEPTED",rule:"ALL"}; }
function esaRatOk(C,dom){ dom=String(dom||"").toLowerCase(); return C.rat.some(function(r){ const d=r.dom.toLowerCase(); return r.act==="accept"&&(dom===d||(d.charAt(0)==="."&&dom.slice(-d.length)===d)); }); }
function esaSpam(M){ const t=(String(M.subj||"")+"\n"+String(M.body||"")).toLowerCase(); return ESA_SPAMW.some(function(w){ return t.indexOf(w.toLowerCase())>=0; }); }
function esaTrk(T,e){ T.trk.unshift(Object.assign({ts:Date.now()},e)); if(T.trk.length>80) T.trk.length=80; }

/* ---------- 画面の操作（画面とテストで共通） ---------- */
function esaAct(net,dv,act,o){ const T=esaOf(dv); o=o||{}; const R=function(ok,msg,x){ return Object.assign({ok:ok,msg:msg},x||{}); }; if(!T) return R(false,"Secure Email Gateway ではありません");
  const S=T.stg, chg=function(msg){ T.dirty=JSON.stringify(T.stg)!==JSON.stringify(T.cur); return R(true,msg+(T.dirty?"（まだ反映していません。Commit Changes で反映します）":"")); };
  if(act==="ratAdd"){ const d=String(o.dom||"").trim().toLowerCase(); if(!/^\.?([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)) return R(false,"ドメインの形が正しくありません（例 minato.example）"); if(S.rat.some(function(r){ return r.dom===d; })) return R(false,"同じドメインがあります");
    S.rat.push({dom:d,act:o.reject?"reject":"accept"}); return chg("RAT に "+d+"（"+(o.reject?"Reject":"Accept")+"）を足しました"); }
  if(act==="ratDel"){ const d=String(o.dom||"").toLowerCase(); S.rat=S.rat.filter(function(r){ return r.dom!==d; }); return chg("RAT から "+d+" を外しました"); }
  if(act==="routeAdd"){ const d=String(o.dom||"").trim().toLowerCase(), h=String(o.dest||"").trim(); if(!/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(d)) return R(false,"ドメインの形が正しくありません"); if(ip2n(h)==null&&!/^([a-z0-9-]+\.)+[a-z]{2,}$/i.test(h)) return R(false,"宛先は IP アドレスかホスト名");
    S.routes=S.routes.filter(function(r){ return r.dom!==d; }); S.routes.push({dom:d,dest:h}); return chg("SMTP Routes：　"+d+" → "+h); }
  if(act==="routeDel"){ const d=String(o.dom||"").toLowerCase(); S.routes=S.routes.filter(function(r){ return r.dom!==d; }); return chg("SMTP Routes から "+d+" を外しました"); }
  if(act==="sndAdd"||act==="sndDel"){ const G=S.hat.filter(function(g){ return g.name===o.group; })[0]; if(!G) return R(false,"その送信元グループはありません"); const s=esaSndOk(o.snd);
    if(act==="sndAdd"){ if(!s) return R(false,"送信元は IP・CIDR・ドメイン・sbrs[-10.0:-3.0]・sbrs[none] の形で入れます"); if(G.snd.indexOf(s)>=0) return R(false,"同じものがあります"); G.snd.push(s); return chg(G.name+" に "+s+" を足しました"); }
    G.snd=G.snd.filter(function(x){ return x!==String(o.snd||"").toLowerCase()&&x!==s; }); return chg(G.name+" から外しました"); }
  if(act==="polSet"){ const P=S.pol; if(o.as!=null) P.as=!!o.as; if(o.asAct!=null){ if(["deliver","tag","quarantine","drop"].indexOf(o.asAct)<0) return R(false,"スパムの動作を選びます"); P.asAct=o.asAct; }
    if(o.av!=null) P.av=!!o.av; if(o.amp!=null) P.amp=!!o.amp; if(o.ampAct!=null){ if(["drop","deliver"].indexOf(o.ampAct)<0) return R(false,"AMP の動作を選びます"); P.ampAct=o.ampAct; } return chg("Incoming Mail Policies（Default Policy）を保存しました"); }
  if(act==="commit"){ if(!T.dirty) return R(false,"反映していない変更はありません"); T.cur=JSON.parse(JSON.stringify(T.stg)); T.dirty=false; T.commitAt=Date.now(); return R(true,"Changes committed: "+esaTs(T.commitAt)); }
  if(act==="clear"){ T.stg=JSON.parse(JSON.stringify(T.cur)); T.dirty=false; return R(true,"反映していない変更を取り消しました"); }
  if(act==="flush"){ const n=esaFlush(net,dv); return R(true,"配送待ちの "+n.tried+" 通を送り直しました（届いたもの "+n.sent+"）",n); }
  if(act==="quarRel"||act==="quarDel"){ const i=T.quar.findIndex(function(x){ return String(x.mid)===String(o.mid); }); if(i<0) return R(false,"そのメッセージはありません"); const X=T.quar.splice(i,1)[0];
    if(act==="quarDel"){ esaLog(T,"（シミュレーター）MID "+X.mid+" をスパムの隔離から削除"); return R(true,"MID "+X.mid+" を削除しました"); }
    esaLog(T,"（シミュレーター）MID "+X.mid+" をスパムの隔離から解放して配送"); esaDeliver(net,dv,X,0); return R(true,"MID "+X.mid+" を解放して配送しました"); }
  return R(false,"（シミュレーター）この操作はありません："+act); }

/* ---------- 受け取り ---------- */
function esaSmtpIn(net,dv,cip,cname,M,rcpts,depth){ const T=esaOf(dv), C=T.cur, icid=++T.icid, ip=n2ip(cip), host=T.rdns[ip]||null, sb=esaSbrs(ip);
  esaLog(T,"New SMTP ICID "+icid+" interface Data 1 ("+dv.cfg.ip+") address "+ip+" reverse dns host "+(host||"unknown")+" verified "+(host?"yes":"no"));
  const H=esaHat(C,ip,host,sb), act=H.pol==="BLOCKED"?"REJECT":H.pol==="RELAYED"?"RELAY":"ACCEPT";
  esaLog(T,"ICID "+icid+" "+act+" SG "+(H.g||"None")+" match "+H.rule+" SBRS "+esaSbTxt(sb));
  if(act==="REJECT"){ esaLog(T,"ICID "+icid+" close"); esaTrk(T,{kind:"conn",icid:icid,ip:ip,sg:H.g,pol:H.pol,sbrs:esaSbTxt(sb),from:M.from,to:rcpts.join(", "),status:"接続を拒否（HAT）"});
    return {ok:[],rej:rcpts.map(function(r){ return {r:r,code:"554",msg:ESA_POOR}; })}; }
  const mid=++T.mid, ok=[], rej=[]; esaLog(T,"Start MID "+mid+" ICID "+icid); esaLog(T,"MID "+mid+" ICID "+icid+" From: <"+M.from+">");
  rcpts.forEach(function(r){ const dom=String(r).split("@")[1]||""; if(act==="RELAY"||esaRatOk(C,dom)){ esaLog(T,"MID "+mid+" ICID "+icid+" RID "+ok.length+" To: <"+r+">"); ok.push(r); }
    else { esaLog(T,"MID "+mid+" ICID "+icid+" To: <"+r+"> Rejected by RAT"); rej.push({r:r,code:"550",msg:"#5.1.0 Address rejected."}); } });
  const base={mid:mid,icid:icid,ip:ip,sg:H.g||"ALL",pol:H.pol,sbrs:esaSbTxt(sb),from:M.from,subj:M.subj||"",dir:act==="RELAY"?"outbound":"inbound"};
  if(!ok.length){ esaLog(T,"（シミュレーター）MID "+mid+" 宛先がすべて RAT で拒否された（メッセージは受け取らない）"); esaLog(T,"ICID "+icid+" close"); esaTrk(T,Object.assign({kind:"msg",to:rcpts.join(", "),status:"宛先を拒否（RAT）"},base)); return {ok:[],rej:rej}; }
  const size=String(M.body||"").length+400+(M.att||[]).reduce(function(a,x){ return a+String(x.content||"").length; },0);
  esaLog(T,"MID "+mid+" Message-ID '<"+M.msgid+">'"); esaLog(T,"MID "+mid+" Subject '"+(M.subj||"")+"'"); esaLog(T,"MID "+mid+" ready "+size+" bytes from <"+M.from+">");
  esaLog(T,"MID "+mid+" matched all recipients for per-recipient policy DEFAULT in the "+base.dir+" table"); esaLog(T,"ICID "+icid+" close");
  const X=Object.assign({},M,{to:ok,mid:mid,icid:icid,ver:{}}); let fate="deliver";
  if(base.dir==="inbound"){
    if(C.pol.as&&H.pol!=="TRUSTED"){ const pos=esaSpam(M); X.ver.as=pos?"positive":"negative"; esaLog(T,"MID "+mid+" using engine: CASE spam "+X.ver.as);
      if(pos){ if(C.pol.asAct==="drop") fate="drop-spam"; else if(C.pol.asAct==="quarantine") fate="quarantine"; else if(C.pol.asAct==="tag") X.subj="[SPAM] "+(X.subj||""); } }
    else if(H.pol==="TRUSTED") X.ver.as="skipped（TRUSTED）";
    if(C.pol.av){ X.ver.av="negative"; esaLog(T,"MID "+mid+" antivirus negative"); }
    if(C.pol.amp&&(M.att||[]).length){ const bad=M.att.filter(function(a){ const D=SE_DISP[sha256hex(String(a.content||""))]; return D&&D.disp==="Malicious"; });
      X.ver.amp=bad.length?"MALICIOUS（"+bad.map(function(a){ return a.name; }).join(", ")+"）":"UNKNOWN";
      esaLog(T,"（シミュレーター）MID "+mid+" AMP（File Reputation）の判定："+X.ver.amp); if(bad.length&&C.pol.ampAct==="drop"&&fate==="deliver") fate="drop-amp"; } }
  if(fate==="drop-spam"||fate==="drop-amp"){ esaLog(T,"（シミュレーター）MID "+mid+" "+(fate==="drop-amp"?"AMP で悪いファイルが見つかったので":"スパムと判定したので")+"メッセージを捨てた"); esaLog(T,"Message finished MID "+mid+" done");
    esaTrk(T,Object.assign({kind:"msg",to:ok.join(", "),ver:X.ver,status:fate==="drop-amp"?"捨てた（AMP：悪いファイル）":"捨てた（スパム）"},base)); }
  else if(fate==="quarantine"){ esaLog(T,"（シミュレーター）MID "+mid+" スパムと判定したので Spam Quarantine に入れた"); T.quar.unshift(X); esaTrk(T,Object.assign({kind:"msg",to:ok.join(", "),ver:X.ver,status:"Spam Quarantine に入れた"},base)); }
  else { esaLog(T,"MID "+mid+" queued for delivery"); const r=esaDeliver(net,dv,X,(depth||0)+1); esaTrk(T,Object.assign({kind:"msg",to:ok.join(", "),ver:X.ver,subj:X.subj,status:r.sent===r.n?"配送した（"+r.dest.join(", ")+"）":r.sent?"一部を配送した":"配送待ち（"+r.why+"）"},base)); }
  return {ok:ok,rej:rej,qid:String(mid),resp:"ok:  Message "+mid+" accepted"}; }
/* ---------- 配送（SMTP Routes → なければ MX） ---------- */
function esaRoute(net,dv,dom){ const T=esaOf(dv), C=T.cur, R=C.routes.filter(function(r){ return r.dom===dom; })[0];
  if(R){ const ip=ip2n(R.dest)!=null?ip2n(R.dest):lxResolveDns(net,dv,R.dest); return ip==null?{ok:false,why:"宛先の名前を引けない（"+R.dest+"）"}:{ok:true,ip:ip,name:R.dest}; }
  const r=svLookup(net,dv,dom,"MX"); if(r.status==="ok"&&r.resp.rcode==="NOERROR"){ const M=r.resp.ans.filter(function(x){ return x.type==="MX"; }).map(function(x){ const p=String(x.data).split(/\s+/); return {pref:+p[0],h:String(p[1]||"").replace(/\.$/,"")}; }).sort(function(a,b){ return a.pref-b.pref; })[0];
    if(M){ const a=lxResolveDns(net,dv,M.h); if(a!=null) return {ok:true,ip:a,name:M.h}; } }
  return {ok:false,why:"MX を引けない（"+dom+"）"}; }
function esaDeliver(net,dv,X,depth){ const T=esaOf(dv), out={n:X.to.length,sent:0,dest:[],why:""}, left=[]; if((depth||0)>6){ out.why="ループ"; return out; }
  const byDom={}; X.to.forEach(function(r){ const d=(String(r).split("@")[1]||"").toLowerCase(); (byDom[d]||(byDom[d]=[])).push(r); });
  Object.keys(byDom).forEach(function(dom){ const rc=byDom[dom], R=esaRoute(net,dv,dom); if(!R.ok){ esaLog(T,"（シミュレーター）MID "+X.mid+" 配送できない："+R.why); out.why=R.why; left.push.apply(left,rc); return; }
    const dcid=++T.dcid; net.recompute(); const f=net.flow(dv.id,R.ip,25,true), sd=f.ok?net.dev(f.end):null;
    esaLog(T,"New SMTP DCID "+dcid+" interface "+dv.cfg.ip+" address "+n2ip(R.ip)+" port 25");
    if(!f.ok||!sd||sd.off||(!(sd.lx&&lxUp(sd,"postfix"))&&!esaDev(sd))){ const why=!f.ok?(svWhy(f)==="refused"?"connection refused":"timeout"):"connection refused"; esaLog(T,"（シミュレーター）DCID "+dcid+" "+n2ip(R.ip)+":25 につながらない（"+why+"）。配送待ちにする"); esaLog(T,"DCID "+dcid+" close"); out.why=n2ip(R.ip)+":25 "+why; left.push.apply(left,rc); return; }
    rc.forEach(function(r,i){ esaLog(T,"Delivery start DCID "+dcid+" MID "+X.mid+" to RID ["+i+"]"); });
    const src=f.seenSrc!=null?f.seenSrc:ip2n(dv.cfg.ip), res=(esaDev(sd)?esaSmtpIn:pfSmtpIn)(net,sd,src,T.host,Object.assign({},X,{helo:T.host,to:rc}),rc,depth);
    rc.forEach(function(r,i){ if(res.ok.indexOf(r)>=0){ esaLog(T,"Message done DCID "+dcid+" MID "+X.mid+" to RID ["+i+"]"); esaLog(T,"MID "+X.mid+" RID ["+i+"] Response '"+(res.resp||"2.0.0 Ok: queued as "+res.qid)+"'"); out.sent++; }
      else { const j=res.rej.filter(function(x){ return x.r===r; })[0]||{code:"550",msg:""}; esaLog(T,"（シミュレーター）MID "+X.mid+" RID ["+i+"] 相手が拒否："+j.code+" "+j.msg); out.why=j.code+" "+j.msg; } });
    if(res.ok.length) out.dest.push(R.name+"["+n2ip(R.ip)+"]"); esaLog(T,"DCID "+dcid+" close"); });
  if(left.length){ T.q=T.q.filter(function(q){ return q.mid!==X.mid; }); T.q.push(Object.assign({},X,{to:left,why:out.why})); } else { T.q=T.q.filter(function(q){ return q.mid!==X.mid; }); esaLog(T,"Message finished MID "+X.mid+" done"); }
  return out; }
function esaFlush(net,dv){ const T=esaOf(dv), Q=T.q.slice(); let sent=0; Q.forEach(function(X){ const r=esaDeliver(net,dv,X,1); sent+=r.sent; const E=T.trk.filter(function(e){ return e.mid===X.mid; })[0]; if(E&&r.sent===r.n) E.status="配送した（送り直し："+r.dest.join(", ")+"）"; }); return {tried:Q.length,sent:sent}; }
/* ESA は 25 を受ける（GUI の HTTPS は使わない） */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(esaDev(dv)) return !dv.off&&port===25?"ok":"refused"; return l0.apply(this,arguments); }; })();

/* ---------- CLI（AsyncOS をまねた、少しのコマンド） ---------- */
function EsaShell(net,id){ this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="esa";
  const T=esaOf(net.dev(id)); this.print(["AsyncOS（シミュレーター）","Last login: "+esaTs()+" from 10.245.10.100","Copyright (c) Cisco Systems, Inc."]); }
EsaShell.prototype=Object.create(PcShell.prototype);
EsaShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; const T=esaOf(this.net.dev(this.id)); return (T?T.host:"esa")+"> "; };
var ESA_CMDS=["tail","grep","status","commit","clearchanges","deliverynow","help","version"];
EsaShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); this.print([ESA_CMDS.join(" ")]); return input; };
EsaShell.prototype.complete=function(input){ if(/\s/.test(input)) return input; const w=ESA_CMDS.filter(function(x){ return x.indexOf(input)===0; }); return w.length===1?w[0]+" ":input; };
EsaShell.prototype.submit=function(raw){ if(this.busy) return; const dv=this.net.dev(this.id); if(dv.off){ this.emit(); return; } this.print(this.prompt()+raw); const line=String(raw).trim(); if(!line){ this.emit(); return; }
  if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw); const out=this.run(line); if(out&&out.length) this.print(out); this.emit(); };
EsaShell.prototype.run=function(line){ const net=this.net, dv=net.dev(this.id), T=esaOf(dv), a=line.match(/"[^"]*"|\S+/g)||[], c=(a[0]||"").toLowerCase(), uq=function(s){ return String(s||"").replace(/^"|"$/g,""); };
  const note="（シミュレーター）mail_logs の行は、Cisco の文書の例の形にそろえた。形を確かめられなかった行は（シミュレーター）を付けた";
  if(c==="tail"){ if(uq(a[1])!=="mail_logs") return ["（シミュレーター）このラボのログは mail_logs だけです（例 tail mail_logs）"]; const n=+(a[2]||30)||30; return [note,"Press Ctrl-C to stop.（シミュレーター：最後の "+n+" 行を出して止まります）"].concat(T.logs.slice(-n)); }
  if(c==="grep"){ const pat=uq(a[1]); if(!pat||uq(a[2])!=="mail_logs") return ["（シミュレーター）grep \"文字\" mail_logs の形で使います"]; const L=T.logs.filter(function(l){ return l.toLowerCase().indexOf(pat.toLowerCase())>=0; }); return L.length?[note].concat(L):["（シミュレーター）見つかりませんでした"]; }
  if(c==="commit"){ const r=esaAct(net,dv,"commit"); if(!r.ok) return ["There are no changes to commit."]; return ["Please enter some comments describing your changes:","[]> ","（シミュレーター：コメントの入力は省略）",r.msg]; }
  if(c==="clearchanges"){ const r=esaAct(net,dv,"clear"); return [r.ok?"Changes cleared: "+esaTs():"There are no changes to clear."]; }
  if(c==="deliverynow"){ const r=esaAct(net,dv,"flush"); return ["（シミュレーター）"+r.msg]; }
  if(c==="status"){ return ["（シミュレーター）Status as of: "+esaTs(),"Up since: "+esaTs(Date.now()-86400000),"Last counter reset: Never","System status: Online","Counters:",
      "  Messages Received          "+(T.mid-200),"  Messages in delivery queue "+T.q.length,"  Messages in Spam Quarantine "+T.quar.length,"  Uncommitted changes        "+(T.dirty?"yes":"no")]; }
  if(c==="version") return ["（シミュレーター）Cisco Secure Email Gateway（AsyncOS）。版の数字はこのラボでは出しません"];
  if(c==="help") return [ESA_CMDS.join(" "),"（シミュレーター）このラボで動く CLI のコマンドはこれだけです。設定は右のペインの画面（GUI）で行います"];
  return ["（シミュレーター）このラボの CLI にないコマンドです："+c+"（help で一覧。設定は右のペインの画面で行います）"]; };

/* ---------- 置く・テンプレート ---------- */
Net.prototype.makeEsa=function(id){ const dv=this.dev(id); if(!dv) return null; dv.esa={v:1}; ESAC(dv.cfg); return dv; };
Builder.prototype.esa=function(id,label,x,y,ip,mask,gw,dns){ const d=this.net.addDevice("server",x,y,{id:id,label:label,host:label}); this.net.makeEsa(id); this.pc(id,ip,mask,gw); d.cfg.dns=[].concat(dns||[]); return this; };
Builder.prototype.esaDo=function(id,act,o){ const r=esaAct(this.net,this.net.dev(id),act,o); if(!r.ok) throw new Error("esaDo "+act+": "+r.msg); return r; };
