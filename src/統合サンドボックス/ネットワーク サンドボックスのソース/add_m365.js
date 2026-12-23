/* =====================================================================
   項目 10 — Microsoft 365・Microsoft Entra ID（エンジン）
     テナント（クラウドの機器 1 台：dv.m365、設定は cfg.m365）、カスタム ドメインの確認（TXT）と DNS レコードの確認、
     Entra Connect（DC の ADSync：Get/Set-ADSyncScheduler・Start-ADSyncSyncCycle）、ライセンス、
     サインイン（PC のブラウザー → login.microsoftonline.com の TCP 443、NAT 後の公開アドレスで条件付きアクセスを判定）、
     サインイン ログ、What If。Windows の追加：Set-ADForest -UPNSuffixes、Add-DnsServerResourceRecord、Resolve-DnsName の TXT・MX・CNAME の列
   ===================================================================== */
var M365_SKU={id:"O365_BUSINESS_PREMIUM",name:"Microsoft 365 Business Standard",total:25};
var M365_LOGIN="login.microsoftonline.com";
function m365Dev(d){ return !!(d&&d.m365); }
function m365Init(){ return (typeof AZ!=="undefined"&&AZ.dom)?AZ.dom:"minato.onmicrosoft.com"; }
function m365Tid(){ return (typeof AZ!=="undefined"&&AZ.tenant)?AZ.tenant:"b8e3f7a2-4c1d-4e9a-8f6b-3d2c1a0e9f57"; }
function m365Factory(){ const init=m365Init();
  return {tenant:"湊ネットワークス",init:init,tid:m365Tid(),domains:[{name:init,st:"ok",def:true,init:true}],
    users:[{id:m365Guid("admin"),upn:"admin@"+init,name:"緊急用の管理者",src:"cloud",pw:"Minato#Adm1n",en:true,role:"グローバル管理者",lic:false,loc:null}],
    sku:Object.assign({},M365_SKU),sync:{on:false,last:null,pwhs:false},named:[],ca:[],log:[],del:[],secDef:false}; }
function M365C(c){ return c.m365||(c.m365=m365Factory()); }
function m365Guid(seed){ return winGuid("m365"+seed); }
function m365Of(dv){ return dv&&dv.m365?M365C(dv.cfg):null; }
function m365Find(net){ return net.data.devs.filter(function(d){ return m365Dev(d); }); }
function m365Txt(T,name){ return "MS=ms"+String(h32(T.tid+"|"+String(name).toLowerCase())%100000000).padStart(8,"0"); }
function m365MxHost(name){ return String(name).toLowerCase().replace(/\./g,"-")+".mail.protection.outlook.com"; }
function m365User(T,upn){ const k=String(upn||"").toLowerCase(); return T.users.filter(function(u){ return u.upn.toLowerCase()===k; })[0]||null; }
function m365Verified(T){ return T.domains.filter(function(d){ return d.st==="ok"; }).map(function(d){ return d.name.toLowerCase(); }); }
function m365Now(){ return Date.now(); }
function m365Ts(t){ const d=new Date(t+9*3600000); return d.getUTCFullYear()+"/"+p2(d.getUTCMonth()+1)+"/"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds()); }
function m365Iso(t){ return new Date(t).toISOString().replace(/\.\d+Z$/,"Z"); }
function m365Cidr(s){ const m=/^\s*(\d+\.\d+\.\d+\.\d+)(?:\/(\d+))?\s*$/.exec(String(s||"")); if(!m) return null; const ip=ip2n(m[1]), len=m[2]==null?32:+m[2]; if(ip==null||len<0||len>32) return null;
  const mask=len===0?0:(0xffffffff<<(32-len))>>>0; return {net:(ip&mask)>>>0,len:len,mask:mask,txt:n2ip((ip&mask)>>>0)+"/"+len,exact:((ip&mask)>>>0)===ip}; }
function m365InCidr(ip,s){ const c=m365Cidr(s); return !!c&&((ip&c.mask)>>>0)===c.net; }
function m365Priv(ip){ return m365InCidr(ip,"10.0.0.0/8")||m365InCidr(ip,"172.16.0.0/12")||m365InCidr(ip,"192.168.0.0/16"); }
/* ip（数値）が入るネームド ロケーションの名前 */
function m365LocsOf(T,ip){ return T.named.filter(function(L){ return (L.ranges||[]).some(function(r){ return m365InCidr(ip,r); }); }); }

