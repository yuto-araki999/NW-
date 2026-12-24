/* =====================================================================
   Sandbox V21 GUI — ヤマハ RTX830：アイコン・パレット・コンソール・機器の画面
   お題 230（構築）：大阪営業所に RTX830 を入れて、インターネット（PPPoE）と本社への VPN（IPsec）をつなぐ
   お題 231（障害対応：231-1〜231-5）
   本社 10.230.0.0/16（HQ-RTR は Cisco、トンネルは VTI）、大阪営業所 192.168.230.0/24（OSAKA-RTX）
   インターネット側：ISP（BAS 203.0.113.29）、本社 198.51.100.2、INET-WEB 198.51.100.130、ISP-DNS 198.51.100.53
   ===================================================================== */
ICON.rtx='<rect x="6" y="20" width="52" height="24" rx="4" class="d2"/><rect x="6" y="14" width="52" height="24" rx="4" class="d1"/>'+
  '<path class="g" d="M13 22h10M13 27h14M13 32h8"/><circle cx="40" cy="26" r="2.4" style="fill:#7c3aed"/><circle cx="47" cy="26" r="2.4" style="fill:#7c3aed;opacity:.6"/>';
FWTILE.rtx830="rtx";
try{ const e=$("tileRtx"); if(e) e.innerHTML=ICON.rtx; }catch(e){}
(function(){ const i0=devIcon, k0=devKind; devIcon=function(d){ if(rtxDev(d)) return "rtx"; return i0(d); }; devKind=function(d){ if(rtxDev(d)) return "ルーター（ヤマハ RTX830）"; return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ const d=a0.apply(this,arguments); try{ if(type==="rtx830"&&d&&rtxDev(d)){ App.net.rtxSave(d.id); App.net.recompute(); renderDevPane(); toast("工場出荷の設定（LAN1 192.168.100.1/24・DHCP）で置きました。コンソールで administrator にしてから設定します"); } }catch(e){} return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id); if(d&&rtxDev(d)){ let s=App.S[id]; if(s&&s instanceof RtxShell) return s; s=new RtxShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(dv&&rtxDev(dv)){ const s=new RtxShell(App.net,id); s.pend=null; s.lv=1; let out=[]; try{ out=s.run(cmd)||[]; }catch(e){ out=[String(e.message)]; } return out; } return r0.apply(this,arguments); }; })();
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!rtxDev(dv)) return p0.apply(this,arguments); const d2=Object.create(dv); d2.fw=null;
  let h=p0.call(this,d2).replace(/<p class="sylog-empty" style="margin-top:0">保存していない設定があります。[^<]*<\/p>/,"");
  if(!dv.off&&rtxDirty(dv.cfg)) h+='<p class="sylog-empty" style="margin-top:0">保存（save）していない設定があります。RTX は入れたコマンドがすぐ動きますが、再起動すると save した設定に戻ります。</p>';
  try{ if(!dv.off) h+=rtxPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
function rtxPaneHtml(dv){ const net=App.net, M=net.rtxM(dv.id), rt=net.r(dv.id), PS=rt.ppSt||{};
  const tag=function(ok,t){ return '<span class="patag'+(ok?"":" ng")+'">'+esc(t)+'</span>'; };
  let h='<div class="h3">RTX830 のようす<span>コンソールで設定（Web GUI は作っていません）</span></div><div class="tblwrap"><table class="addr patbl"><tbody>';
  RTX_PORTS.forEach(function(p){ const Q=M.lan[p], e=net.view&&net.view.ifs&&net.view.ifs[dv.id]&&net.view.ifs[dv.id][p], ppOn=Object.keys(PS).some(function(n){ return PS[n].lan===p; });
    h+='<tr><td><b>'+p.toUpperCase()+'</b></td><td class="mono">'+esc(Q.addr||(ppOn?"（PPPoE で使用）":"-"))+'</td><td>'+tag(e&&e.st==="up",e&&e.st==="up"?"リンク up":"リンク down")+'</td></tr>'; });
  Object.keys(M.pp).forEach(function(n){ const s=PS[n]||{}; h+='<tr><td><b>'+esc(rtxPPn(n))+'</b></td><td class="mono">'+esc(s.up?s.ip+" ⇄ "+s.peer:"-")+'</td><td>'+tag(!!s.up,s.up?"PPPoE 接続":({auth:"認証失敗",disabled:"pp enable なし",nobas:"相手が見つからない",link:"リンク down",accept:"pp auth accept なし",nouse:"pppoe use なし"}[s.why]||"未接続"))+'</td></tr>'; });
  Object.keys(M.tun).forEach(function(n){ const I=net.rtxTunInfo(dv.id,n), up=!!(I&&I.pr&&I.peer), T=M.tun[n], P=M.sa[T.pol]||{}, G=M.ike[P.gw]||{}; h+='<tr><td><b>TUNNEL['+esc(n)+']</b></td><td class="mono">'+esc(G.remote?"相手 "+G.remote:"相手なし")+'</td><td>'+tag(up,up?"IPsec 接続":"未接続")+'</td></tr>'; });
  h+='</tbody></table></div><p class="sylog-empty" style="margin:2px 0 0">設定は administrator（管理ユーザー）で入れると、すぐ動きます。save で保存します（保存しないと、再起動で消えます）。</p>';
  const lg=(rt.rtxlog||[]).slice(-8).reverse(); if(lg.length) h+='<details class="box"><summary>ログ（show log の新しいもの）<span class="mono">'+lg.length+'</span></summary><div class="in"><pre class="palog">'+esc(lg.map(function(e){ return rtxTs(e.t)+": "+e.m; }).join("\n"))+'</pre></div></details>';
  return h; }
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(rtxDev(dv)) return [["show config","設定（show config）"],["show status pp 1","PPPoE（pp 1）"],["show status tunnel 1","トンネル 1"],["show ipsec sa","IPsec の SA"],["show ip route","経路"],["show nat descriptor address","NAT（IP マスカレード）"],["show log","ログ"],["show environment","起動時刻など"]]; return i0(dv); }; })();
/* PPPoE の認証失敗と IKE の再送：30 秒ごとにログ（always-on・keepalive のときの実機のふるまい） */
setInterval(function(){ try{ const N=App.net; if(!N) return; const now=Date.now(); N.data.devs.forEach(function(dv){ if(!rtxDev(dv)||dv.off) return; const rt=N.r(dv.id), PS=rt.ppSt||{}, H=rt.ppH||(rt.ppH={});
  Object.keys(PS).forEach(function(n){ const s=PS[n], h=H[n]||(H[n]={}); if(s.why==="auth"&&(!h.failAt||now-h.failAt>30000)){ h.failAt=now; h.last={s:now,e:now+1000,cause:"PPP: 認証失敗"}; N.rtxLog(dv.id,"PPPOE["+p2(+n)+"] Disconnected, cause [PPP: Authentication failed]"); } });
  N.rtxTunTrans(dv); }); }catch(e){} },5000);

