/* =====================================================================
   Sandbox V39 ①：通信の流れ — シミュレーションモードの「流れのまとめ」と、足りなかったパケット
   ・ARP：その通信で ARP の表になかった次ホップは、データの前に ARP の要求（ブロードキャスト）と応答を出す
          （walk が hop に arpNew を付ける。build.py の PATCHES）
   ・TCP：つながった通信は SYN → SYN, ACK のあとに ACK → データ（HTTP など）→ 応答 を足す（同じ経路）。
          待ち受けていないポートへの SYN には、応答を RST, ACK にする
   ・パケットのタブの「まとめ」：選んだパケットの通信を、行き（要求）と帰り（応答）に分け、
          機器ごとの判断と、区間ごとのフレームの中身（MAC・VLAN・IP・ポート・TTL）、変わったところ（NAT・タグなど）を 1 枚に並べる
   エンジンの判断（hopNotes・walkFrames）をそのまま使うので、表示が実際の動きとずれない
   ===================================================================== */
(function(){ const css=[
  ".flsum{font-size:12px;line-height:1.6}",
  ".flhd{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;margin:0 0 6px}",
  ".flhd b{color:var(--term-fg);font-size:13px}.flhd span{color:var(--term-dim);font-family:var(--font-mono);font-size:11.5px;overflow-wrap:anywhere}",
  ".flhd button{margin-left:auto}",
  ".flres{margin:0 0 8px;padding:6px 10px;border-radius:8px;background:rgba(120,200,140,.12);color:#9FDDB0}",
  ".flres.ng{background:rgba(243,163,154,.12);color:#F3A39A}",
  ".fldir{margin:10px 0 4px;font-weight:600;color:var(--term-pr)}",
  ".flst{list-style:none;margin:0;padding:0}",
  ".flst>li{margin:0;padding:3px 8px;border-left:2px solid var(--term-line)}",
  ".flst>li.dev b{color:var(--term-fg)}.flst>li.dev ul{margin:0;padding-left:18px}.flst>li.dev li.ng{color:#F3A39A}",
  ".flst>li.lnk{color:var(--term-dim);font-family:var(--font-mono);font-size:11px;border-left:2px dashed var(--term-line);padding-left:14px}",
  ".flst>li.lnk .flh{color:var(--term-fg);overflow-wrap:anywhere}",
  ".flst>li.lnk .flch{color:var(--term-log);font-family:var(--font-ui);font-size:11.5px}",
  ".flst>li.arp{color:var(--term-dim);font-size:11.5px;padding-left:14px;border-left:2px dashed var(--term-line)}",
  ".flst>li.cur{background:rgba(147,200,240,.10);border-left-color:var(--term-pr)}",
  ".flext,.flpre{margin:8px 0 0;color:var(--term-dim)}",
  ".flnote{margin:10px 0 0;color:var(--term-dim);font-size:11.5px}"].join("\n");
  const st=document.createElement("style"); st.textContent=css; document.head.appendChild(st); })();

/* ---------- 直前の TCP 接続の結果（RST を見分ける） ---------- */
(function(){ const f0=Net.prototype.flow; Net.prototype.flow=function(){ const r=f0.apply(this,arguments); try{ if(r&&r.fw) this._flLast=r; }catch(e){} return r; }; })();

/* ---------- ARP：その通信で調べた次ホップ ---------- */
(function(){ const h0=Net.prototype.hopNotes; Net.prototype.hopNotes=function(w,i){ let out=h0.apply(this,arguments); const H=w&&w.hops, h=H&&H[i], nx=H&&H[i+1];
  if(!Array.isArray(out)||!h) return out;
  if(nx&&nx.arpNew) out=out.map(function(x){ return /^ARP: /.test(x)?x.replace(/（ARP テーブル）$|（ARP で解決）$/,"（ARP テーブルになかったので、ARP で調べた）"):x; });
  /* 宛先を NAT で戻した（変えた）ときは、変えたあとの宛先で経路を引く（ASA の戻り・IOS の outside → inside） */
  try{ const pk=h.pkt||w.pkt, np=nx&&nx.pkt; if(np&&pk&&np.dst!==pk.dst&&!nx.esp&&!nx.tun){ const V=this.view, ie=i>0&&V.epBy[h.d]&&V.epBy[h.d][h.inIf], vrf=ie?(ie.vrf||null):null, f=this.fwd(h.d,np.dst,false,vrf);
      if(f&&f.r){ const r=f.r, line="ルーティングテーブル（NAT で変えたあとの宛先 "+n2ip(np.dst)+" で引く）: "+r.k+" ["+r.code+(r.code==="C"||r.code==="L"?"":" "+r.ad+"/"+r.m)+"] に一致"+(r.paths&&r.paths.length>1?"（等コスト "+r.paths.length+" 本）":"")+" → "+(r.code==="C"?"直接接続、出力 "+f.ifn:"次ホップ "+n2ip(f.nh)+"・出力 "+f.ifn);
        out=out.map(function(x){ return /^ルーティングテーブル: /.test(x)?line:x; }); } } }catch(e){}
  return out; }; })();