/* ---------- DNS：テナント側の問い合わせ（TXT・MX・CNAME） ---------- */
function m365Dns(net,dv,name,type){ const ns=[].concat(dv.cfg.dns||[]).map(ip2n).filter(function(x){ return x!=null; });
  if(!ns.length) return {ok:false,why:"noserver",ans:[]};
  for(let i=0;i<ns.length;i++){ const r=svDnsQuery(net,dv,ns[i],String(name).toLowerCase().replace(/\.?$/,"."),type,0); if(r.status!=="ok") continue;
    return {ok:true,rcode:r.resp.rcode,ans:(r.resp.ans||[]).filter(function(a){ return a.type===type; })}; }
  return {ok:false,why:"timeout",ans:[]}; }
function m365Unq(s){ return String(s==null?"":s).replace(/^"(.*)"$/,"$1"); }
/* ドメインの DNS レコード（Exchange Online の MX・Autodiscover・SPF）の状態 */
function m365Health(net,dv,name){ const mx=m365Dns(net,dv,name,"MX"), cn=m365Dns(net,dv,"autodiscover."+name,"CNAME"), tx=m365Dns(net,dv,name,"TXT"), want=m365MxHost(name), rows=[];
  if(!mx.ok) return {ok:false,why:mx.why,rows:[]};
  const mxs=mx.ans.map(function(a){ const p=String(a.data).trim().split(/\s+/); return {pref:+p[0],host:String(p[1]||"").replace(/\.$/,"").toLowerCase()}; });
  const mxOk=mxs.some(function(m){ return m.host===want; }), other=mxs.filter(function(m){ return m.host!==want; });
  const wp=mxOk?Math.min.apply(null,mxs.filter(function(m){ return m.host===want; }).map(function(m){ return m.pref; })):null, bad=other.filter(function(m){ return wp!=null&&m.pref<=wp; });
  rows.push({type:"MX",name:"@",want:"0 "+want,found:mxs.length?mxs.map(function(m){ return m.pref+" "+m.host; }).join("、"):"（なし）",ok:mxOk&&!bad.length,
    note:!mxOk?"Exchange Online の MX がありません":bad.length?"ほかの MX（"+bad.map(function(m){ return m.host; }).join("、")+"）の優先度が同じか高いので、メールがそちらに届くことがあります":""});
  const cns=cn.ans.map(function(a){ return String(a.data).replace(/\.$/,"").toLowerCase(); });
  rows.push({type:"CNAME",name:"autodiscover",want:"autodiscover.outlook.com",found:cns.length?cns.join("、"):"（なし）",ok:cns.indexOf("autodiscover.outlook.com")>=0,note:cns.length&&cns.indexOf("autodiscover.outlook.com")<0?"向き先が違います":""});
  const spf=tx.ans.map(function(a){ return m365Unq(a.data); }).filter(function(t){ return /^v=spf1(\s|$)/i.test(t); });
  const spfOk=spf.length===1&&/(^|\s)include:spf\.protection\.outlook\.com(\s|$)/i.test(spf[0]);
  rows.push({type:"TXT",name:"@",want:"v=spf1 include:spf.protection.outlook.com -all",found:spf.length?spf.join("、"):"（なし）",ok:spfOk,note:spf.length>1?"SPF の TXT が "+spf.length+" つあります（1 つにまとめます）":spf.length&&!spfOk?"include:spf.protection.outlook.com がありません":""});
  return {ok:true,rows:rows}; }

