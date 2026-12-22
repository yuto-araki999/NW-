/* =====================================================================
   無線 LAN 構築ラボ — ゲスト用のローカル Web 認証（LWA、WLC のローカルのユーザー）
   - parameter-map type webauth global（type・virtual-ip ipv4・trustpoint・webauth-http-enable）
   - user-name NAME（description・password 0・type network-user description … guest-user lifetime …）
   - WLAN：no security wpa … → security web-auth・authentication-list・parameter-map
   - 端末：オープンの SSID につながり、アドレスは取れる（DHCP は通る）。Web 認証が終わるまで状態は
     Webauth Pending で、通信は通らない。端末の画面のログイン画面でユーザー名とパスワードを入れると Run
   ===================================================================== */
function wwW(c){ const W=wlC(c); if(!W.pmaps) W.pmaps={}; if(!W.unames) W.unames={}; return W; }
function wwPm(W,n){ return W.pmaps[n]||null; }
def("G","parameter-map type webauth <word~Parameter-map_name>",function(s,a,neg){ if(!isWlc(s.dv)) return wlNo(s); const W=wwW(s.c);
  if(neg){ if(a[0]==="global") return ["% The global parameter-map cannot be removed"]; delete W.pmaps[a[0]]; s.cfgChanged(); return; }
  if(!W.pmaps[a[0]]) W.pmaps[a[0]]={type:"webauth",vip:null,tp:null,http:false,secOff:false,init:null};
  s.mode="PMW"; s.wlPm=a[0]; },{neg:true,types:WLT});
Object.assign(XMODES,{PMW:{prompt:"(config-params-parameter-map)#",exit:"Exit from parameter-map"},UNM:{prompt:"(config-user-name)#",exit:"Exit from user-name configuration"}});
Object.assign(KW,{"parameter-map":"parameter map","webauth":"webauth parameter-map","virtual-ip":"Virtual IP address","trustpoint":"Certificate trustpoint","webauth-http-enable":"Enable HTTP server for webauth",
  "secure-webauth-disable":"Disable HTTPS for webauth","user-name":"Configure user-name for the local user database","network-user":"Network user (for guest and network access)","guest-user":"Guest user",
  "lifetime":"Lifetime of the guest user","web-auth":"Web authentication","consent":"Consent","webconsent":"Web authentication and consent","authbypass":"Authentication bypass"});
const wwP=function(s){ return wwW(s.c).pmaps[s.wlPm]; };
def("PMW","type <word~webauth_|_consent_|_webconsent_|_authbypass>",function(s,a){ const t=a[0].toLowerCase(); if(["webauth","consent","webconsent","authbypass"].indexOf(t)<0) return ["% Invalid input detected at '^' marker."];
  wwP(s).type=t; s.cfgChanged(); s.net.recompute(); });
def("PMW","virtual-ip ipv4 <ip>",function(s,a,neg){ if(s.wlPm!=="global") return ["% Virtual IP can be configured only in the global parameter-map"]; wwP(s).vip=neg?null:a[0]; s.cfgChanged(); s.net.recompute(); },{neg:true});
def("PMW","virtual-ip ipv4",function(s){ wwP(s).vip=null; s.cfgChanged(); s.net.recompute(); },{neg:"only"});
def("PMW","trustpoint <word~Trustpoint_name>",function(s,a,neg){ wwP(s).tp=neg?null:a[0]; s.cfgChanged(); },{neg:true});
def("PMW","webauth-http-enable",function(s,a,neg){ wwP(s).http=!neg; s.cfgChanged(); },{neg:true});
def("PMW","secure-webauth-disable",function(s,a,neg){ wwP(s).secOff=!neg; s.cfgChanged(); },{neg:true});
def("PMW","timeout init-state sec <n:60-3932100~Seconds>",function(s,a,neg){ wwP(s).init=neg?null:a[0]; s.cfgChanged(); },{neg:true});
def("PMW UNM","exit",function(s){ s.mode="G"; s.wlPm=null; s.wlUn=null; });
def("PMW UNM","end",function(s){ s.mode="P"; s.wlPm=null; s.wlUn=null; s.net.log(s.id,"%SYS-5-CONFIG_I: Configured from console by console",200); });
/* user-name（ゲストのアカウント） */
def("G","user-name <word~User_name>",function(s,a,neg){ if(!isWlc(s.dv)) return wlNo(s); const W=wwW(s.c);
  if(neg){ delete W.unames[a[0]]; s.cfgChanged(); s.net.recompute(); return; }
  if(!W.unames[a[0]]) W.unames[a[0]]={desc:null,pw:null,pwType:0,type:null,ndesc:null,guest:false,life:null,ct:Math.floor(Date.now()/1000)};
  s.mode="UNM"; s.wlUn=a[0]; },{neg:true,types:WLT});