function flArpFrames(net,w,h,steps,role){ const H=w.hops, dst=H[h], src=H[h-1]; if(!dst||!src||dst.nh==null||!dst.inIf) return [];
  const V=net.view, sd=net.dev(src.d), dd=net.dev(dst.d); if(!sd||!dd) return [];
  const e=V.epBy[src.d]&&V.epBy[src.d][dst.outIf], spa=e&&e.ip!=null?n2ip(e.ip):"?", tpa=n2ip(dst.nh);
  const smac=pmac(isHost(sd.type)?macOf(src.d,"Ethernet0"):(ifKind(dst.outIf)==="svi"?macOf(src.d,dst.outIf):macOf(src.d,dst.outIf.split(".")[0])));
  const tmac=pmac(isHost(dd.type)?macOf(dst.d,"Ethernet0"):(ifKind(dst.inIf)==="svi"?macOf(dst.d,dst.inIf):macOf(dst.d,dst.inIf.split(".")[0])));
  const out=[], vl=function(L){ try{ if(!net.linkTrunk(L)) return null; const e0=V.epBy[src.d]&&V.epBy[src.d][dst.outIf]; const v=e0?net.segVlan(e0.seg):null; const o=V.oper[L.a.d+"|"+L.a.i]||V.oper[L.b.d+"|"+L.b.i]; return v===(o?o.nat:1)?null:v; }catch(x){ return null; } };
  const mk=function(a,b,l,op,first){ const L=l?net.linkById(l):null, v=L?vl(L):null, req=op==="req";
    const lay=[["Ethernet II",[["宛先 MAC",req?"ff:ff:ff:ff:ff:ff（ブロードキャスト）":smac],["送信元 MAC",req?smac:tmac],["タイプ",v!=null?"802.1Q (0x8100)":"ARP (0x0806)"]]]];
    if(v!=null) lay.push(["802.1Q",[["VLAN ID",String(v)]]]);
    lay.push(["ARP",[["種類",req?"要求（request）":"応答（reply）"],["送信元 MAC",req?smac:tmac],["送信元 IP",req?spa:tpa],["探している IP",req?tpa:spa],["探している MAC",req?"00:00:00:00:00:00（まだ知らない）":smac]]]);
    const fr={a:a,b:b,l:l,h:h,role:role,proto:"ARP",src:req?smac:tmac,dst:req?"ff:ff:ff:ff:ff:ff":smac,len:v!=null?64:60,
      info:req?"Who has "+tpa+"? Tell "+spa:tpa+" is at "+tmac,layers:lay,vlan:v,notes:[],arp:{op:op,spa:spa,tpa:tpa,mac:tmac},flx:"arp"};
    if(first&&req) fr.notes.push({d:src.d,t:["次ホップ "+tpa+" の MAC アドレスが ARP テーブルにない → ARP の要求をブロードキャストで送る（同じ VLAN の全員に届く）"]});
    const bd=net.dev(b); if(req&&bd&&isSw(bd.type)&&b!==dst.d) fr.notes.push({d:b,t:["ブロードキャストなので、受けたポート以外の同じ VLAN のポートすべてに送る（フラッディング）。送信元 MAC "+smac+" を MAC アドレステーブルに覚える"]});
    if(req&&b===dst.d) fr.notes.push({d:b,t:[dst.inIp!=null&&dst.inIp!==dst.nh?"探している IP "+tpa+" は自分のインターフェースのアドレスではないが、NAT の公開アドレスなので代わりに応答する（プロキシ ARP）":"探している IP "+tpa+" は自分のアドレス → ARP の応答を返す（相手の MAC "+smac+" も覚える）"]});
    if(!req&&b===src.d) fr.notes.push({d:b,t:["ARP の応答で "+tpa+" の MAC "+tmac+" がわかった → ARP テーブルに入れて、待たせていたパケットを送る"]});
    return fr; };
  steps.forEach(function(s,k){ out.push(mk(s.a,s.b,s.l,"req",k===0)); });
  steps.slice().reverse().forEach(function(s){ out.push(mk(s.b,s.a,s.l,"rep",false)); });
  return out; }
