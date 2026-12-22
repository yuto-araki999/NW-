/* =====================================================================
   無線 LAN 構築ラボ（一から・Catalyst 9800 HA SSO・ISE・Web 認証・FlexConnect）
   パラメーターは資料③・構築手順書・Excel と同じ（params_無線LAN構築ラボ.md）
   ===================================================================== */
const WLAL={pw:"Lab#Admin2026",psk:"Lab#Staff2026",rad:"Lab#Radius26",user:"Lab#User2026",guest:"Lab#Guest2026",wmi:"10.30.10.5",rmi1:"10.30.10.11",rmi2:"10.30.10.12",opt43:"f104.0a1e.0a05"};
function wlalOn(N){ try{ return !!(N&&N.data.devs.some(function(d){ return d.wlal; })); }catch(e){ return false; } }
function wlalBy(N,k){ return N.data.devs.filter(function(d){ return d.wlal&&d.wlal.k===k; }); }
function wlalOne(N,k){ return wlalBy(N,k)[0]||null; }
function wlalCli(N,role){ const d=N.data.devs.find(function(x){ return x.wlal&&x.wlal.k==="cli"&&x.wlal.role===role; }); if(!d) return {d:null,C:null}; const C=N.wl&&N.wl.cli[d.id]; return {d:d,C:C&&C.assoc?C:null}; }
function wlalIn(ip,pfx){ return typeof ip==="string"&&ip.indexOf(pfx)===0; }
function wlalWhy(N){ const W=wlalBy(N,"wlc"); if(W.length<2) return null; const a=W[0], b=W[1]; const why=whaOk(N,a,b);
  const nm=function(d){ return d.label; };
  if(!why) return null;
  if(why==="off") return "電源が切れている WLC があります";
  if(why==="rp") return "RP ポートどうしのケーブルがありません";
  if(why==="armed"){ const x=[a,b].filter(function(d){ return !whaI(d).armed; }); return x.map(nm).join("・")+"：redun-management を入れて保存（write memory）し、reload すると有効になります"; }
  if(why==="rmi"||why==="rmi-diff") return "2 台の redun-management interface（RMI）がそろっていません";
  if(why==="num") return "chassis 番号が同じです（2 台目で chassis 1 renumber 2 → reload）";
  return why; }