/* ---------- 管理の操作（画面のボタンとテストの共通の入口） ---------- */
function m365Act(net,dv,act,o){ const T=m365Of(dv); o=o||{}; const R=function(ok,msg,x){ return Object.assign({ok:ok,msg:msg},x||{}); };
  if(!T) return R(false,"Microsoft 365 のテナントではありません"); if(dv.off) return R(false,"（シミュレーター）電源が切れています");
  const nm=String(o.name||"").trim(), nml=nm.toLowerCase();
  if(act==="domAdd"){ if(!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i.test(nm)) return R(false,"ドメイン名の形が正しくありません（例 minato.example）");
    if(/\.local$/i.test(nm)) return R(false,"（シミュレーター）.local のように、インターネットで持てないドメインは追加できません");
    if(T.domains.some(function(d){ return d.name.toLowerCase()===nml; })) return R(false,"そのドメインはもう追加してあります");
    T.domains.push({name:nml,st:"unverified",def:false,txt:m365Txt(T,nml)}); return R(true,"追加しました。DNS に TXT レコード（"+m365Txt(T,nml)+"）を登録してから［確認］します"); }
  const D=T.domains.filter(function(d){ return d.name.toLowerCase()===nml; })[0];
  if(act==="domVerify"){ if(!D) return R(false,"そのドメインはありません"); if(D.st==="ok") return R(true,"確認済みです");
    const r=m365Dns(net,dv,D.name,"TXT"); if(!r.ok) return R(false,"（シミュレーター）DNS サーバーに問い合わせできません（テナントの DNS の設定と経路を確かめます）");
    const hit=r.ans.some(function(a){ return m365Unq(a.data).trim()===D.txt; }); if(!hit) return R(false,"（シミュレーター）TXT レコード "+D.txt+" が見つかりません（名前は @、値はそのままコピーして登録します）",{txt:r.ans.map(function(a){ return m365Unq(a.data); })});
    D.st="ok"; D.at=m365Now(); return R(true,D.name+" を確認しました"); }
  if(act==="domDefault"){ if(!D||D.st!=="ok") return R(false,"確認済みのドメインだけを既定にできます"); T.domains.forEach(function(d){ d.def=d===D; }); return R(true,D.name+" を既定のドメインにしました"); }
  if(act==="domDel"){ if(!D) return R(false,"そのドメインはありません"); if(D.init) return R(false,"最初のドメイン（onmicrosoft.com）は削除できません"); if(D.def) return R(false,"既定のドメインは削除できません（先にほかのドメインを既定にします）");
    if(T.users.some(function(u){ return u.upn.toLowerCase().split("@")[1]===nml; })) return R(false,"このドメインを使っているユーザーがいます"); T.domains=T.domains.filter(function(d){ return d!==D; }); return R(true,"削除しました"); }
  if(act==="health"){ if(!D||D.st!=="ok") return R(false,"確認済みのドメインで調べます"); const h=m365Health(net,dv,D.name); if(!h.ok) return R(false,"（シミュレーター）DNS サーバーに問い合わせできません"); D.health={at:m365Now(),rows:h.rows};
    const bad=h.rows.filter(function(r){ return !r.ok; }); return R(!bad.length,bad.length?"DNS レコードに "+bad.length+" 件の問題があります":"DNS レコードは正しく設定されています",{rows:h.rows}); }
  const U=m365User(T,o.upn);
  if(act==="lic"){ if(!U) return R(false,"ユーザーが見つかりません"); if(o.on===false){ U.lic=false; return R(true,U.upn+" のライセンスを外しました"); }
    if(U.lic) return R(true,"割り当て済みです"); const used=T.users.filter(function(u){ return u.lic; }).length; if(used>=T.sku.total) return R(false,"使えるライセンスが残っていません");
    const loc=o.loc||U.loc; if(!loc) return R(false,"利用場所を選びます（ライセンスは利用場所がないと割り当てられません）"); U.loc=loc; U.lic=true; return R(true,U.upn+" に "+T.sku.name+" を割り当てました"); }
  if(act==="block"){ if(!U) return R(false,"ユーザーが見つかりません"); if(U.src==="ad") return R(false,"（シミュレーター）オンプレミスから同期したユーザーは、Windows Server の AD で有効・無効を変えます（Enable-ADAccount・Disable-ADAccount）");
    U.en=o.on===false; return R(true,U.en?"サインインのブロックを解除しました":"サインインをブロックしました"); }
  if(act==="locAdd"||act==="locEdit"){ if(!nm) return R(false,"名前を入れます"); const rs=String(o.ranges||"").split(/[,\s、]+/).filter(Boolean); if(!rs.length) return R(false,"IP 範囲を 1 つ以上入れます（例 198.51.100.2/32）");
    for(let i=0;i<rs.length;i++){ const c=m365Cidr(rs[i]); if(!c) return R(false,"IP 範囲の形が正しくありません："+rs[i]); if(!/\//.test(rs[i])) return R(false,"IP 範囲は CIDR で入れます（1 台なら /32）："+rs[i]); if(!c.exact) return R(false,"ネットワークのアドレスで入れます（"+rs[i]+" → "+c.txt+"）"); if(m365Priv(c.net)) return R(false,"（シミュレーター）社内のアドレス（"+rs[i]+"）ではなく、インターネットに出るときの公開アドレスを入れます"); }
    const L=T.named.filter(function(x){ return x.name===nm; })[0];
    if(act==="locAdd"){ if(L) return R(false,"同じ名前の場所があります"); T.named.push({id:m365Guid("loc"+nm),name:nm,type:"ip",ranges:rs.map(function(r){ return m365Cidr(r).txt; }),trusted:!!o.trusted}); return R(true,"ネームド ロケーション「"+nm+"」を作りました"); }
    if(!L) return R(false,"その場所はありません"); L.ranges=rs.map(function(r){ return m365Cidr(r).txt; }); if(o.trusted!=null) L.trusted=!!o.trusted; return R(true,"「"+nm+"」を保存しました"); }
  if(act==="locDel"){ const L=T.named.filter(function(x){ return x.name===nm; })[0]; if(!L) return R(false,"その場所はありません");
    if(T.ca.some(function(p){ return (p.locExc||[]).indexOf(nm)>=0||(p.locInc||[]).indexOf(nm)>=0; })) return R(false,"ポリシーで使っている場所は削除できません");
    if(L.trusted) return R(false,"信頼できる場所は、先に「信頼できる場所としてマークする」を外してから削除します"); T.named=T.named.filter(function(x){ return x!==L; }); return R(true,"削除しました"); }
  if(act==="caAdd"){ if(!nm) return R(false,"ポリシーの名前を入れます"); if(T.ca.some(function(p){ return p.name===nm; })) return R(false,"同じ名前のポリシーがあります");
    const exc=[].concat(o.exc||[]).filter(Boolean), locExc=[].concat(o.locExc||[]).filter(Boolean), locInc=[].concat(o.locInc||[]).filter(Boolean);
    for(let i=0;i<exc.length;i++) if(!m365User(T,exc[i])) return R(false,"除外するユーザーが見つかりません："+exc[i]);
    for(let i=0;i<locExc.concat(locInc).length;i++){ const n=locExc.concat(locInc)[i]; if(n!=="AllTrusted"&&!T.named.some(function(L){ return L.name===n; })) return R(false,"ネームド ロケーションが見つかりません："+n); }
    T.ca.push({id:m365Guid("ca"+nm),name:nm,state:o.state||"report",inc:o.inc||"all",exc:exc,app:o.app||"all",locInc:locInc,locExc:locExc,grant:o.grant==="mfa"?"mfa":"block",at:m365Now()});
    return R(true,"ポリシー「"+nm+"」を作りました（"+m365StateJa(o.state||"report")+"）"); }
  const P=T.ca.filter(function(p){ return p.name===nm; })[0];
  if(act==="caState"){ if(!P) return R(false,"そのポリシーはありません"); if(["on","off","report"].indexOf(o.state)<0) return R(false,"状態は on・report・off"); P.state=o.state; return R(true,"「"+nm+"」を "+m365StateJa(o.state)+" にしました"); }
  if(act==="caDel"){ if(!P) return R(false,"そのポリシーはありません"); T.ca=T.ca.filter(function(p){ return p!==P; }); return R(true,"削除しました"); }
  if(act==="whatIf"){ const u=m365User(T,o.upn), ip=ip2n(String(o.ip||"").trim()); if(!u) return R(false,"ユーザーが見つかりません"); if(ip==null) return R(false,"IP アドレスを入れます");
    const res=m365CaEval(T,u,ip,true); return R(true,"",{res:res}); }
  return R(false,"（シミュレーター）この操作はありません："+act); }
function m365StateJa(s){ return s==="on"?"オン":s==="off"?"オフ":"レポート専用"; }

/* ---------- 条件付きアクセスの判定 ---------- */
function m365CaEval(T,u,ip,all){ const locs=m365LocsOf(T,ip), inLoc=function(names){ return names.some(function(n){ return n==="AllTrusted"?locs.some(function(L){ return L.trusted; }):locs.some(function(L){ return L.name===n; }); }); };
  return T.ca.filter(function(p){ return all||p.state!=="off"; }).map(function(p){ const why=[];
    const uIn=(p.inc==="all"||[].concat(p.inc).map(function(x){ return String(x).toLowerCase(); }).indexOf(u.upn.toLowerCase())>=0)&&p.exc.map(function(x){ return String(x).toLowerCase(); }).indexOf(u.upn.toLowerCase())<0;
    if(!uIn) why.push("ユーザー（対象に入らないか、除外されている）");
    const lIn=(!p.locInc.length||inLoc(p.locInc))&&!(p.locExc.length&&inLoc(p.locExc));
    if(!lIn) why.push("ネットワーク（"+(p.locExc.length&&inLoc(p.locExc)?"除外した場所から":"対象の場所の外から")+"のサインイン）");
    const applies=uIn&&lIn;
    const result=!applies?(p.state==="report"?"レポート専用: 適用されていません":"適用されていません"):p.grant==="block"?(p.state==="report"?"レポート専用: 失敗":"失敗"):(p.state==="report"?"レポート専用: 成功":"成功");
    return {name:p.name,state:p.state,applies:applies,why:why,grant:p.grant,result:result,enforced:p.state==="on"}; }); }

/* ---------- サインイン（PC のブラウザー） ---------- */
function m365Rid(seed){ return m365Guid("rid"+seed+Math.random()); }
function m365SignIn(net,pc,upn,pw){ const W=pc&&pc.win?winOf(pc):null, page=[], t=m365Now();
  const fail=function(lines,o){ return Object.assign({ok:false,page:lines},o||{}); };
  if(!pc||pc.off) return fail(["（シミュレーター）PC の電源が切れています"]);
  if(!W) return fail(["（シミュレーター）ブラウザーは Windows の PC で使います"]);
  const r=winResolve(net,pc,M365_LOGIN,"A");
  if(!r.ok&&r.why==="nxdomain") return fail(["Hmmm… can't reach this page","","Check if there is a typo in "+M365_LOGIN+".","If spelling is correct, try running Windows Network Diagnostics.","DNS_PROBE_FINISHED_NXDOMAIN"],{why:"dns"});
  if(!r.ok||r.ip==null) return fail(["Hmmm… can't reach this page","","（シミュレーター）DNS サーバー（"+(r.server||winDnsList(pc).join(", ")||"なし")+"）から答えがありません。このときの画面のエラー コードは再現していません（Resolve-DnsName・nslookup で確かめます）"],{why:"dns"});
  const own=svOwnerOfIp(net,r.ip,pc.id), dv=own&&m365Dev(own)?own:null, f=net.flow(pc.id,r.ip,443,true);
  if(!f.ok||!dv) return fail(["Hmmm… can't reach this page","",M365_LOGIN+" took too long to respond.","ERR_CONNECTION_TIMED_OUT"],{why:"tcp",flow:f});
  const T=m365Of(dv), pub=f.seenSrc, ipTxt=n2ip(pub), rid=m365Rid(upn+t), cid=m365Rid("c"+upn+t), u=m365User(T,upn), locs=m365LocsOf(T,pub);
  const log=function(st,code,reason,ca){ T.log.unshift({ts:t,upn:String(upn||""),name:u?u.name:"",app:"OfficeHome",ip:ipTxt,loc:locs.length?locs.map(function(L){ return L.name; }).join("、"):"JP",st:st,code:code,reason:reason,ca:ca||[],rid:rid,cid:cid,pc:W.host}); if(T.log.length>60) T.log.length=60; };
  if(!u){ log("失敗",50034,"UserAccountNotFound - The user account does not exist in the directory. To sign into this application, the account must be added to the directory.");
    return fail(["Sign in",String(upn),"This username may be incorrect. Make sure you typed it correctly. Otherwise, contact your admin."],{code:50034,dev:dv.id}); }
  if(String(pw)!==String(u.pw)){ log("失敗",50126,"InvalidUserNameOrPassword - Error validating credentials due to invalid username or password.");
    return fail(["Enter password","Your account or password is incorrect. If you don't remember your password, reset it now."],{code:50126,dev:dv.id}); }
  if(!u.en){ log("失敗",50057,"UserDisabled - The user account is disabled.");
    return fail(["Your account has been locked. Contact your support person to unlock it, then try again."],{code:50057,dev:dv.id}); }
  const res=m365CaEval(T,u,pub,false), block=res.some(function(x){ return x.enforced&&x.applies&&x.grant==="block"; }), mfa=res.some(function(x){ return x.enforced&&x.applies&&x.grant==="mfa"; });
  if(block){ log("失敗",53003,"BlockedByConditionalAccess - Access has been blocked by Conditional Access policies. The access policy does not allow token issuance.",res);
    return fail(["You cannot access this right now","","Your sign-in was successful but does not meet the criteria to access this resource. For example, you might be signing in from a browser, app, or location that is restricted by your admin.","","More details","Error Code: 53003","Request Id: "+rid,"Correlation Id: "+cid,"Timestamp: "+m365Iso(t),"IP address: "+ipTxt,"Device platform: Windows 10","Device state: Unregistered"],{code:53003,dev:dv.id,ip:ipTxt}); }
  log("成功",0,"",res);
  const out=(mfa?["Approve sign in request","（シミュレーター）Microsoft Authenticator で承認したことにします（多要素認証）",""]:[]).concat(["（シミュレーター）サインインしました。Microsoft 365 のホーム（www.office.com）が開きます","サインイン名："+u.upn,"接続元の公開アドレス："+ipTxt+(locs.length?"（ネームド ロケーション："+locs.map(function(L){ return L.name; }).join("、")+"）":"")]);
  if(!u.lic) out.push("（シミュレーター）ライセンスが割り当てられていないので、Outlook・Teams などのアプリは使えません");
  return {ok:true,page:out,dev:dv.id,ip:ipTxt,mfa:mfa}; }

/* ---------- Entra Connect（同期） ---------- */
function m365SyncRun(net,dc,policy){ const W=winOf(dc), S=W&&W.adsync; if(!S) return {ok:false,why:"noinst"};
  const t=m365Now(); S.lastStart=t; S.next=t+30*60000; S.nextPolicy="Delta";
  const A=W.ad; if(!A) { S.last={ts:t,ok:false,why:"noad",policy:policy}; return S.last; }
  const r=winResolve(net,dc,M365_LOGIN,"A"), own=r.ok&&r.ip!=null?svOwnerOfIp(net,r.ip,dc.id):null, f=own&&m365Dev(own)?net.flow(dc.id,r.ip,443):{ok:false};
  if(!f.ok){ S.last={ts:t,ok:false,why:"server-down",policy:policy}; return S.last; }
  const T=m365Of(own), ver=m365Verified(T), seen={}; let add=0, upd=0, del=0;
  const ous=(S.ous||[]).map(function(x){ return String(x).toLowerCase().replace(/\s*,\s*/g,","); });
  Object.keys(A.users).forEach(function(k){ const u=A.users[k], dn=("CN="+u.name+","+u.path).toLowerCase().replace(/\s*,\s*/g,",");
    if(!ous.some(function(o){ return dn.slice(-o.length-1)===","+o; })) return;
    const anchor=winGuid(A.dom+u.sam), up=u.upn||(u.sam+"@"+A.dom), pre=up.split("@")[0], suf=String(up.split("@")[1]||"").toLowerCase();
    const cup=ver.indexOf(suf)>=0?up:pre+"@"+T.init; seen[anchor]=1;
    const nm=(u.props&&u.props.DisplayName)||u.name; let cu=T.users.filter(function(x){ return x.anchor===anchor; })[0];
    const clash=T.users.filter(function(x){ return x.anchor!==anchor&&x.upn.toLowerCase()===cup.toLowerCase(); })[0];
    if(clash){ (S.errors=S.errors||[]).push({ts:t,sam:u.sam,upn:cup,err:"AttributeValueMustBeUnique"}); return; }
    if(!cu){ cu={id:m365Guid("u"+anchor),upn:cup,name:nm,src:"ad",anchor:anchor,sam:u.sam,pw:u.pw,en:!!u.en,lic:false,loc:null,dn:"CN="+u.name+","+u.path}; T.users.push(cu); add++; }
    else { if(cu.upn!==cup||cu.name!==nm||cu.en!==!!u.en||cu.pw!==u.pw) upd++; cu.upn=cup; cu.name=nm; cu.en=!!u.en; cu.pw=u.pw; cu.dn="CN="+u.name+","+u.path; } });
  T.users=T.users.filter(function(x){ if(x.src!=="ad"||seen[x.anchor]) return true; T.del.unshift({ts:t,upn:x.upn,name:x.name}); del++; return false; });
  T.sync={on:true,last:t,pwhs:true,server:winHost(W).toUpperCase()};
  S.last={ts:t,ok:true,policy:policy,add:add,upd:upd,del:del,tenant:own.id}; return S.last; }

/* ---------- ネットワーク：テナントは 443（と 80）だけ。ping には答えない ---------- */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port){ const dv=this.dev(d); if(m365Dev(dv)) return (port===443||port===80)&&!dv.off?"ok":"refused"; return l0.apply(this,arguments); }; })();
(function(){ const p0=Net.prototype.ping; Net.prototype.ping=function(src,dst){ const r=p0.apply(this,arguments); try{ if(r&&r.ok&&!r.self){ const own=svOwnerOfIp(this,dst,src); if(own&&m365Dev(own)) return {ok:false,why:"timeout",fw:r.fw,srcIp:r.srcIp}; } }catch(e){} return r; }; })();
Net.prototype.makeM365=function(id){ const dv=this.dev(id); if(!dv) return null; dv.m365={v:1}; M365C(dv.cfg); dv.cfg.http=true; dv.cfg.https=true; return dv; };
Builder.prototype.m365=function(id,label,x,y,ip,mask,gw,dns){ const d=this.net.addDevice("server",x,y,{id:id,label:label,host:label}); this.net.makeM365(id); this.pc(id,ip,mask,gw); d.cfg.dns=[].concat(dns||[]); return this; };
Builder.prototype.m365Do=function(id,act,o){ const r=m365Act(this.net,this.net.dev(id),act,o); if(!r.ok&&typeof console!=="undefined") console.warn("m365Do",act,r.msg); return this; };
Builder.prototype.adsync=function(dcId,tenantId,ous,en){ const W=winOf(this.net.dev(dcId)); W.adsync={tenant:tenantId,ous:[].concat(ous),en:en!==false,custom:null,nextPolicy:"Initial",next:m365Now()+30*60000,last:null,installed:m365Now()}; return this; };