/* 802.1Q のタグ：その区間を送った機器の出力インターフェース（H[h].outIf）の VLAN で決める（前は 1 つ前の区間の値を見ていて、タグが出なかった） */
function flFixVlan(net,w,out){ const V=net.view, H=(w&&w.hops)||[]; if(!V) return;
  out.forEach(function(fr){ if(fr.flx||!fr.l||fr.h==null||!(fr.layers||[]).length) return; const L=net.linkById(fr.l); if(!L) return;
    if(fr.layers.some(function(x){ return /外側/.test(x[0]); })) return;
    const dst=H[fr.h], src=H[fr.h-1]; if(!dst||!src||!dst.outIf) return;
    let v=null; try{ if(net.linkTrunk(L)){ const e0=V.epBy[src.d]&&V.epBy[src.d][dst.outIf]; v=e0?net.segVlan(e0.seg):null; const oa=V.oper[L.a.d+"|"+L.a.i]||V.oper[L.b.d+"|"+L.b.i]; if(v===(oa?oa.nat:1)) v=null; } }catch(e){ v=null; }
    const has=fr.layers.findIndex(function(x){ return x[0]==="802.1Q"; });
    if(v==null){ if(has>=0){ fr.layers.splice(has,1); fr.len-=4; } fr.vlan=null; flSetLy(fr,"Ethernet II","タイプ","IPv4 (0x0800)"); return; }
    if(has>=0) fr.layers[has][1].forEach(function(kv){ if(kv[0]==="VLAN ID") kv[1]=String(v); });
    else { fr.layers.splice(1,0,["802.1Q",[["VLAN ID",String(v)],["優先度 (CoS)","0"]]]); fr.len+=4; }
    fr.vlan=v; flSetLy(fr,"Ethernet II","タイプ","802.1Q (0x8100)");
    (fr.notes||[]).forEach(function(n){ n.t=n.t.map(function(t){ return /^L2 で転送: 宛先 MAC \S+ を/.test(t)&&t.indexOf("（VLAN ")<0?t.replace(/^(L2 で転送: 宛先 MAC \S+)/,"$1（VLAN "+v+"）"):t; }); }); }); }
(function(){ const w0=Net.prototype.walkFrames; Net.prototype.walkFrames=function(w,role,o){ const out=w0.apply(this,arguments);
  try{ flFixVlan(this,w,out); }catch(e){ if(typeof console!=="undefined") console.error(e); }
  /* 端末が最初の ARP で止まったとき：端末の判断（直接か、ゲートウェイか）と、ARP に返事がないことを書き足す */
  try{ const H0=w&&w.hops&&w.hops[0], d0=H0?this.dev(H0.d):null, pk=w&&(w.pkt||(H0&&H0.pkt));
    if(w&&!w.ok&&w.why==="arp"&&w.at===(H0&&H0.d)&&d0&&isHost(d0.type)&&pk){ const df=out.find(function(f){ return f.drop&&f.a===H0.d; });
      if(df){ const c=d0.cfg, me=ip2n(c.ip||""), len=c.mask?maskLen(ip2n(c.mask)):null, same=me!=null&&len!=null&&inNet(pk.dst,me,len), nh=same?n2ip(pk.dst):(c.gw||"?");
        const add=[same?"宛先 "+n2ip(pk.dst)+" は同じサブネット → 直接送る（まず ARP で MAC アドレスを調べる）":"宛先 "+n2ip(pk.dst)+" は別のネットワーク → デフォルトゲートウェイ "+nh+" へ送る（まず ARP で MAC アドレスを調べる）",
          "ARP の要求（Who has "+nh+"?）をブロードキャストで送ったが、返事がない → 同じ VLAN の中に "+nh+" が見えていない（ケーブル・ポートの VLAN・トランクの許可 VLAN・相手の状態を確かめる）"];
        df.notes.forEach(function(n){ if(n.d===H0.d) n.t=add.concat(n.t.filter(function(t){ return add.indexOf(t)<0; })); }); df.info="（ARP に返事がなく、送れなかった）"; } } }catch(e){}
  try{ const H=(w&&w.hops)||[], A=(w&&w.anim)||[], self=this; if(!H.some(function(h){ return h&&h.arpNew; })) return out;
    for(let h=H.length-1;h>=1;h--){ const hp=H[h]; if(!hp||!hp.arpNew||hp.tun||hp.esp||hp.nh==null) continue;
      const steps=A.filter(function(s){ return s.b&&s.h===h&&!s.enc; }); if(!steps.length) continue;
      const fr=flArpFrames(self,w,h,steps,role); if(!fr.length) continue;
      let at=out.findIndex(function(f){ return f.h===h&&!f.flx; }); if(at<0) at=out.length;
      Array.prototype.splice.apply(out,[at,0].concat(fr)); } }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return out; }; })();