function wlalSteps(N){ const V=N.view||{}, R=N.wl||{aps:{},cli:{}};
  const core=wlalOne(N,"core"), aps=wlalBy(N,"ap"), hq=aps.filter(function(d){ return d.wlal.site==="hq"; }), br=aps.filter(function(d){ return d.wlal.site==="br"; });
  const W=wlalBy(N,"wlc"), ise=wlalOne(N,"ise"), S=ise&&ise.sda?ise.sda.ise:null;
  const pair=W.length?whaPair(N,W[0].id):null, act=pair&&pair.act?pair.act:(W.find(function(d){ return !d.off&&d.wha&&d.wha.role==="active"; })||W[0]||null);
  const pool=core&&core.cfg.dhcp&&core.cfg.dhcp.pools?core.cfg.dhcp.pools["AP-POOL"]:null;
  const ping=function(a,ip){ try{ return !!(a&&N.ping(a.id,ip2n(ip),null,false).ok); }catch(e){ return false; } };
  const L=[];
  L.push({t:"Phase 1　スイッチ（ACC-HQ の AP のポート・CORE の option 43）",ok:!!(pool&&String(pool.opt43||"").replace(/\./g,"")===WLAL.opt43.replace(/\./g,"")&&hq.length&&hq.every(function(d){ return wlalIn(d.cfg.ip,"10.30.11."); })),
    h:"ACC-HQ：Gi1/0/1・1/0/2 を access VLAN 11（portfast）。CORE：ip dhcp pool AP-POOL に option 43 hex "+WLAL.opt43+"。AP が 10.30.11.x を取れば OK"});
  const wlcOk=function(d){ if(!d) return false; const c=d.cfg, w=c.wl||{}, v=c.ifs.Vlan10; return !!(w.mgmt==="Vlan10"&&v&&v.ip===WLAL.wmi&&Object.keys(c.users||{}).length&&ping(core,WLAL.wmi)); };
  const w2=W.find(function(d){ return d.wlal.n===2; });
  L.push({t:"Phase 2　WLC の初期設定（WLC1・WLC2）",ok:!!(act&&wlcOk(act)&&(pair&&pair.sby||(w2&&w2.cfg.ifs.Vlan10&&w2.cfg.ifs.Vlan10.ip==="10.30.10.6"&&ping(core,"10.30.10.6")))),
    h:"WLC1：hostname・VLAN・Vlan10（10.30.10.5）・Te0/0/0 のトランク・既定ルート・ユーザー・wireless management interface Vlan10。WLC2：Vlan10（10.30.10.6）・トランク・既定ルート"});
  L.push({t:"Phase 3　冗長化（HA SSO：Active と Standby Hot）",ok:!!(pair&&pair.act&&pair.sby&&!pair.sby.off&&whaHot(pair.sby)),
    h:(wlalWhy(N)?wlalWhy(N)+"。":"")+"2 台に redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12 → WLC2：chassis 1 renumber 2、WLC1：chassis 1 priority 2 → write memory → 2 台とも reload → show chassis"});
  L.push({t:"Phase 4　AP の登録（AP-HQ-01・AP-HQ-02）",ok:hq.length>0&&hq.every(function(d,i){ const A=R.aps[d.id]; return A&&A.joined&&A.name===d.wlal.name; }),
    h:"AP は DHCP の option 43 で WLC を見つけて登録します（show ap summary）。ap name <今の名前> name AP-HQ-01 で名前を付けます"});
  const st=wlalCli(N,"staff");
  L.push({t:"Phase 5　社員用 SSID（LAB-STAFF・WPA2-PSK）",ok:!!(st.C&&st.C.ssid==="LAB-STAFF"&&st.C.st==="Run"&&wlalIn(st.d.cfg.ip,"10.30.20.")),
    h:"WLAN STAFF（ID 1・LAB-STAFF・PSK "+WLAL.psk+"）→ ポリシープロファイル PP-STAFF（VLAN 20）→ ポリシータグ PT-HQ → AP にタグ。NOTE-STAFF をつなぐ"});
  const isOk=!!(S&&(S.nads||[]).some(function(n){ return n.ip===WLAL.wmi&&n.secret===WLAL.rad; })&&["sales01","dev01"].every(function(u){ return (S.users||[]).some(function(x){ return x.name===u; }); })&&
    ["SALES","DEV"].every(function(v){ const P=(S.profiles||[]).find(function(p){ return p.vlan===v; }); return P&&(S.rules||[]).some(function(r){ return r.prof===P.name; }); }));
  L.push({t:"Phase 6　ISE（ネットワークデバイス・ユーザー・認可）",ok:isOk,
    h:"ISE の GUI：Network Devices に WLC（10.30.10.5・"+WLAL.rad+"）→ グループ SALES・DEV とユーザー sales01・dev01 → 認可プロファイル（VLAN SALES・DEV）→ Policy Sets の認可ルール"});
  const s1=wlalCli(N,"sales"), d1=wlalCli(N,"dev");
  L.push({t:"Phase 7　802.1X（LAB-CORP：SALES1 は VLAN 40、DEV1 は VLAN 50）",ok:!!(s1.C&&s1.C.ssid==="LAB-CORP"&&s1.C.st==="Run"&&wlalIn(s1.d.cfg.ip,"10.30.40.")&&d1.C&&d1.C.ssid==="LAB-CORP"&&d1.C.st==="Run"&&wlalIn(d1.d.cfg.ip,"10.30.50.")),
    h:"WLC：aaa new-model → radius server ISE → aaa group server radius ISE-GRP → aaa authentication dot1x DOT1X-ISE group ISE-GRP → WLAN CORP（ID 2・802.1X）→ PP-CORP（VLAN 20・aaa-override）を PT-HQ に"});
  const g1=wlalCli(N,"guest");
  L.push({t:"Phase 8　ゲスト（LAB-GUEST・Web 認証、インターネットだけ）",ok:!!(g1.C&&g1.C.ssid==="LAB-GUEST"&&g1.C.web==="ok"&&wlalIn(g1.d.cfg.ip,"10.30.30.")&&ping(g1.d,"198.51.100.10")&&!ping(g1.d,"10.30.100.10")),
    h:"CORE：ACL GUEST-IN を Vlan30 に。WLC：aaa authentication login WEBAUTH-LOCAL local・aaa authorization network default local・parameter-map type webauth global（virtual-ip 192.0.2.1）・user-name guest01 → WLAN GUEST（ID 3・web-auth）→ PP-GUEST（VLAN 30）"});
  L.push({t:"Phase 9　拠点の AP（AP-BR-01 を FlexConnect で）",ok:br.length>0&&br.every(function(d){ const A=R.aps[d.id]; return A&&A.joined&&A.mode==="Flex"&&A.name===d.wlal.name; }),
    h:"BR-SW：Fa0/1 をトランク（native 110・許可 110,120）。WLC：Flex プロファイル FP-BR（native-vlan-id 110・vlan-name BR-STAFF → 120）→ サイトタグ ST-BR（no local-site）→ AP にタグ、名前 AP-BR-01"});
  const nb=wlalCli(N,"branch");
  L.push({t:"Phase 9　拠点の端末（NOTE-BR が拠点の VLAN 120）",ok:!!(nb.C&&nb.C.ssid==="LAB-STAFF"&&nb.C.st==="Run"&&!nb.C.central&&wlalIn(nb.d.cfg.ip,"10.31.120.")),
    h:"ポリシープロファイル PP-BR-STAFF（VLAN BR-STAFF・no central switching・no central dhcp）→ ポリシータグ PT-BR（STAFF → PP-BR-STAFF）を AP-BR-01 に。NOTE-BR を LAB-STAFF に"});
  const r5=hq.map(function(d){ const A=R.aps[d.id]; return A&&A.joined&&A.radios["5"]?A.radios["5"]:null; });
  L.push({t:"Phase 10　電波（5 GHz のチャネルを自動（DCA）に戻す）",ok:r5.length>1&&r5.every(function(x){ return x&&x.global&&x.up; })&&r5[0].ch!==r5[1].ch,
    h:"show ap dot11 5ghz summary で 2 台とも ch36（固定）。ap name AP-HQ-01 dot11 5ghz channel global（AP-HQ-02 も）→ 別のチャネルになり、使用率が下がる"});
  const swo=W.reduce(function(n,d){ return Math.max(n,((d.wha||{}).swo||[]).length); },0);
  L.push({t:"Phase 10　切り替え試験（Active を止めても AP と端末はそのまま）",ok:!!(swo>0&&pair&&pair.act&&pair.sby&&whaHot(pair.sby)&&hq.every(function(d){ const A=R.aps[d.id]; return A&&A.joined; })&&s1.C&&s1.C.st==="Run"&&ping(s1.d,"10.30.100.10")),
    h:"redundancy force-switchover（または Active の電源オフ）→ もう 1 台が Active。AP は Registered のまま、SALES1 から SRV1 に ping → 止めた WLC を戻すと Standby Hot"});
  return L; }