/* ---------- Windows：Entra Connect のコマンド（ADSync） ---------- */
(function(){ const a0=winAvail; winAvail=function(ctx,spec){ if(spec&&spec.mod==="ADSync"&&!(ctx.W&&ctx.W.adsync)) return false; return a0.apply(this,arguments); }; })();
winDef("Get-ADSyncScheduler",{mod:"ADSync",p:[],f:function(c){ const S=c.W.adsync, iv=S.custom||"00:30:00";
  return [winO("adsch",{AllowedSyncCycleInterval:"00:30:00",CurrentlyEffectiveSyncCycleInterval:iv,CustomizedSyncCycleInterval:S.custom||null,NextSyncCyclePolicyType:S.nextPolicy||"Delta",NextSyncCycleStartTimeInUTC:new Date(S.next||m365Now()+1800000),PurgeRunHistoryInterval:"7.00:00:00",SyncCycleEnabled:!!S.en,MaintenanceEnabled:true,StagingModeEnabled:false,SchedulerSuspended:false})]; }}); WIN_FMT.adsch={l:null};
winDef("Set-ADSyncScheduler",{mod:"ADSync",p:["SyncCycleEnabled","CustomizedSyncCycleInterval","NextSyncCyclePolicyType","MaintenanceEnabled"],f:function(c,a){ const S=c.W.adsync;
  if(a.synccycleenabled!=null) S.en=winTruthy(a.synccycleenabled)&&!/false/i.test(String(a.synccycleenabled));
  if(a.customizedsynccycleinterval!=null) S.custom=winStr(a.customizedsynccycleinterval)||null;
  if(a.nextsynccyclepolicytype!=null){ const v=winStr(a.nextsynccyclepolicytype); S.nextPolicy=/^initial$/i.test(v)?"Initial":"Delta"; } return []; }});
