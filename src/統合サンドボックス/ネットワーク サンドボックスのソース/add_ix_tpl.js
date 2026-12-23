/* =====================================================================
   Sandbox V22 GUI — NEC UNIVERGE IX2215：アイコン・パレット・コンソール・機器の画面
   お題 232（構築）：名古屋営業所に IX2215 を入れて、インターネット（PPPoE）と本社への VPN（IPsec）をつなぐ
   お題 233（障害対応：233-1〜233-5）
   本社 10.230.0.0/16（HQ-RTR は Cisco、トンネルは VTI）、名古屋営業所 192.168.232.0/24（NAGOYA-IX）
   インターネット側：ISP（BAS 203.0.113.33）、本社 198.51.100.2、INET-WEB 198.51.100.130、ISP-DNS 198.51.100.53
   ===================================================================== */
ICON.ix='<rect x="6" y="20" width="52" height="24" rx="3" class="d2"/><rect x="6" y="14" width="52" height="24" rx="3" class="d1"/>'+
  '<path class="g" d="M12 21h12M12 26h16M12 31h10"/><rect x="36" y="22" width="5" height="5" style="fill:#0f766e"/><rect x="44" y="22" width="5" height="5" style="fill:#0f766e;opacity:.6"/>';
FWTILE.ix2215="ix";
try{ const e=$("tileIx"); if(e) e.innerHTML=ICON.ix; }catch(e){}
(function(){ const i0=devIcon, k0=devKind; devIcon=function(d){ if(ixDev(d)) return "ix"; return i0(d); }; devKind=function(d){ if(ixDev(d)) return "ルーター（NEC UNIVERGE IX2215）"; return k0(d); }; })();
(function(){ const a0=addDevice; addDevice=function(type,x,y){ const d=a0.apply(this,arguments); try{ if(type==="ix2215"&&d&&ixDev(d)){ App.net.ixSave(d.id); App.net.recompute(); renderDevPane(); toast("工場出荷の設定（ポートはすべて shutdown）で置きました。コンソールで configure してから設定します"); } }catch(e){} return d; }; })();
(function(){ const s0=sess; sess=function(id){ const d=App.net.dev(id); if(d&&ixDev(d)){ let s=App.S[id]; if(s&&s instanceof IxShell) return s; s=new IxShell(App.net,id); s.onUpdate=function(){ if(App.act===id) scheduleTerm(); }; App.S[id]=s; return s; } return s0.apply(this,arguments); }; })();
(function(){ const r0=runShow; runShow=function(id,cmd){ const dv=App.net.dev(id); if(dv&&ixDev(dv)){ const s=new IxShell(App.net,id); let out=[]; try{ out=s.run(cmd)||[]; }catch(e){ out=[String(e.message)]; } return out; } return r0.apply(this,arguments); }; })();
(function(){ const p0=powerHtml; powerHtml=function(dv){ if(!ixDev(dv)) return p0.apply(this,arguments); const d2=Object.create(dv); d2.fw=null;
  let h=p0.call(this,d2).replace(/<p class="sylog-empty" style="margin-top:0">保存していない設定があります。[^<]*<\/p>/,"");
  if(!dv.off&&ixDirty(dv.cfg)) h+='<p class="sylog-empty" style="margin-top:0">保存（write memory）していない設定があります。IX は入れたコマンドがすぐ動きますが、再起動すると write memory した設定（startup-config）に戻ります。</p>';
  try{ if(!dv.off) h+=ixPaneHtml(dv); }catch(e){ if(typeof console!=="undefined") console.error(e); } return h; }; })();