function wlalChkHtml(N){ const L=wlalSteps(N); let first=true;
  return awsH3("構築ラボの進み具合",L.filter(function(x){ return x.ok; }).length+" / "+L.length)+'<ol class="wlal-chk">'+L.map(function(x){ const cur=!x.ok&&first; if(cur) first=false;
    return '<li class="'+(x.ok?"ok":cur?"cur":"")+'"><b>'+esc(x.t)+'</b>'+(cur&&x.h?'<span>'+esc(x.h)+'</span>':'')+'</li>'; }).join("")+'</ol>'; }
function wlalBanner(N){ const L=wlalSteps(N), x=L.find(function(s){ return !s.ok; });
  return x?'<div class="wlal-ban">次の手順：<b>'+esc(x.t)+'</b><br>'+esc(x.h)+'</div>':'<div class="wlal-ban ok">すべての手順が終わりました。show ap summary・show wireless client summary・show redundancy と、端末の ping で確かめます。</div>'; }
function wlalHaHtml(N,dv){ const I=whaI(dv), P=whaPair(N,dv.id), why=wlalWhy(N), c=dv.cfg.wha;
  const one=function(d){ const X=d.wha||{}, r=d.off?"電源オフ":X.role==="active"?"Active":X.role==="standby"?(whaHot(d)?"Standby Hot":"Standby（同期中）"):X.role==="recovery"?"Recovery":"単独";
    return '<b>'+esc(d.label)+'</b>（chassis '+(X.num||1)+(X.pend?"→"+X.pend+"（再起動後）":"")+'・priority '+(X.prio||1)+'）'+r; };
  let h=awsH3("冗長化（HA SSO）",P&&P.sby&&!P.sby.off&&whaHot(P.sby)?"組になっています":P&&P.act?"組（相手を待っています）":"組になっていません");
  h+='<p class="fineline" style="margin:0 0 4px">'+(P?one(P.a)+' ／ '+one(P.b):one(dv))+'</p>';
  h+='<p class="fineline" style="margin:0 0 8px">RMI：'+(c?esc(c.ifn)+'・chassis 1 '+esc(c.a1)+'・chassis 2 '+esc(c.a2):'（redun-management がありません）')+(why?'<br><span style="color:var(--warn,#b26a00)">'+esc(why)+'</span>':'')+'</p>';
  return h; }