const wwU=function(s){ return wwW(s.c).unames[s.wlUn]; };
def("UNM","description <line~Description>",function(s,a,neg){ wwU(s).desc=neg?null:a[0].trim(); s.cfgChanged(); },{neg:true});
def("UNM","password <n:0-7~0_=_unencrypted> <word~Password>",function(s,a,neg){ const U=wwU(s); if(neg){ U.pw=null; s.cfgChanged(); return; } U.pw=a[1]; U.pwType=a[0]; s.cfgChanged(); s.net.recompute(); },{neg:true});
def("UNM","type network-user description <word~Description> guest-user lifetime <line~year_N_month_N_day_N_hour_N_[minute_N_second_N]>",function(s,a){ const U=wwU(s), t=a[1].trim().split(/\s+/), L={};
  const keys=["year","month","day","hour","minute","second"], max={year:1,month:11,day:30,hour:23,minute:59,second:59};
  for(let i=0;i<t.length;i+=2){ const k=t[i].toLowerCase(), v=t[i+1]; if(keys.indexOf(k)<0||!/^\d+$/.test(v||"")||+v>max[k]) return ["% Invalid input detected at '^' marker."]; L[k]=+v; }
  if(L.year==null||L.month==null||L.day==null||L.hour==null) return ["% Incomplete command."];
  if(L.year===1&&(L.month||L.day||L.hour||L.minute||L.second)) return ["% Maximum lifetime is 1 year"];
  if(!L.year&&!L.month&&!L.day&&!L.hour&&!L.minute&&!L.second) return ["% Lifetime must be greater than 0"];
  U.type="network-user"; U.ndesc=a[0]; U.guest=true; U.life=L; s.cfgChanged(); s.net.recompute(); });
def("UNM","type network-user description <word~Description>",function(s,a){ const U=wwU(s); U.type="network-user"; U.ndesc=a[0]; U.guest=false; U.life=null; s.cfgChanged(); s.net.recompute(); });
/* WLAN の Web 認証 */
const wwWl=function(s){ const w=wlW(s); if(!w.web) w.web={on:false,list:null,pmap:null}; return w.web; };
def("WLAN","security web-auth",function(s,a,neg){ wwWl(s).on=!neg; wlCh(s); },{neg:true});
def("WLAN","security web-auth authentication-list <word~List_name>",function(s,a,neg){ wwWl(s).list=neg?null:a[0]; wlCh(s); },{neg:true});
def("WLAN","security web-auth authentication-list",function(s){ wwWl(s).list=null; wlCh(s); },{neg:"only"});
def("WLAN","security web-auth parameter-map <word~Parameter-map_name>",function(s,a,neg){ wwWl(s).pmap=neg?null:a[0]; wlCh(s); },{neg:true});
def("WLAN","security web-auth parameter-map",function(s){ wwWl(s).pmap=null; wlCh(s); },{neg:"only"});
/* running-config */
(function(){ const f0=wlCfgLines; wlCfgLines=function(c,L){ const W=c.wl; if(!W) return f0.apply(this,arguments);
  const pre=[]; const pm=W.pmaps||{};
  Object.keys(pm).sort(function(a,b){ return a==="global"?-1:b==="global"?1:a<b?-1:1; }).forEach(function(n){ const P=pm[n]; pre.push("parameter-map type webauth "+n); if(P.type) pre.push(" type "+P.type);
    if(P.vip) pre.push(" virtual-ip ipv4 "+P.vip); if(P.tp) pre.push(" trustpoint "+P.tp); if(P.init) pre.push(" timeout init-state sec "+P.init); if(P.secOff) pre.push(" secure-webauth-disable"); if(P.http) pre.push(" webauth-http-enable"); pre.push("!"); });
  const un=W.unames||{};
  Object.keys(un).sort().forEach(function(n){ const U=un[n]; pre.push("user-name "+n," creation-time "+U.ct); if(U.desc) pre.push(" description "+U.desc); if(U.pw!=null) pre.push(" password "+(U.pwType||0)+" "+U.pw);
    if(U.type) pre.push(" type network-user description "+U.ndesc+(U.guest&&U.life?" guest-user lifetime year "+(U.life.year||0)+" month "+(U.life.month||0)+" day "+(U.life.day||0)+" hour "+(U.life.hour||0)+" minute "+(U.life.minute||0)+" second "+(U.life.second||0):"")); pre.push("!"); });
  const n0=L.length; f0.apply(this,arguments);
  /* WLAN の中に Web 認証の行 */
  for(let i=n0;i<L.length;i++){ const m=/^wlan (\S+) \d+ /.exec(L[i]); if(!m) continue; const w=W.wlans[m[1]]; if(!w||!w.web) continue; let j=i+1; while(j<L.length&&/^ /.test(L[j])&&!/^ (no )?shutdown$/.test(L[j])) j++;
    const add=[]; if(w.web.on) add.push(" security web-auth"); if(w.web.list) add.push(" security web-auth authentication-list "+w.web.list); if(w.web.pmap) add.push(" security web-auth parameter-map "+w.web.pmap);
    L.splice.apply(L,[j,0].concat(add)); i=j+add.length; }
  if(pre.length) L.splice.apply(L,[n0,0].concat(pre)); }; })();