/* =====================================================================
   お題 230・231 の土台
   ===================================================================== */
const RTX_PSK="Osaka-Vpn-2026", RTX_PPU="osaka230@isp.example", RTX_PPW="Pppoe-Osaka230";
const RTX_FIL=["ip filter 200000 reject 10.0.0.0/8 * * * *","ip filter 200001 reject 172.16.0.0/12 * * * *","ip filter 200002 reject 192.168.0.0/16 * * * *","ip filter 200003 reject 192.168.230.0/24 * * * *",
  "ip filter 200010 reject * 10.0.0.0/8 * * *","ip filter 200011 reject * 172.16.0.0/12 * * *","ip filter 200012 reject * 192.168.0.0/16 * * *","ip filter 200013 reject * 192.168.230.0/24 * * *",
  "ip filter 200020 reject * * udp,tcp 135 *","ip filter 200021 reject * * udp,tcp * 135","ip filter 200022 reject * * udp,tcp netbios_ns-netbios_ssn *","ip filter 200023 reject * * udp,tcp * netbios_ns-netbios_ssn","ip filter 200024 reject * * udp,tcp 445 *","ip filter 200025 reject * * udp,tcp * 445",
  "ip filter 200026 restrict * * tcpfin * www,21,nntp","ip filter 200027 restrict * * tcprst * www,21,nntp","ip filter 200030 pass * 192.168.230.0/24 icmp * *","ip filter 200031 pass * 192.168.230.0/24 established * *","ip filter 200032 pass * 192.168.230.0/24 tcp * ident",
  "ip filter 200033 pass * 192.168.230.0/24 tcp ftpdata *","ip filter 200034 pass * 192.168.230.0/24 tcp,udp domain *","ip filter 200035 pass * 192.168.230.0/24 udp domain *","ip filter 200036 pass * 192.168.230.0/24 udp * ntp","ip filter 200037 pass * 192.168.230.0/24 udp ntp *",
  "ip filter 200099 pass * * * * *","ip filter 200100 pass * 192.168.230.1 udp * 500","ip filter 200101 pass * 192.168.230.1 esp * *",
  "ip filter dynamic 200080 * * ftp","ip filter dynamic 200081 * * domain","ip filter dynamic 200082 * * www","ip filter dynamic 200083 * * smtp","ip filter dynamic 200084 * * pop3","ip filter dynamic 200085 * * submission","ip filter dynamic 200098 * * tcp","ip filter dynamic 200099 * * udp"];