(function(){ const p0=wlcPaneHtml; wlcPaneHtml=function(dv){ const N=App.net;
  if(whaStby(dv)){ const P=whaPair(N,dv.id), act=P&&P.act;
    return wlalHaHtml(N,dv)+'<p class="sylog-empty" style="margin:0 0 8px">この WLC は '+(dv.wha.role==="recovery"?"Recovery（RP のケーブルが切れたため、ポートを止めています）":"HA の Standby")+' です。設定は Active'+(act?"（"+esc(act.label)+"）":"")+' と同じものを持っています。コンソールは使えません（Standby console disabled）。設定と確認は Active で行います。</p>'+(wlalOn(N)&&dv.wlal?wlalChkHtml(N):""); }
  let h=p0.apply(this,arguments);
  try{ if(dv.wlal||dv.cfg.wha||(dv.wha&&dv.wha.role)) h=(dv.wlal?wlalBanner(N):"")+wlalHaHtml(N,dv)+(dv.wlal?wlalChkHtml(N):"")+h; }catch(e){ if(typeof console!=="undefined") console.error(e); }
  return h; }; })();
(function(){ const p0=sdaApplPane; sdaApplPane=function(dv){ const h=p0.apply(this,arguments); if(!(dv&&dv.wlal)) return h; try{ return h.replace('<div data-sdasec="1">','<div data-sdasec="1">'+wlalChkHtml(App.net)); }catch(e){ return h; } }; })();
/* Standby の画面で設定を変えさせない */
(function(){ const c0=wlcClick; wlcClick=function(b,dv){ if(whaStby(dv)){ toast("Standby では設定できません。Active で設定します"); return true; } return c0.apply(this,arguments); }; })();
(function(){ const c0=wlcChange; wlcChange=function(t,dv){ if(whaStby(dv)){ toast("Standby では設定できません。Active で設定します"); return true; } return c0.apply(this,arguments); }; })();
/* キャンバス：WLC の下に Active・Standby */
(function(){ const n0=notesSvg; notesSvg=function(){ let g=n0.apply(this,arguments); try{ const N=App.net; N.data.devs.forEach(function(d){ if(!isWlc(d)||!d.wha||(!d.wha.role&&!d.cfg.wha)) return;
    const r=d.off?"":d.wha.role==="active"?"Active":d.wha.role==="standby"?(whaHot(d)?"Standby Hot":"Standby（同期中）"):d.wha.role==="recovery"?"Recovery":""; if(!r) return;
    g+='<text x="'+(d.x+34)+'" y="'+(d.y-22)+'" font-size="11" fill="'+(d.wha.role==="active"?"var(--ok)":"var(--muted)")+'" style="font-weight:600">'+esc(r)+'</text>'; }); }catch(e){} return g; }; })();
(function(){ const st=document.createElement("style"); st.textContent=
  ".wlal-chk{list-style:none;margin:4px 0 6px;padding:0;display:grid;gap:4px;counter-reset:s}"+
  ".wlal-chk li{counter-increment:s;position:relative;padding:5px 8px 5px 30px;border:1px solid var(--line);border-radius:8px;font-size:12px;line-height:1.5;background:var(--surface)}"+
  ".wlal-chk li::before{content:counter(s);position:absolute;left:8px;top:5px;width:16px;height:16px;border-radius:50%;background:var(--line);color:var(--ink);font-size:10.5px;display:grid;place-items:center}"+
  ".wlal-chk li.ok{color:var(--muted)}.wlal-chk li.ok::before{content:'✓';background:var(--ok);color:#fff}"+
  ".wlal-chk li.cur{border-color:var(--accent,#2667c9);box-shadow:0 0 0 1px var(--accent,#2667c9) inset}.wlal-chk li.cur::before{background:var(--accent,#2667c9);color:#fff}"+
  ".wlal-chk li span{display:block;color:var(--muted);font-size:11.5px;margin-top:2px}.wlal-chk b{font-weight:600}"+
  ".wlal-ban{border:1px solid var(--accent,#2667c9);border-radius:8px;padding:6px 9px;margin:0 0 8px;font-size:12px;line-height:1.55;background:var(--surface)}.wlal-ban.ok{border-color:var(--ok)}";
  document.head.appendChild(st); })();