/* ---------- TCP の続き（ACK・データ・応答）と RST ---------- */
const FL_APP={80:"HTTP",8080:"HTTP",443:"HTTPS",8443:"HTTPS",22:"SSH",23:"Telnet",3306:"MySQL",25:"SMTP",445:"SMB",3389:"RDP",389:"LDAP",21:"FTP",110:"POP3",143:"IMAP",5432:"PostgreSQL"};
function flSetLy(fr,ly,key,val){ (fr.layers||[]).forEach(function(L){ if(L[0]===ly) L[1].forEach(function(kv){ if(kv[0]===key) kv[1]=val; }); }); }
function flPorts(fr){ const m=/(\d+) → (\d+)/.exec(fr.info||""); return m?{sp:+m[1],dp:+m[2]}:null; }
function flIsFw(net,d){ const dv=net.dev(d); return !!(dv&&(dv.fw||(typeof fgtDev==="function"&&fgtDev(dv))||(typeof junDev==="function"&&junDev(dv)&&dv.type==="srx300")||(typeof panDev==="function"&&panDev(dv)))); }
function flTcpMore(net,r,fl){
  const pk=r&&r.fw&&r.fw.pkt; if(!pk||pk.proto!=="tcp") return;
  const rows=PK.rows.filter(function(x){ return x.flow===fl&&!x.ctl; });
  const req=rows.filter(function(x){ return x.role==="req"&&x.b&&!x.drop&&!x.flx; }), rep=rows.filter(function(x){ return x.role==="rep"&&x.b&&!x.drop&&!x.flx; });
  const L=net._flLast, refused=!!(L&&L.fw===r.fw&&L.why==="refused");
  if(refused){ if(!rep.length) return;
    rep.forEach(function(x){ x.info=String(x.info).replace("[SYN, ACK]","[RST, ACK]"); flSetLy(x,"TCP","フラグ","RST, ACK"); });
    rep[0].notes.unshift({d:rep[0].a,t:["宛先ポート "+pk.dport+" で待ち受けているサービスがない（または接続を断る設定）→ RST を返して接続を断る"]}); return; }
  if(!r.ok||!req.length||!rep.length) return;
  const p0=flPorts(req[0]), dp=p0?p0.dp:pk.dport, app=FL_APP[dp]||null;
  const stage=function(src,role,flags,proto,info,extraLy,note,add,label){
    const seenFw={};
    src.forEach(function(x,k){ const y=JSON.parse(JSON.stringify(x)); delete y.no; delete y.t; delete y.flow; y.flx="tcp"; y.role=role;
      const p=flPorts(x); y.info=String(x.info).replace(/\[[^\]]*\]/,"["+flags+"]")+(info?"  "+info:""); flSetLy(y,"TCP","フラグ",flags);
      if(proto&&x.proto!=="ESP"&&x.proto!=="GRE") y.proto=proto;
      if(extraLy&&x.proto!=="ESP") y.layers.push(extraLy); y.len=(x.len||60)+(add||0);
      y.flStage=label; y.notes=[]; if(k===0) y.notes.push({d:x.a,t:[note]});
      (x.notes||[]).forEach(function(n){ if(seenFw[n.d]||!flIsFw(net,n.d)) return; if(!n.t.some(function(t){ return /^FW|ポリシー|アクセスリスト|policy|セキュリティレベル/.test(t); })) return;
        seenFw[n.d]=1; y.notes.push({d:n.d,t:["ステートフルな FW：SYN のときに作ったコネクション（セッション）に一致 → そのまま通す（NAT も同じ変換を使う）"]}); });
      pkAdd(y,fl); }); };
  stage(req,"req","ACK","TCP","",null,"3 ウェイハンドシェイクの 3 つ目（ACK）。SYN → SYN, ACK → ACK で TCP の接続ができる",0,"ACK（接続ができる）");
  const ap=app==="HTTP"?["HTTP","HTTP の要求（GET など）",["HTTP",[["内容","要求（GET / HTTP/1.1・Host ヘッダーなど）"]]],"接続ができたので、HTTP の要求（GET など）を送る。経路は SYN と同じ",120]:
    app==="HTTPS"?["TLS","TLS（Client Hello → 暗号化したデータ）",["TLS",[["内容","暗号化されていて中身は見えない（SNI だけは平文）"]]],"接続ができたので、TLS で暗号化を始めて HTTPS の要求を送る。中身は暗号化されていて見えない",280]:
    app?[app,app+" のデータ",[app,[["内容",app+" のデータ"]]],"接続ができたので、"+app+" のデータを送る。経路は SYN と同じ",80]:
    [null,"データ",null,"接続ができたので、アプリケーションのデータを送る。経路は SYN と同じ",80];
  stage(req,"req","PSH, ACK",ap[0],ap[1],ap[2],ap[3],ap[4],ap[1].replace(/（.*$/,""));
  const bp=app==="HTTP"?["HTTP","HTTP の応答（ステータスコードは curl などの出力で確かめる）",["HTTP",[["内容","応答（HTTP/1.1 のステータスと本文）"]]],"サーバーが HTTP の応答を返す。経路は SYN, ACK と同じ（NAT の戻しも同じ変換）",600]:
    app==="HTTPS"?["TLS","TLS（Server Hello → 暗号化したデータ）",["TLS",[["内容","暗号化されていて中身は見えない"]]],"サーバーが暗号化した応答を返す。経路は SYN, ACK と同じ",900]:
    app?[app,app+" のデータ",[app,[["内容",app+" のデータ"]]],"サーバーが "+app+" のデータを返す。経路は SYN, ACK と同じ",120]:
    [null,"データ",null,"サーバーがデータを返す。経路は SYN, ACK と同じ",120];
  stage(rep,"rep","PSH, ACK",bp[0],bp[1],bp[2],bp[3],bp[4],bp[1].replace(/（.*$/,"")); }