/* 大阪営業所の RTX830 の完成形（お題 230 の解答の形）。o で障害を入れる */
function rtxOsaka(o){ o=o||{};
  return ["ip route default gateway pp 1"].concat(o.noTunRoute?[]:["ip route 10.230.0.0/16 gateway tunnel 1"]).concat(["ip lan1 address 192.168.230.1/24",
    "pp select 1"," description pp ISP"," pp keepalive interval 30 retry-interval=30 count=12"," pp always-on on"," pppoe use lan2"," pppoe auto disconnect off"," pp auth accept pap chap"," pp auth myname "+RTX_PPU+" "+(o.ppw||RTX_PPW),
    " ppp lcp mru on 1454"," ppp ipcp ipaddress on"," ppp ipcp msext "+(o.noMsext?"off":"on")," ppp ccp type none",
    " ip pp secure filter in 200003 200020 200021 200022 200023 200024 200025 200030 200032 200100 200101"," ip pp secure filter out 200013 200020 200021 200022 200023 200024 200025 200026 200027 200099 dynamic 200080 200081 200082 200083 200084 200085 200098 200099",
    " ip pp nat descriptor 1000"," pp enable 1","pp select none",
    "tunnel select 1"," description tunnel HQ"," ipsec tunnel 1","  ipsec sa policy 1 1 esp aes-cbc sha-hmac","  ipsec ike encryption 1 aes-cbc","  ipsec ike group 1 modp2048","  ipsec ike hash 1 sha","  ipsec ike keepalive use 1 on","  ipsec ike local address 1 192.168.230.1",
    "  ipsec ike pre-shared-key 1 text "+(o.psk||RTX_PSK),"  ipsec ike remote address 1 198.51.100.2"," ip tunnel tcp mss limit auto"," tunnel enable 1","tunnel select none"]).concat(RTX_FIL).concat(["nat descriptor type 1000 masquerade"]).concat(o.noStatic?[]:["nat descriptor masquerade static 1000 1 192.168.230.1 udp 500","nat descriptor masquerade static 1000 2 192.168.230.1 esp"])
    .concat(["ipsec auto refresh on","telnetd host lan","dhcp service server","dhcp server rfc2131 compliant except remain-silent","dhcp scope 1 192.168.230.2-192.168.230.191/24","dns host lan1","dns server pp 1","dns private address spoof on","dashboard accumulate traffic on"]).join("\n"); }
function rtxHq(){ return "hostname HQ-RTR\nenable secret Minato#En4ble\nusername netadmin privilege 15 secret Minato#Adm1n\nservice password-encryption\nno ip domain lookup\n"+
  "crypto isakmp policy 10\n encryption aes\n hash sha\n authentication pre-share\n group 14\n lifetime 28800\ncrypto isakmp key "+RTX_PSK+" address 203.0.113.30\n"+
  "crypto ipsec transform-set TS-OSAKA esp-aes esp-sha-hmac\n mode tunnel\ncrypto ipsec profile VPN-OSAKA\n set transform-set TS-OSAKA\n"+
  "interface GigabitEthernet0/0\n description ISP\n ip address 198.51.100.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description HQ-LAN\n ip address 10.230.10.1 255.255.255.0\n no shutdown\n"+
  "interface Tunnel1\n description VPN to OSAKA-RTX\n ip address 172.16.230.1 255.255.255.252\n tunnel source GigabitEthernet0/0\n tunnel mode ipsec ipv4\n tunnel destination 203.0.113.30\n tunnel protection ipsec profile VPN-OSAKA\n"+
  "ip route 0.0.0.0 0.0.0.0 198.51.100.1\nip route 192.168.230.0 255.255.255.0 Tunnel1\nline vty 0 4\n login local\n transport input ssh\n"; }