/* ---------- テンプレート（工場出荷の WLC・AP から） ---------- */
const WLAL_CORE="hostname CORE\nip routing\nno ip domain lookup\n"+
  [[10,"WLC-MGMT"],[11,"AP"],[20,"STAFF"],[30,"GUEST"],[40,"SALES"],[50,"DEV"],[100,"SERVER"]].map(function(v){ return "vlan "+v[0]+"\n name "+v[1]+"\n"; }).join("")+
  [10,11,20,30,40,50,100].map(function(v){ return "interface Vlan"+v+"\n ip address 10.30."+v+".1 255.255.255.0\n no shutdown\n"; }).join("")+
  "interface GigabitEthernet1/0/1\n description WLC1\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,40,50\n"+
  "interface GigabitEthernet1/0/2\n description WLC2\n switchport mode trunk\n switchport trunk allowed vlan 10,20,30,40,50\n"+
  "interface GigabitEthernet1/0/3\n description ACC-HQ\n switchport mode trunk\n switchport trunk allowed vlan 11\n"+
  "interface GigabitEthernet1/0/4\n description SRV1\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
  "interface GigabitEthernet1/0/5\n description ISE\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
  "interface GigabitEthernet1/0/7\n description EDGE\n no switchport\n ip address 10.30.255.1 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet1/0/8\n description BR-RTR (WAN)\n no switchport\n ip address 10.30.254.1 255.255.255.252\n no shutdown\n"+
  "ip route 0.0.0.0 0.0.0.0 10.30.255.2\nip route 10.31.0.0 255.255.0.0 10.30.254.2\n"+
  [11,20,30,40,50].map(function(v){ return "ip dhcp excluded-address 10.30."+v+".1 10.30."+v+".10\n"; }).join("")+
  "ip dhcp pool AP-POOL\n network 10.30.11.0 255.255.255.0\n default-router 10.30.11.1\n"+
  "ip dhcp pool STAFF-POOL\n network 10.30.20.0 255.255.255.0\n default-router 10.30.20.1\n dns-server 10.30.100.10\n"+
  "ip dhcp pool GUEST-POOL\n network 10.30.30.0 255.255.255.0\n default-router 10.30.30.1\n dns-server 198.51.100.10\n"+
  "ip dhcp pool SALES-POOL\n network 10.30.40.0 255.255.255.0\n default-router 10.30.40.1\n dns-server 10.30.100.10\n"+
  "ip dhcp pool DEV-POOL\n network 10.30.50.0 255.255.255.0\n default-router 10.30.50.1\n dns-server 10.30.100.10\n";
const WLAL_ACC="hostname ACC-HQ\nno ip domain lookup\nvlan 11\n name AP\ninterface GigabitEthernet1/1/1\n description CORE\n switchport mode trunk\n switchport trunk allowed vlan 11\n";
const WLAL_EDGE="hostname EDGE\nno ip domain lookup\ninterface GigabitEthernet0/0\n description CORE\n ip address 10.30.255.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description INTERNET\n ip address 198.51.100.1 255.255.255.0\n no shutdown\nip route 10.30.0.0 255.255.0.0 10.30.255.1\nip route 10.31.0.0 255.255.0.0 10.30.255.1\n";
const WLAL_BR="hostname BR-RTR\nno ip domain lookup\ninterface GigabitEthernet0/0\n description HQ (WAN)\n ip address 10.30.254.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description BR-SW\n no shutdown\n"+
  "interface GigabitEthernet0/1.110\n description BR-AP\n encapsulation dot1Q 110 native\n ip address 10.31.110.1 255.255.255.0\ninterface GigabitEthernet0/1.120\n description BR-STAFF\n encapsulation dot1Q 120\n ip address 10.31.120.1 255.255.255.0\n"+
  "ip dhcp excluded-address 10.31.110.1 10.31.110.10\nip dhcp excluded-address 10.31.120.1 10.31.120.10\nip dhcp pool BR-AP\n network 10.31.110.0 255.255.255.0\n default-router 10.31.110.1\n option 43 hex "+WLAL.opt43+"\n"+
  "ip dhcp pool BR-STAFF\n network 10.31.120.0 255.255.255.0\n default-router 10.31.120.1\n dns-server 10.30.100.10\nip route 0.0.0.0 0.0.0.0 10.30.254.1\n";