/* 名前解決：記録しないで引いた名前（PC の curl・ping など）は、その通信の前に DNS の問い合わせとして出す */
(function(){ const r0=Net.prototype.resolveName; Net.prototype.resolveName=function(from,name){ const r=r0.apply(this,arguments);
  try{ if(r&&r.fw&&!r.direct&&!r.local) this._flDns={r:r,from:from,t:Date.now(),shown:false}; }catch(e){} return r; }; })();
(function(){ const q0=Net.prototype.dnsQuery; Net.prototype.dnsQuery=function(from){ const r=q0.apply(this,arguments);
  try{ if(r&&r.fw) this._flDns={r:r,from:from,t:Date.now(),shown:false}; }catch(e){} return r; }; })();
(function(){ const p0=pkOnPing; pkOnPing=function(src,r){
  try{ const D=App.net&&App.net._flDns; if(D&&!D.shown){ if(r&&r.fw&&D.r.fw===r.fw) D.shown=true;
      else if(D.from===src&&Date.now()-D.t<3000&&r&&!r.self){ D.shown=true; p0.call(this,src,{ok:!!D.r.ok||D.r.why==="nxdomain",fw:D.r.fw,rv:D.r.rv||{anim:[],hops:[]},self:false}); } } }catch(e){}
  const res=p0.apply(this,arguments);
  try{ if(r&&!r.self&&!r.walks){ flTcpMore(App.net,r,PK.flow); pkRender(); } }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return res; }; })();

/* ---------- 流れのまとめ ---------- */
PK.sum=false;
function flHdr(fr){ const o={}; (fr.layers||[]).forEach(function(L){ L[1].forEach(function(kv){ o[L[0]+"|"+kv[0]]=kv[1]; }); });
  const g=function(a){ for(let i=0;i<a.length;i++){ if(o[a[i]]!=null) return String(o[a[i]]); } return null; };
  return {smac:g(["Ethernet II|送信元 MAC"]),dmac:g(["Ethernet II|宛先 MAC"]),vlan:g(["802.1Q|VLAN ID"]),src:g(["IPv4|送信元","IPv4（内側）|送信元"]),dst:g(["IPv4|宛先","IPv4（内側）|宛先"]),
    ttl:g(["IPv4|TTL","IPv4（内側）|TTL"]),osrc:g(["IPv4（外側）|送信元"]),odst:g(["IPv4（外側）|宛先"]),esp:o["ESP|SPI"]!=null,gre:o["GRE|プロトコル"]!=null,
    sport:g(["TCP|送信元ポート","UDP|送信元ポート"]),dport:(g(["TCP|宛先ポート","UDP|宛先ポート"])||"").replace(/（.*$/,"")||null,flags:g(["TCP|フラグ"]),icmp:g(["ICMP|タイプ"])}; }