function ixPaneHtml(dv){ const net=App.net, M=net.ixM(dv.id), rt=net.r(dv.id), PS=rt.ixPp||{}, V=net.view;
  const tag=function(ok,t){ return '<span class="patag'+(ok?"":" ng")+'">'+esc(t)+'</span>'; };
  let h='<div class="h3">IX2215 のようす<span>コンソールで設定（Web GUI は作っていません）</span></div><div class="tblwrap"><table class="addr patbl"><tbody>';
  IX_PORTS.forEach(function(p){ const I=M.ifs[p]||{shut:true}, e=V&&V.ifs&&V.ifs[dv.id]&&V.ifs[dv.id][p], ppOn=Object.keys(PS).some(function(n){ return PS[n].par===p; });
    h+='<tr><td><b>'+p+'</b></td><td class="mono">'+esc(I.addr||(ppOn?"（PPPoE の親）":"-"))+'</td><td>'+tag(!I.shut&&e&&e.st==="up",I.shut?"shutdown":e&&e.st==="up"?"リンク up":"リンク down")+'</td></tr>'; });
  Object.keys(PS).forEach(function(n){ const s=PS[n]; h+='<tr><td><b>'+esc(n)+'</b></td><td class="mono">'+esc(s.up?s.ip+" ⇄ "+s.peer:"-")+'</td><td>'+tag(!!s.up,s.up?"PPPoE 接続":({auth:"認証失敗",parent:"親が shutdown",shut:"shutdown",nobas:"相手が見つからない",link:"リンク down",noprof:"ppp binding なし"}[s.why]||"未接続"))+'</td></tr>'; });
  Object.keys(M.ifs).filter(function(n){ return /^Tunnel/.test(n)&&M.ifs[n].tmode; }).forEach(function(n){ const I=M.ifs[n], T=V&&V.tun?V.tun[dv.id+"|"+n]:null, up=!!(T&&T.pr&&T.peer), MP=I.ipsec?M.maps[I.ipsec]:null; h+='<tr><td><b>'+esc(n)+'</b></td><td class="mono">'+esc(MP?"相手 "+MP.peer:"ipsec policy なし")+'</td><td>'+tag(up,up?"IPsec 接続":"未接続")+'</td></tr>'; });
  h+='</tbody></table></div><p class="sylog-empty" style="margin:2px 0 0">設定は configure（グローバル コンフィグ モード）で入れると、すぐ動きます。write memory で保存します（保存しないと、再起動で消えます）。</p>';
  const lg=(rt.ixlog||[]).slice(-8).reverse(); if(lg.length) h+='<details class="box"><summary>ログ（show logging の新しいもの）<span class="mono">'+lg.length+'</span></summary><div class="in"><pre class="palog">'+esc(lg.map(function(e){ return rtxTs(e.t)+"  "+e.m; }).join("\n"))+'</pre></div></details>';
  return h; }
(function(){ const i0=inspectOpts; inspectOpts=function(dv){ if(ixDev(dv)) return [["show running-config","設定（show running-config）"],["show ip address","インタフェースのアドレス"],["show pppoe status","PPPoE"],["show ike sa","IKE の SA"],["show ipsec sa","IPsec の SA"],["show ip route","経路"],["show ip napt translation","NAPT の表"],["show logging","ログ"],["show version","バージョン"]]; return i0(dv); }; })();
/* IKE の再送：30 秒ごとにログ */
setInterval(function(){ try{ const N=App.net; if(!N) return; N.data.devs.forEach(function(dv){ if(ixDev(dv)&&!dv.off) N.ixTunTrans(dv); }); }catch(e){} },5000);

/* =====================================================================
   お題 232・233 の土台
   ===================================================================== */