function rtxPcLease(N,h){ const r=N.dhcpRenew(h); N.recompute(); return r; }
/* 土台。st：start（お題 230 のはじめ：大阪の RTX は工場出荷のまま）／fixed（230 を終えた形） */
function rtxBase230(B,st,o){ o=o||{}; const N=B.net;
  B.dev("router","isp","ISP",420,-130); B.dev("server","dns","ISP-DNS",150,-270); B.linux("web","INET-WEB",690,-270,"198.51.100.130","255.255.255.192","198.51.100.129");
  B.dev("router","hq","HQ-RTR",760,20); B.linux("hqsrv","HQ-SRV",760,180,"10.230.10.10","255.255.255.0","10.230.10.1");
  B.rtx("rtx","OSAKA-RTX",100,20); B.dev("switch","osw","OSAKA-SW",100,180); B.dev("pc","pc1","OSAKA-PC1",-20,330); B.dev("pc","pc2","OSAKA-PC2",220,330);
  B.link("isp","GigabitEthernet0/0","dns","Ethernet0"); B.link("isp","GigabitEthernet0/1","rtx","lan2"); B.link("isp","GigabitEthernet0/2","hq","GigabitEthernet0/0"); B.link("isp","GigabitEthernet0/3","web","Ethernet0");
  B.link("hq","GigabitEthernet0/1","hqsrv","Ethernet0"); B.link("rtx","lan1","osw","GigabitEthernet0/1"); B.link("osw","FastEthernet0/1","pc1","Ethernet0"); B.link("osw","FastEthernet0/2","pc2","Ethernet0");
  B.pc("dns","198.51.100.53","255.255.255.248","198.51.100.49"); B.dnsSrv("dns",[{name:"www.example.jp",ip:"198.51.100.130"},{name:"ns.isp.example",ip:"198.51.100.53"}]);
  B.conf("isp","hostname ISP\ninterface GigabitEthernet0/0\n description ISP-DNS\n ip address 198.51.100.49 255.255.255.248\n no shutdown\ninterface GigabitEthernet0/1\n description BAS (PPPoE) OSAKA\n ip address 203.0.113.29 255.255.255.252\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description HQ\n ip address 198.51.100.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/3\n description INET-WEB\n ip address 198.51.100.129 255.255.255.192\n no shutdown\n");
  const U={}; U[RTX_PPU]={pw:RTX_PPW,ip:"203.0.113.30",peer:"203.0.113.29",dns:"198.51.100.53"}; B.bas("isp","GigabitEthernet0/1",U);
  B.conf("hq",rtxHq()+(o.hqExtra||""));
  B.lxPkgs("web",["httpd"]); B.lx("web",["echo 'www.example.jp（インターネットの Web サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("hqsrv",["httpd"]); B.lx("hqsrv",["echo 'HQ-SRV（本社の社内サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  if(st==="fixed") B.rtxConf("rtx",rtxOsaka(o.rtx),{reset:true,save:o.save!==false});
  N.recompute(); ["pc1","pc2"].forEach(function(h){ rtxPcLease(N,h); });
  if(o.after) o.after(N); N.recompute(); }
var RTX_TPL=[
{id:"odai230",name:"お題 230 ヤマハ RTX830 で営業所をつなぐ（PPPoE と本社への IPsec）",tag:"お題",
 desc:"大阪営業所に、箱から出したばかりのヤマハ RTX830（工場出荷の設定）を置きました。コンソールで設定して、①営業所の LAN（192.168.230.0/24・DHCP）、②プロバイダーとの PPPoE（ID と パスワードは ISP の書類）、③IP フィルター（ヤマハの標準の形）と IP マスカレード、④本社（Cisco の HQ-RTR）への IPsec の VPN、⑤DNS をつなぎ、最後に save します。本社側（HQ-RTR）はもう設定してあり、大阪を待っています。",saved:true,
 build:function(B){ rtxBase230(B,"start"); },
 notes:odaiNote(-420,-130,["お題 230 ヤマハ RTX830 で営業所をつなぐ","","① LAN1 192.168.230.1/24・DHCP","② PPPoE（pp select 1）","   ID "+RTX_PPU,"   パスワード "+RTX_PPW,"③ IP フィルター・IP マスカレード","④ 本社へ IPsec（tunnel select 1）","   相手 198.51.100.2・事前共有鍵 "+RTX_PSK,"   IKE：aes-cbc・sha・modp2048","   ESP：aes-cbc・sha-hmac","⑤ DNS（dns server pp 1）","⑥ save（保存）"])}];
const RTX_TS=[
["1","大阪営業所がインターネットにも本社にもつながらない","大阪営業所から：「けさから、インターネットも本社のサーバーも使えない。きのうの夕方、前任者が『プロバイダーから届いた書類のとおりに、PPPoE のパスワードを入れ直した』と言っていた」。プロバイダーの書類：ID "+RTX_PPU+"、パスワード "+RTX_PPW+"。",
 function(B){ rtxBase230(B,"fixed",{rtx:{ppw:"Pppoe-0saka230"}}); },["OSAKA-RTX：show status pp 1","show log・show config"]],
["2","大阪営業所から本社のサーバーに届かない（インターネットは見える）","本社の担当から：「年に 1 回の作業で、きのう本社と大阪の VPN の事前共有鍵を新しくした（新しい鍵 "+RTX_PSK+"）。本社の HQ-RTR は変えた。大阪の RTX も変えたと聞いている。けさから大阪の PC が本社の HQ-SRV（10.230.10.10）に届かない。インターネットのサイトは見える」。",
 function(B){ rtxBase230(B,"fixed",{rtx:{psk:"Osaka-Vpn-2025"}}); },["OSAKA-RTX：show ipsec sa・show status tunnel 1・show log","HQ-RTR：show crypto isakmp sa・show logging"]],
["3","VPN はつながっているのに、本社のサーバーに届かない","大阪営業所から：「本社の HQ-SRV（10.230.10.10）が開けない。インターネットは見える」。本社の担当：「HQ-RTR から見ると、大阪との IPsec はつながっている（show crypto session で UP-ACTIVE）」。前任者のメモ：「本社のネットワークが増えると聞いたので、OSAKA-RTX の経路を整理した」。",
 function(B){ rtxBase230(B,"fixed",{rtx:{noTunRoute:true}}); },["OSAKA-RTX：show ipsec sa・show ip route","OSAKA-PC1：tracert 10.230.10.10"]],
["4","新しい PC で Web サイトの名前が引けない","大阪営業所から：「新しく入れた OSAKA-PC2 で、www.example.jp が開けない。でも 198.51.100.130（www.example.jp の IP アドレス）を直接入れると開ける。本社の HQ-SRV も開ける」。前任者のメモ：「先週、プロバイダーの変更の案内に合わせて、PPP の設定を見直した」。",
 function(B){ rtxBase230(B,"fixed",{rtx:{noMsext:true}}); },["OSAKA-PC2：ipconfig /all・nslookup www.example.jp","OSAKA-RTX：ping www.example.jp・show status pp 1"]],
["5","停電のあとから本社とつながらない","大阪営業所から：「けさ、ビルの電気工事で停電があった。そのあとから本社の HQ-SRV に届かない。インターネットは見える」。前任者のメモ：「きのうの夕方、VPN の設定を足して、本社とつながるのを確かめてから帰った」。",
 function(B){ rtxBase230(B,"fixed",{rtx:{noStatic:true},after:function(N){ N.reloadDev("rtx"); N.dev("rtx").rtxBoot=Date.now()-(2*3600000+17*60000); }}); },["OSAKA-RTX：show environment（起動時刻）","show config・show nat descriptor address","HQ-RTR：show crypto isakmp sa"]]];
RTX_TS.forEach(function(x){ const no="231-"+x[0];
  RTX_TPL.push({id:"ts231_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 230（ヤマハ RTX830 で営業所をつなぐ）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-420,-130,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,RTX_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,RTX_TPL);