function flHdrTxt(H,fr){ const p=[];
  if(H.dmac||H.smac) p.push("MAC "+(H.smac||"?")+" → "+(H.dmac||"?"));
  if(H.vlan) p.push("802.1Q VLAN "+H.vlan);
  if(H.osrc) p.push("外側の IP "+H.osrc+" → "+H.odst+(H.esp?"（ESP）":H.gre?"（GRE）":""));
  if(H.src) p.push("IP "+H.src+" → "+H.dst);
  else if(H.esp) p.push("中身は暗号化されている");
  if(H.sport) p.push(String(fr.proto==="UDP"||fr.proto==="DNS"||fr.proto==="DHCP"||fr.proto==="SNMP"||fr.proto==="NTP"||fr.proto==="TFTP"||fr.proto==="Syslog"||fr.proto==="RADIUS"?"UDP":"TCP")+" "+H.sport+" → "+H.dport+(H.flags?" ["+H.flags+"]":""));
  if(H.icmp) p.push("ICMP "+H.icmp);
  if(H.ttl) p.push("TTL "+H.ttl);
  return p.join("｜"); }
function flChanges(H,P){ const c=[]; if(!P) return c;
  if(H.src&&P.src&&H.src!==P.src) c.push("送信元 IP が "+P.src+" → "+H.src+" に変わった（NAT）");
  if(H.dst&&P.dst&&H.dst!==P.dst) c.push("宛先 IP が "+P.dst+" → "+H.dst+" に変わった（NAT）");
  if(H.sport&&P.sport&&H.sport!==P.sport) c.push("送信元ポートが "+P.sport+" → "+H.sport+" に変わった（PAT）");
  if(H.dport&&P.dport&&H.dport!==P.dport) c.push("宛先ポートが "+P.dport+" → "+H.dport+" に変わった（ポートフォワード）");
  if(H.vlan&&!P.vlan) c.push("802.1Q のタグ（VLAN "+H.vlan+"）が付いた（トランク）");
  if(!H.vlan&&P.vlan) c.push("802.1Q のタグが外れた");
  if(H.vlan&&P.vlan&&H.vlan!==P.vlan) c.push("VLAN が "+P.vlan+" → "+H.vlan+" になった");
  if(H.ttl&&P.ttl&&+H.ttl<+P.ttl) c.push("TTL が "+P.ttl+" → "+H.ttl+"（L3 の機器を通るたびに 1 減る）");
  if(H.osrc&&!P.osrc) c.push("外側のヘッダーが付いた（"+(H.esp?"IPsec で暗号化":"GRE でカプセル化")+"）");
  if(!H.osrc&&P.osrc) c.push("外側のヘッダーがはずれて、元のパケットに戻った");
  return c; }
function flNg(t){ return /破棄|拒否|deny|失敗|できない|届かない|RST を返して/.test(t); }
function flStory(rows){ const out=[]; let prev=null, n=0;
  const dev=function(d,lines,cur){ if(!lines||!lines.length) return; const last=out[out.length-1];
    if(last&&last.k==="dev"&&last.d===d){ lines.forEach(function(x){ if(last.t.indexOf(x)<0) last.t.push(x); }); if(cur) last.cur=true; return; }
    out.push({k:"dev",d:d,n:++n,t:lines.slice(),cur:!!cur}); };
  const arps={};
  rows.forEach(function(r){ const cur=PK.rows.indexOf(r)===PK.sel;
    if(r.flx==="arp"){ const k=r.h; if(!arps[k]) arps[k]={nos:[],cur:false,t:""}; const A=arps[k]; A.nos.push(r.no); if(cur) A.cur=true;
      if(r.arp.op==="rep") A.t="→ ARP の要求（ブロードキャスト）で "+r.arp.tpa+" の MAC アドレスを聞き、応答で "+r.arp.mac+" とわかった（No. "+A.nos[0]+"〜"+r.no+"）"; return; }
    (r.notes||[]).filter(function(x){ return x.d===r.a; }).forEach(function(x){ dev(x.d,x.t,cur); });
    if(arps[r.h]&&!arps[r.h].done&&r.b){ arps[r.h].done=1; dev(r.a,[arps[r.h].t||"→ ARP で次ホップの MAC アドレスを調べた（No. "+arps[r.h].nos.join("・")+"）"],arps[r.h].cur); }
    if(r.b){ const L=r.l?App.net.linkById(r.l):null, ea=L?App.net.linkEnd(L,r.a):null, eb=L?App.net.linkEnd(L,r.b):null, H=flHdr(r);
      out.push({k:"lnk",r:r,H:H,ch:flChanges(H,prev),cur:cur,txt:pkDevLabel(r.a)+(ea?" "+shortIf(ea.i):"")+" → "+pkDevLabel(r.b)+(eb?" "+shortIf(eb.i):"")}); prev=H; }
    (r.notes||[]).filter(function(x){ return x.d!==r.a; }).forEach(function(x){ dev(x.d,x.t,cur); }); });
  return out; }