const IX_PSK="Nagoya-Vpn-2026", IX_PPU="nagoya232@isp.example", IX_PPW="Pppoe-Nagoya232";
/* 名古屋営業所の IX2215 の完成形（お題 232 の解答の形）。o で障害を入れる */
function ixNagoya(o){ o=o||{};
  return ["hostname NAGOYA-IX","timezone +09 00","username admin password plain 1 Nagoya#Adm1n administrator",
    "ip route default GigaEthernet0.1","ip route 10.230.0.0/16 Tunnel0.0",
    "ip access-list sec-list permit ip src any dest any",
    "ip access-list wan-in deny ip src 10.0.0.0/8 dest any","ip access-list wan-in deny ip src 172.16.0.0/12 dest any","ip access-list wan-in deny ip src 192.168.0.0/16 dest any","ip access-list wan-in permit ip src any dest any",
    "ike proposal ike-prop encryption aes-256 hash sha2-256"+(o.noGroup?"":" group 2048-bit")+" lifetime 28800",
    "ike policy ike-pol peer 198.51.100.2 key "+(o.psk||IX_PSK)+" ike-prop","ike keepalive ike-pol 10 3",
    "ipsec autokey-proposal ipsec-prop esp-aes-256 esp-sha2-256","ipsec autokey-map ipsec-pol sec-list peer 198.51.100.2 ipsec-prop",
    "ip dhcp enable","proxy-dns ip enable","proxy-dns interface GigaEthernet0.1 priority 100",
    "ppp profile isp","  authentication myname "+IX_PPU,"  authentication password "+IX_PPU+" "+(o.ppw||IX_PPW),
    "ip dhcp profile lan","  assignable-range 192.168.232.2 192.168.232.191","  dns-server 192.168.232.1",
    "interface GigaEthernet0.0","  description WAN"].concat(o.naptParent?["  ip napt enable"]:[]).concat([o.parentShut?"  shutdown":"  no shutdown",
    "interface GigaEthernet0.1","  description ISP (PPPoE)","  encapsulation pppoe","  auto-connect","  ppp binding isp","  ip address ipcp","  ip tcp adjust-mss auto"]).concat(o.naptParent?[]:["  ip napt enable"]).concat(o.noStatic?[]:["  ip napt static GigaEthernet0.1 udp 500","  ip napt static GigaEthernet0.1 50"])
    .concat(["  ip filter wan-in 1 in","  no shutdown",
    "interface GigaEthernet2.0","  description LAN","  ip address 192.168.232.1/24"]).concat(o.noBind?[]:["  ip dhcp binding lan"]).concat(["  no shutdown",
    "interface Tunnel0.0","  description VPN to HQ-RTR","  tunnel mode ipsec","  ip unnumbered GigaEthernet2.0","  ip tcp adjust-mss auto","  ipsec policy tunnel ipsec-pol out","  no shutdown"]).join("\n"); }
function ixHq(){ return "hostname HQ-RTR\nenable secret Minato#En4ble\nusername netadmin privilege 15 secret Minato#Adm1n\nservice password-encryption\nno ip domain lookup\n"+
  "crypto isakmp policy 20\n encryption aes 256\n hash sha256\n authentication pre-share\n group 14\n lifetime 28800\ncrypto isakmp key "+IX_PSK+" address 203.0.113.34\n"+
  "crypto ipsec transform-set TS-NAGOYA esp-aes 256 esp-sha256-hmac\n mode tunnel\ncrypto ipsec profile VPN-NAGOYA\n set transform-set TS-NAGOYA\n"+
  "interface GigabitEthernet0/0\n description ISP\n ip address 198.51.100.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description HQ-LAN\n ip address 10.230.10.1 255.255.255.0\n no shutdown\n"+
  "interface Tunnel2\n description VPN to NAGOYA-IX\n ip address 172.16.232.1 255.255.255.252\n tunnel source GigabitEthernet0/0\n tunnel mode ipsec ipv4\n tunnel destination 203.0.113.34\n tunnel protection ipsec profile VPN-NAGOYA\n"+
  "ip route 0.0.0.0 0.0.0.0 198.51.100.1\nip route 192.168.232.0 255.255.255.0 Tunnel2\nline vty 0 4\n login local\n transport input ssh\n"; }