const WLAL_BSW="hostname BR-SW\nno ip domain lookup\nvlan 110\n name BR-AP\nvlan 120\n name BR-STAFF\ninterface GigabitEthernet0/1\n description BR-RTR\n switchport mode trunk\n switchport trunk native vlan 110\n switchport trunk allowed vlan 110,120\n";
function wlalLabBuild(B){ const N=B.net;
  B.dev("l3switch","core","CORE",560,40);
  B.dev("router","edge","EDGE",560,-150); B.dev("server","ext","EXT-SRV",820,-150); B.pc("ext","198.51.100.10","255.255.255.0","198.51.100.1");
  B.wlc("w1","WLC1",250,-20); B.wlc("w2","WLC2",250,140);
  B.sda("ise","ise","ISE",860,-10,"10.30.100.20","255.255.255.0","10.30.100.1");
  B.dev("server","srv","SRV1",860,120); B.pc("srv","10.30.100.10","255.255.255.0","10.30.100.1");
  B.c9200("acc","ACC-HQ",470,240);
  B.ap("ap1","AP-1",300,400); B.ap("ap2","AP-2",640,400);
  B.wifi("ns","NOTE-STAFF",210,560); B.wifi("s1","SALES1",360,580); B.wifi("d1","DEV1",590,580); B.wifi("g1","GUEST1",730,560);
  B.dev("router","br","BR-RTR",1180,40); B.dev("switch","bsw","BR-SW",1180,230); B.ap("bap","AP-3",1180,400); B.wifi("nb","NOTE-BR",1260,560);
  B.links([["core","GigabitEthernet1/0/1","w1","TenGigabitEthernet0/0/0"],["core","GigabitEthernet1/0/2","w2","TenGigabitEthernet0/0/0"],["w1","RP","w2","RP"],
    ["core","GigabitEthernet1/0/3","acc","GigabitEthernet1/1/1"],["core","GigabitEthernet1/0/4","srv","Ethernet0"],["core","GigabitEthernet1/0/5","ise","Ethernet0"],
    ["core","GigabitEthernet1/0/7","edge","GigabitEthernet0/0"],["edge","GigabitEthernet0/1","ext","Ethernet0"],["core","GigabitEthernet1/0/8","br","GigabitEthernet0/0"],
    ["acc","GigabitEthernet1/0/1","ap1","Ethernet0"],["acc","GigabitEthernet1/0/2","ap2","Ethernet0"],["br","GigabitEthernet0/1","bsw","GigabitEthernet0/1"],["bsw","FastEthernet0/1","bap","Ethernet0"]]);
  B.conf("core",WLAL_CORE); B.conf("acc",WLAL_ACC); B.conf("edge",WLAL_EDGE); B.conf("br",WLAL_BR); B.conf("bsw",WLAL_BSW);
  ["w1","w2"].forEach(function(id,i){ const d=N.dev(id); d.cfg.host="WLC"; d.sn=["FOX2734P0AB","FOX2734P0AC"][i]; });
  /* AP は工場出荷（名前は AP+MAC）。倉庫で検証したときのチャネル固定（5 GHz ch36・2.4 GHz ch1）が残っている */
  ["ap1","ap2","bap"].forEach(function(id){ const d=N.dev(id); d.ap.name=null; d.cfg.host=wlApDefName(id); d.label=wlApDefName(id); });
  ["ap1","ap2"].forEach(function(id){ const r=N.dev(id).ap.radio; r["5"].ch=36; r["24"].ch=1; });
  const S=N.dev("ise").sda.ise; S.pw=WLAL.pw;
  const mark={core:{k:"core"},w1:{k:"wlc",n:1},w2:{k:"wlc",n:2},acc:{k:"acc"},ise:{k:"ise"},srv:{k:"srv"},edge:{k:"edge"},ext:{k:"ext"},br:{k:"brr"},bsw:{k:"bsw"},
    ap1:{k:"ap",site:"hq",name:"AP-HQ-01"},ap2:{k:"ap",site:"hq",name:"AP-HQ-02"},bap:{k:"ap",site:"br",name:"AP-BR-01"},
    ns:{k:"cli",role:"staff"},s1:{k:"cli",role:"sales"},d1:{k:"cli",role:"dev"},g1:{k:"cli",role:"guest"},nb:{k:"cli",role:"branch"}};
  Object.keys(mark).forEach(function(id){ N.dev(id).wlal=mark[id]; });
  N.recompute(); }