function flLastFlow(){ for(let i=PK.rows.length-1;i>=0;i--){ if(PK.rows[i].flow>0) return PK.rows[i].flow; } return 0; }
function flSummary(fl){ const rows=PK.rows.filter(function(x){ return x.flow===fl; }); if(!rows.length) return null;
  const base=rows.filter(function(x){ return x.flx!=="tcp"; }), req=base.filter(function(x){ return x.role==="req"; }), rep=base.filter(function(x){ return x.role==="rep"; });
  const more=rows.filter(function(x){ return x.flx==="tcp"; });
  const f0=req.find(function(x){ return !x.flx; })||req[0]||rows[0];
  const first=function(rs){ for(const r of rs){ for(const n of (r.notes||[])){ for(const t of n.t){ if(flNg(t)&&!/^宛先ポート .* RST/.test(t)) return {d:n.d,t:t}; } } } return null; };
  const ngQ=first(req), ngP=first(rep);
  const reached=req.some(function(r){ return (r.notes||[]).some(function(n){ return n.t.some(function(t){ return /は自分のアドレス → 受信して処理/.test(t); }); }); });
  let res, ok=false;
  if(ngQ) res="行きの途中で止まった："+pkDevLabel(ngQ.d)+" — "+ngQ.t;
  else if(ngP) res="要求は届いたが、応答が戻れない："+pkDevLabel(ngP.d)+" — "+ngP.t;
  else if(rep.length&&rep.some(function(r){ return /RST/.test(r.info||""); })) res="相手までは届いたが、相手が RST で接続を断った（そのポートで待ち受けていない）。経路と FW は通っている";
  else if(rep.length){ ok=true; res="成功：行きも帰りも届いた"; }
  else if(reached){ ok=true; res="行きは相手に届いた（この通信には応答のパケットがない）"; }
  else res="応答のパケットがない（届いたかどうかは、相手の側で確かめる）";
  if(ok&&f0.proto==="ICMP"&&rows.some(function(x){ return x.flx==="arp"&&x.role==="req"&&x.arp&&x.arp.op==="req"&&!isHost((App.net.dev(x.a)||{}).type)&&x.notes&&x.notes.some(function(n){ return /^次ホップ/.test(n.t[0]||""); }); }))
    res+="（途中のルーターが ARP で調べている間、最初の 1 発は捨てられることがある：ping の最初の「.」や Request timed out はこのため）";
  const dns=PK.rows.filter(function(x){ return x.flow===fl-1&&x.proto==="DNS"; });
  return {fl:fl,f0:f0,req:flStory(req),rep:flStory(rep),more:more,res:res,ok:ok,dns:dns,
    title:pkDevLabel(f0.a)+" → "+(f0.dst||"?")+"（"+f0.proto+" "+(f0.drop?"送れずに止まった":String(f0.info||"").replace(/\s+/g," ").slice(0,60))+"）"}; }
function flStoryHtml(S){ return '<ol class="flst">'+S.map(function(b){
  if(b.k==="dev") return '<li class="dev'+(b.cur?" cur":"")+'"><b>'+b.n+'. '+esc(pkDevLabel(b.d))+'</b><ul>'+b.t.map(function(t){ return '<li'+(flNg(t)?' class="ng"':'')+'>'+esc(t)+'</li>'; }).join("")+'</ul></li>';
  if(b.k==="arp") return '<li class="arp'+(b.cur?" cur":"")+'">'+esc(b.t)+'</li>';
  return '<li class="lnk'+(b.cur?" cur":"")+'">── '+esc(b.txt)+' ──<div class="flh">'+esc(flHdrTxt(b.H,b.r))+'</div>'+b.ch.map(function(c){ return '<div class="flch">★ '+esc(c)+'</div>'; }).join("")+'</li>'; }).join("")+'</ol>'; }
function flStoryTxt(S){ const L=[]; S.forEach(function(b){
  if(b.k==="dev"){ L.push(b.n+". "+pkDevLabel(b.d)); b.t.forEach(function(t){ L.push("   ・"+t); }); }
  else if(b.k==="arp") L.push("   （"+b.t+"）");
  else { L.push("   ── "+b.txt+" ──  "+flHdrTxt(b.H,b.r)); b.ch.forEach(function(c){ L.push("      ★ "+c); }); } }); return L; }