winDef("Start-ADSyncSyncCycle",{mod:"ADSync",p:["PolicyType","InteractiveMode"],pos:["PolicyType"],f:function(c,a){ const S=c.W.adsync, pt=a.policytype!=null?winStr(a.policytype):"Delta";
  if(!/^(delta|initial)$/i.test(pt)) return ["% （シミュレータ）-PolicyType は Delta か Initial を指定します（実機のエラーの文は再現していません）"];
  if(!S.en) return ["% （シミュレータ）スケジューラーが無効（SyncCycleEnabled : False）です。この状態の実機の動きは確かめていないので、先に Set-ADSyncScheduler -SyncCycleEnabled $true にします"];
  return c.wait(1200).then(function(){ m365SyncRun(c.net,c.dv,/^initial$/i.test(pt)?"Initial":"Delta"); return [winO("adsr",{Result:"Success"})]; }); }}); WIN_FMT.adsr={t:["Result"]};
/* UPN サフィックス（フォレスト） */
winDef("Set-ADForest",{mod:"ActiveDirectory",p:["Identity","UPNSuffixes","Server"].concat(typeof WIN_ADP!=="undefined"?WIN_ADP:[]),pos:["Identity"],f:function(c,a){ const A=winAd(c); A.upnSuf=A.upnSuf||[]; const v=a.upnsuffixes; if(v==null) return [];
  const L=function(x){ return [].concat(x==null?[]:x).map(winStr).map(function(s){ return s.trim(); }).filter(Boolean); };
  if(typeof v==="object"&&!Array.isArray(v)&&!v.__sec){ const ks={}; Object.keys(v).forEach(function(k){ ks[k.toLowerCase()]=v[k]; });
    if(ks.replace!=null) A.upnSuf=L(ks.replace); if(ks.add!=null) L(ks.add).forEach(function(s){ if(A.upnSuf.map(function(x){ return x.toLowerCase(); }).indexOf(s.toLowerCase())<0) A.upnSuf.push(s); });
    if(ks.remove!=null){ const rm=L(ks.remove).map(function(s){ return s.toLowerCase(); }); A.upnSuf=A.upnSuf.filter(function(s){ return rm.indexOf(s.toLowerCase())<0; }); } }
  else A.upnSuf=L(v); return []; }});