/* ---------- 端末：Web 認証の待ち ---------- */
(function(){ const a0=wlApEval; wlApEval=function(net,dv){ const A=a0.apply(this,arguments); try{ if(A.joined&&A.wlc){ const W=wlC(net.dev(A.wlc).cfg); A.wlans.forEach(function(w){ const x=W.wlans[w.prof]; w.web=x&&x.web&&x.web.on?clone(x.web):null; }); } }catch(e){} return A; }; })();
function wwSig(net,C){ return [whaKey(net,C.wlc)||C.wlc,C.wlan,C.ssid].join("|"); }
function wwPending(net,id){ const C=net.wl&&net.wl.cli[id]; return !!(C&&C.assoc&&C.web==="pending"); }
(function(){ const c0=wlCliEval; wlCliEval=function(net,dv,V,R,M){ const C=c0.apply(this,arguments); if(!C.assoc) return C; const A=R.aps[C.ap], w=A&&A.wlans.find(function(x){ return x.prof===C.wlan; });
  if(!w||!w.web) return C; const m=M[dv.id]||(M[dv.id]={});
  C.method="Web Auth"; const ws=dv.wifi&&dv.wifi.webSess;
  if(ws&&ws.sig===wwSig(net,C)){ C.web="ok"; C.user=ws.user; return C; }
  if(C.standalone){ return C; }
  if(C.st==="Run"){ C.st="Webauth Pending"; C.web="pending"; }
  return C; }; })();
/* 通信を止める（DHCP は通す。ping と traceroute は届かない） */
(function(){ const p0=Net.prototype.ping; Net.prototype.ping=function(src,dst){ const R=this.wl; if(R){ if(wwPending(this,src)) return {ok:false,why:"webauth",at:src,fw:{hops:[{d:src}],anim:[],why:"webauth",at:src}};
    const e=this.view&&this.view.eps.find(function(x){ return x.ip===dst&&R.cli[x.d]; }); if(e&&wwPending(this,e.d)) return {ok:false,why:"webauth",at:src,fw:{hops:[{d:src}],anim:[],why:"webauth",at:src}}; }
  return p0.apply(this,arguments); }; })();
(function(){ const w0=Net.prototype.walk; Net.prototype.walk=function(src,pkt){ if(this.wl&&wwPending(this,src)&&pkt&&!(pkt.proto==="udp"&&(pkt.dport===67||pkt.dport===68||pkt.dport===53))) return {ok:false,why:"webauth",hops:[{d:src}],anim:[],at:src,pkt:pkt};
  return w0.apply(this,arguments); }; })();