(function(){ const T={id:"wlanlabnew",name:"無線 LAN 構築ラボ（一から・Catalyst 9800 HA SSO・ISE・Web 認証・FlexConnect・17.12）",tag:"無線 LAN",saved:true,
  desc:"工場出荷の WLC（Catalyst 9800-40 ×2）と AP から、会社の無線 LAN を実機と同じ順番で作ります：スイッチ（AP のポート・option 43）→ WLC の初期設定 → 冗長化（HA SSO）→ AP の登録 → 社員用 SSID（PSK）→ ISE → 802.1X（部署ごとの VLAN）→ ゲスト（Web 認証）→ 拠点の FlexConnect → 電波と切り替え試験。パラメーターは資料③・構築手順書・Excel と同じです。",
  build:function(B){ wlalLabBuild(B); },
  notes:[{x:1420,y:-150,text:"無線 LAN 構築ラボ（10.30.x.0/24）\nパスワード Lab#Admin2026\n\n1 スイッチ（AP のポート・option 43）\n2 WLC1・WLC2 の初期設定\n3 冗長化（HA SSO）\n4 AP の登録と名前\n5 社員用 SSID（PSK）\n6 ISE\n7 802.1X（SALES・DEV）\n8 ゲスト（Web 認証）\n9 拠点の FlexConnect\n10 電波と切り替え試験\n\n進み具合は WLC の右パネル"},
    {x:-60,y:300,text:"WLC1・WLC2 は工場出荷\n（RP ポートどうしをつないである）\nAP は工場出荷\n（5 GHz は ch36 の固定が残っている）\nCORE・EDGE・BR-RTR は設定済み"}]};
  TEMPLATES.push(T); })();
GUIDES.unshift({k:"wlanlab",t:"無線 LAN 構築ラボ（一から）",has:function(d){ return !!d.wlal; },
  h:'<ol class="steps"><li><b>Phase 1 スイッチ</b>：ACC-HQ の Gi1/0/1・1/0/2 を access VLAN 11（portfast）、CORE の AP-POOL に <code>option 43 hex f104.0a1e.0a05</code></li>'+
    '<li><b>Phase 2 WLC の初期設定</b>：WLC1（Vlan10 10.30.10.5・トランク・既定ルート・ユーザー・<code>wireless management interface Vlan10</code>）、WLC2（Vlan10 10.30.10.6）</li>'+
    '<li><b>Phase 3 冗長化</b>：2 台に <code>redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12</code> → WLC2 <code>chassis 1 renumber 2</code>、WLC1 <code>chassis 1 priority 2</code> → write memory → reload</li>'+
    '<li><b>Phase 4 AP の登録</b>：<code>show ap summary</code> → <code>ap name … name AP-HQ-01</code></li>'+
    '<li><b>Phase 5〜8</b>：WLAN・ポリシープロファイル・ポリシータグ・AP のタグ → ISE → 802.1X → ゲストの Web 認証</li>'+
    '<li><b>Phase 9〜10</b>：拠点の FlexConnect → 電波（channel global）→ 切り替え試験（<code>redundancy force-switchover</code>）</li></ol>'});
CMD_REF.push(["無線 LAN 構築ラボ（HA SSO・Web 認証）","冗長化：redun-management interface Vlan10 chassis 1 address A chassis 2 address B・chassis 1 renumber 2・chassis 1 priority 2・show chassis・show chassis rmi・show redundancy・show redundancy switchover history・redundancy force-switchover。Web 認証：parameter-map type webauth global（type webauth・virtual-ip ipv4 192.0.2.1）・user-name NAME（password 0・type network-user description … guest-user lifetime …）・WLAN の security web-auth・authentication-list・parameter-map。"]);