function flMoreTxt(S){ if(!S.more.length) return ""; const a=S.more[0].no, b=S.more[S.more.length-1].no, kinds=[];
  S.more.forEach(function(x){ const k=x.flStage||""; if(k&&kinds.indexOf(k)<0) kinds.push(k); });
  return "このあと同じ経路で "+kinds.join(" → ")+" が流れます（フレームの一覧の No. "+a+"〜"+b+"）。"; }
function flSumText(fl){ const S=flSummary(fl||flLastFlow()); if(!S) return "";
  const L=["通信の流れのまとめ："+S.title,"結果："+S.res];
  if(S.dns.length) L.push("（この前に DNS の問い合わせ：No. "+S.dns[0].no+"〜"+S.dns[S.dns.length-1].no+"）");
  L.push("","■ 行き（要求）"); Array.prototype.push.apply(L,flStoryTxt(S.req));
  if(S.rep.length){ L.push("","■ 帰り（応答）"); Array.prototype.push.apply(L,flStoryTxt(S.rep)); }
  const m=flMoreTxt(S); if(m) L.push("",m);
  return L.join("\n"); }
function flSumHtml(r){ const fl=r&&r.flow>0?r.flow:flLastFlow(), S=fl?flSummary(fl):null;
  if(!S) return '<p class="pkempty">ping・tracert・curl・nslookup などを実行すると、ここに 1 つの通信の流れ（行きと帰り、機器ごとの判断、区間ごとのフレームの中身）をまとめて表示します。</p>';
  let h='<div class="flsum"><div class="flhd"><b>通信の流れのまとめ</b><span>'+esc(S.title)+'</span><button class="pkb wide" id="flCopy">テキストでコピー</button></div>';
  h+='<div class="flres'+(S.ok?"":" ng")+'">結果：'+esc(S.res)+'</div>';
  if(S.dns.length) h+='<p class="flpre">この前に DNS の問い合わせがあります（No. '+S.dns[0].no+'〜'+S.dns[S.dns.length-1].no+'）。そのパケットを選ぶと、名前解決の流れも見られます。</p>';
  h+='<div class="fldir">行き（要求）</div>'+flStoryHtml(S.req);
  if(S.rep.length) h+='<div class="fldir">帰り（応答）</div>'+flStoryHtml(S.rep);
  const m=flMoreTxt(S); if(m) h+='<p class="flext">'+esc(m)+'</p>';
  h+='<p class="flnote">読み方：MAC アドレスは L3 の機器（ルーター・L3 スイッチ・FW）を通るたびに付け替わります。IP アドレスとポートは、NAT がなければ最後まで変わりません。★ は前の区間から変わったところです。</p></div>';
  return h; }
(function(){ const d0=pkDetailHtml; pkDetailHtml=function(r){ if(PK.sum) return flSumHtml(r); return d0.apply(this,arguments); };
  const h0=pkHtml; pkHtml=function(){ let h=h0.apply(this,arguments);
    h=h.replace('<button class="pkb wide" id="pkClear">','<button class="pkb wide" id="pkSum" aria-pressed="'+(PK.sum?"true":"false")+'" title="選んだパケットの通信を、行きと帰りに分けて 1 台ずつまとめて見る">'+(PK.sum?"1 つずつ":"まとめ")+'</button><button class="pkb wide" id="pkClear">');
    h=h.replace("ping・tracert・curl などを実行すると、通ったリンクごとのフレームがここに記録されます。","ping・tracert・curl などを実行すると、通ったリンクごとのフレームがここに記録されます。「まとめ」を押すと、1 つの通信を行きと帰りに分けて、機器ごとの判断を 1 枚で見られます。");
    return h; };
  document.addEventListener("click",function(e){ const t=e.target; if(!t||!t.closest) return;
    if(t.closest("#pkSum")){ PK.sum=!PK.sum; pkRender(); return; }
    if(t.closest("#flCopy")){ const r=PK.rows[PK.sel], txt=flSumText(r&&r.flow>0?r.flow:0);
      const done=function(){ toast("通信の流れのまとめをコピーしました"); };
      try{ if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done,function(){ flCopyFallback(txt); }); else flCopyFallback(txt); }catch(x){ flCopyFallback(txt); } } }); })();
function flCopyFallback(txt){ try{ const ta=document.createElement("textarea"); ta.value=txt; ta.style.position="fixed"; ta.style.opacity="0"; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); document.body.removeChild(ta); toast("通信の流れのまとめをコピーしました"); }catch(e){ toast("コピーできませんでした"); } }