/* ログイン画面（端末の画面から） */
function wwLogin(net,id,user,pw){ const C=net.wl&&net.wl.cli[id]; if(!C||!C.assoc) return {ok:false,msg:"SSID につながっていません"};
  if(C.web!=="pending") return {ok:false,msg:"Web 認証の待ちではありません"};
  const wd=net.dev(C.wlc), W=wwW(wd.cfg), w=W.wlans[C.wlan], web=w&&w.web; if(!web||!web.on) return {ok:false,msg:"この SSID は Web 認証ではありません"};
  const G=W.pmaps.global; if(!G||!G.vip) return {ok:false,msg:"ログイン画面が開きません（WLC の parameter-map type webauth global に virtual-ip がありません）"};
  const pn=web.pmap||"global", P=W.pmaps[pn]; if(!P) return {ok:false,msg:"ログイン画面が開きません（WLAN の parameter-map "+pn+" がありません）"};
  const ty=P.type||G.type||"webauth", dv=net.dev(id);
  if(ty==="consent"){ dv.wifi.webSess={sig:wwSig(net,C),user:"(consent)",at:Date.now()}; net.recompute(); return {ok:true}; }
  if(!user) return {ok:false,msg:"ユーザー名を入れてください"};
  const A=wd.cfg.aaa||{}; if(!A.on) return {ok:false,msg:"ログインできません（WLC で aaa new-model がありません）"};
  if(!web.list) return {ok:false,msg:"ログインできません（WLAN に security web-auth authentication-list がありません）"};
  const meth=(A.authn||{})[web.list]; if(!meth) return {ok:false,msg:"ログインできません（認証リスト "+web.list+" がありません：aaa authentication login "+web.list+" local）"};
  if(meth.indexOf("local")<0) return {ok:false,msg:"ログインできません（認証リスト "+web.list+" に local がありません）"};
  if(!/(^|\s)local(\s|$)/.test(A.authzNet||"")) return {ok:false,msg:"ログインできません（aaa authorization network default local がありません）"};
  const U=W.unames[user], L=(wd.cfg.users||{})[user];
  const okU=(U&&U.type==="network-user"&&U.pw!=null&&U.pw===pw)||(L&&L.pw===pw);
  wd&&net.log(wd.id,okU?"%WEBAUTH-5-SUCCESS: Chassis 1 R0/0: wncd: Client ("+C.mac+") web authentication succeeded for user "+user:"%WEBAUTH-5-FAIL: Chassis 1 R0/0: wncd: Client ("+C.mac+") web authentication failed for user "+user,200);
  if(!okU) return {ok:false,msg:"ユーザー名かパスワードが違います"};
  dv.wifi.webSess={sig:wwSig(net,C),user:user,at:Date.now()}; net.recompute(); return {ok:true}; }
/* 切断したら、Web 認証のセッションも消える */
(function(){ const d0=wifiDisconnect; wifiDisconnect=function(net,id){ const dv=net.dev(id); if(dv&&dv.wifi) delete dv.wifi.webSess; return d0.apply(this,arguments); }; })();
(function(){ const p0=wifiPaneHtml; wifiPaneHtml=function(dv){ let h=p0.apply(this,arguments); try{ const net=App.net, C=net.wl&&net.wl.cli[dv.id]; if(!C||!C.assoc||!C.web) return h;
    if(C.web==="pending"){ const wd=net.dev(C.wlc), W=wwW(wd.cfg), G=W.pmaps.global||{}, w=W.wlans[C.wlan]||{}, P=W.pmaps[(w.web&&w.web.pmap)||"global"]||{}, ty=P.type||G.type||"webauth";
      h=h.replace('<span class="wlst w">アドレスを取得中</span>','<span class="wlst w">Web 認証の待ち</span>').replace(/<p class="sylog-empty" style="margin:0 0 8px">つながりましたが、まだアドレスが取れていません。[^<]*<\/p>/,'');
      const box='<div class="box" style="padding:8px;margin:0 0 8px"><b>ブラウザ：ログイン画面</b><span class="fineline" style="margin-left:6px">https://'+esc(G.vip||"（仮想 IP がない）")+'/login.html</span>'+
        (ty==="consent"?'<p class="sylog-empty" style="margin:4px 0">利用規約に同意すると、インターネットを使えます。</p><div class="row"><button class="btn sm pri" data-wlx="wwGo">同意して接続</button></div>':
        '<p class="sylog-empty" style="margin:4px 0">受付でもらったゲストのアカウントを入れます。ログインするまで、通信はできません（アドレスは取れています）。</p><div class="wlform"><input id="wwU" placeholder="ユーザー名" autocomplete="off" aria-label="ゲストのユーザー名"><input id="wwP" type="password" placeholder="パスワード" aria-label="ゲストのパスワード"></div><div class="row"><button class="btn sm pri" data-wlx="wwGo">ログイン</button></div>')+'</div>';
      h=h.replace('<div class="h3">見えるネットワーク',box+'<div class="h3">見えるネットワーク'); }
    else if(C.web==="ok") h=h.replace('</tbody></table>','<tr><td>Web 認証</td><td>ログイン済み（'+esc(C.user||"")+'）</td></tr></tbody></table>');
  }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
(function(){ const c0=wifiClick; wifiClick=function(b,dv){ if(b.dataset.wlx!=="wwGo") return c0.apply(this,arguments); const net=App.net;
  const r=wwLogin(net,dv.id,wlIn("wwU"),($("wwP")||{}).value||""); if(!r.ok) return wlErr(r.msg);
  if(net.onChange) net.onChange(dv.id); renderDevPane(); renderCanvas(); scheduleSave(); toast("ログインしました"); return true; }; })();