(function(){ const g=WIN_CMD["get-adforest"]; if(!g) return; const f0=g.f; g.f=function(c){ const r=f0.apply(this,arguments); try{ const A=winAd(c); if(r&&r[0]) r[0].UPNSuffixes="{"+(A.upnSuf||[]).join(", ")+"}"; }catch(e){} return r; }; })();
/* DNS サーバー：Add-DnsServerResourceRecord（TXT・A・CNAME・MX） */
winDef("Add-DnsServerResourceRecord",{mod:"DnsServer",p:["ZoneName","Name","DescriptiveText","IPv4Address","HostNameAlias","MailExchange","Preference","TimeToLive","ComputerName"],pos:["ZoneName","Name"],sw:["Txt","A","CName","MX","PassThru","AllowUpdateAny","AgeRecord","CreatePtr"],f:function(c,a){
  const Z=winZoneGet(c,winStr(a.zonename)); let nm=a.name!=null?winStr(a.name):"@"; if(nm==="."||nm==="") nm="@"; let r=null;
  if(a.txt||a.descriptivetext!=null){ if(a.descriptivetext==null) throw new WinErr("Add-DnsServerResourceRecord","Cannot process command because of one or more missing mandatory parameters: DescriptiveText.","InvalidArgument: (:) [Add-DnsServerResourceRecord], ParameterBindingException","MissingMandatoryParameter,Add-DnsServerResourceRecord"); r={name:nm,type:"TXT",data:winStr(a.descriptivetext),ttl:3600}; }
  else if(a.mx||a.mailexchange!=null){ r={name:nm,type:"MX",data:(a.preference!=null?+winStr(a.preference):10)+" "+winStr(a.mailexchange).replace(/\.?$/,"."),ttl:3600}; }
  else if(a.cname||a.hostnamealias!=null){ r={name:nm,type:"CNAME",data:winStr(a.hostnamealias).replace(/\.?$/,"."),ttl:3600}; }
  else if(a.a||a.ipv4address!=null){ r={name:nm,type:"A",data:winStr(a.ipv4address),ttl:3600}; }
  else return ["% （シミュレータ）この Add-DnsServerResourceRecord は -Txt（-DescriptiveText）・-MX・-CName・-A に対応しています"];
  winRecAdd(c,Z,r); return a.passthru?[winRecObj({name:(r.name==="@"?Z.name:r.name+"."+Z.name)+".",type:r.type,ttl:r.ttl,data:r.data,rel:r.name})]:[]; }});