/* 土台。st：start（お題 232 のはじめ：名古屋の IX は工場出荷のまま）／fixed（232 を終えた形） */
function ixBase232(B,st,o){ o=o||{}; const N=B.net;
  B.dev("router","isp","ISP",420,-130); B.dev("server","dns","ISP-DNS",150,-270); B.linux("web","INET-WEB",690,-270,"198.51.100.130","255.255.255.192","198.51.100.129");
  B.dev("router","hq","HQ-RTR",760,20); B.linux("hqsrv","HQ-SRV",760,180,"10.230.10.10","255.255.255.0","10.230.10.1");
  B.ix("ix","NAGOYA-IX",100,20); B.dev("switch","nsw","NAGOYA-SW",100,180); B.dev("pc","pc1","NAGOYA-PC1",-20,330); B.dev("pc","pc2","NAGOYA-PC2",220,330);
  B.link("isp","GigabitEthernet0/0","dns","Ethernet0"); B.link("isp","GigabitEthernet0/1","ix","GigaEthernet0.0"); B.link("isp","GigabitEthernet0/2","hq","GigabitEthernet0/0"); B.link("isp","GigabitEthernet0/3","web","Ethernet0");
  B.link("hq","GigabitEthernet0/1","hqsrv","Ethernet0"); B.link("ix","GigaEthernet2.0","nsw","GigabitEthernet0/1"); B.link("nsw","FastEthernet0/1","pc1","Ethernet0"); B.link("nsw","FastEthernet0/2","pc2","Ethernet0");
  B.pc("dns","198.51.100.53","255.255.255.248","198.51.100.49"); B.dnsSrv("dns",[{name:"www.example.jp",ip:"198.51.100.130"},{name:"ns.isp.example",ip:"198.51.100.53"}]);
  B.conf("isp","hostname ISP\ninterface GigabitEthernet0/0\n description ISP-DNS\n ip address 198.51.100.49 255.255.255.248\n no shutdown\ninterface GigabitEthernet0/1\n description BAS (PPPoE) NAGOYA\n ip address 203.0.113.33 255.255.255.252\n no shutdown\n"+
    "interface GigabitEthernet0/2\n description HQ\n ip address 198.51.100.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/3\n description INET-WEB\n ip address 198.51.100.129 255.255.255.192\n no shutdown\n");
  const U={}; U[IX_PPU]={pw:IX_PPW,ip:"203.0.113.34",peer:"203.0.113.33",dns:"198.51.100.53"}; B.bas("isp","GigabitEthernet0/1",U);
  B.conf("hq",ixHq());
  B.lxPkgs("web",["httpd"]); B.lx("web",["echo 'www.example.jp（インターネットの Web サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("hqsrv",["httpd"]); B.lx("hqsrv",["echo 'HQ-SRV（本社の社内サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  if(st==="fixed") B.ixConf("ix",ixNagoya(o.ix),{reset:true,save:o.save!==false});
  N.recompute(); (o.lease||["pc1","pc2"]).forEach(function(h){ rtxPcLease(N,h); });
  if(o.after) o.after(N,B); N.recompute(); }
var IX_TPL=[
{id:"odai232",name:"お題 232 NEC IX2215 で営業所をつなぐ（PPPoE と本社への IPsec）",tag:"お題",
 desc:"名古屋営業所に、箱から出したばかりの NEC UNIVERGE IX2215（工場出荷の設定。ポートはすべて shutdown）を置きました。コンソールで設定して、①営業所の LAN（192.168.232.0/24・DHCP）、②プロバイダーとの PPPoE（ID と パスワードは ISP の書類）、③NAPT とフィルター（外からのなりすましを捨てる）、④本社（Cisco の HQ-RTR）への IPsec の VPN、⑤DNS（プロキシ DNS）をつなぎ、最後に write memory します。本社側（HQ-RTR）はもう設定してあり、名古屋を待っています。",saved:true,
 build:function(B){ ixBase232(B,"start"); },
 notes:odaiNote(-420,-130,["お題 232 NEC IX2215 で営業所をつなぐ","","① GigaEthernet2.0 192.168.232.1/24・DHCP","② PPPoE（GigaEthernet0.1・ppp profile）","   ID "+IX_PPU,"   パスワード "+IX_PPW,"③ NAPT・フィルター","④ 本社へ IPsec（Tunnel0.0）","   相手 198.51.100.2・事前共有鍵 "+IX_PSK,"   IKE：aes-256・sha2-256・2048-bit","   ESP：esp-aes-256・esp-sha2-256","⑤ プロキシ DNS","⑥ write memory（保存）"])}];
const IX_TS=[
["1","名古屋営業所がインターネットにも本社にもつながらない","名古屋営業所から：「けさから、インターネットも本社のサーバーも使えない」。前任者のメモ：「きのうの夜、回線の工事があったので、工事の前に WAN 側（GigaEthernet0.0 と GigaEthernet0.1）を shutdown し、工事が終わってから no shutdown した。write memory もした」。",
 function(B){ ixBase232(B,"fixed",{ix:{parentShut:true}}); },["NAGOYA-IX：show ip address GigaEthernet0.1","show pppoe status・show running-config"]],
["2","名古屋営業所から本社のサーバーに届かない（インターネットは見える）","本社の担当から：「暗号を強くするため、名古屋の IX の ike proposal を AES-256・SHA-256 で作り直してもらった。本社の HQ-RTR は前から AES-256・SHA-256・グループ 14 で待っている。そのあとから、名古屋の PC が本社の HQ-SRV（10.230.10.10）に届かない。インターネットのサイトは見える」。",
 function(B){ ixBase232(B,"fixed",{ix:{noGroup:true}}); },["NAGOYA-IX：show ike sa・show logging","show running-config（ike proposal）","HQ-RTR：show crypto isakmp policy"]],
["3","名古屋営業所から本社のサーバーに届かない（インターネットは見える）","名古屋営業所から：「本社の HQ-SRV（10.230.10.10）が開けない。インターネットは見える」。前任者のメモ：「セキュリティの点検で『外から入れる穴はふさぐように』と言われたので、GigaEthernet0.1 の ip napt static を消した。write memory もした」。",
 function(B){ ixBase232(B,"fixed",{ix:{noStatic:true}}); },["NAGOYA-IX：show ike sa・show ipsec sa","show running-config（GigaEthernet0.1）","HQ-RTR：show crypto isakmp sa"]],
["4","新しい PC がネットワークにつながらない","名古屋営業所から：「新しく入れた NAGOYA-PC2 が、インターネットにも本社にもつながらない。前からある NAGOYA-PC1 は使える」。前任者のメモ：「LAN 側の説明（description）を直すついでに、GigaEthernet2.0 の設定を入れ直した」。",
 function(B){ ixBase232(B,"fixed",{lease:["pc1"],after:function(N,B2){ B2.ixConf("ix","interface GigaEthernet2.0\n  no ip dhcp binding"); N.recompute(); rtxPcLease(N,"pc2"); }}); },["NAGOYA-PC2：ipconfig /all","NAGOYA-IX：show running-config（GigaEthernet2.0）","show ip dhcp lease"]],
["5","インターネットだけ見えない（本社は見える）","名古屋営業所から：「インターネットのサイト（www.example.jp）が開けない。名前（nslookup）は引ける。本社の HQ-SRV は開ける」。前任者のメモ：「NAPT は WAN のポートに入れるものなので、ip napt enable を GigaEthernet0.0 に入れ直した」。",
 function(B){ ixBase232(B,"fixed",{ix:{naptParent:true}}); },["NAGOYA-PC1：nslookup www.example.jp・tracert 198.51.100.130","NAGOYA-IX：show ip napt translation","show running-config（GigaEthernet0.0・0.1）"]]];
IX_TS.forEach(function(x){ const no="233-"+x[0];
  IX_TPL.push({id:"ts233_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 232（NEC IX2215 で営業所をつなぐ）を終えた形に、この申告の障害を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:[],tsLiveFn:null,build:function(B){ x[3](B); B.net.recompute(); },notes:odaiNote(-420,-130,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,IX_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,IX_TPL);