/* Resolve-DnsName：TXT・MX・CNAME は実機の列（Strings・NameExchange・NameHost）で出す */
(function(){ const g=WIN_CMD["resolve-dnsname"]; if(!g) return; const f0=g.f; g.f=function(c,a){ const r=f0.apply(this,arguments); const fix=function(L){ return [].concat(L||[]).map(function(o){ if(!o||!o.Type) return o;
      if(o.Type==="TXT") return winO("dnstxt",{Name:o.Name,Type:"TXT",TTL:o.TTL,Section:o.Section,Strings:"{"+m365Unq(o.IPAddress)+"}"});
      if(o.Type==="MX"){ const p=String(o.IPAddress).trim().split(/\s+/); return winO("dnsmx",{Name:o.Name,Type:"MX",TTL:o.TTL,Section:o.Section,NameExchange:String(p[1]||"").replace(/\.$/,""),Preference:+p[0]}); }
      if(o.Type==="CNAME") return winO("dnscn",{Name:o.Name,Type:"CNAME",TTL:o.TTL,Section:o.Section,NameHost:String(o.IPAddress).replace(/\.$/,"")});
      return o; }); };
    if(r&&typeof r.then==="function") return r.then(fix); return fix(r); }; })();
WIN_FMT.dnstxt={t:["Name","Type","TTL","Section","Strings"]}; WIN_FMT.dnsmx={t:["Name","Type","TTL","Section","NameExchange","Preference"]}; WIN_FMT.dnscn={t:["Name","Type","TTL","Section","NameHost"]};
