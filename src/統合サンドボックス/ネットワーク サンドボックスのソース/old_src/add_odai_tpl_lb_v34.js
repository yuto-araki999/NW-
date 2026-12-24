/* =====================================================================
   Phase 50 お題 187〜191 のテンプレート（BIG-IP と Palo Alto）
   ===================================================================== */
/* Web サーバー（Rocky Linux＋httpd、トップページに自分の名前、/health.html） */
function lbWeb(B,id,label,x,y,ip,gw,o){ o=o||{}; B.linux(id,label,x,y,ip,"255.255.255.0",gw); B.lxPkg(id,["httpd"].concat(o.ssl?["mod_ssl"]:[]));
  B.lx(id,["echo '<h1>"+label+"</h1>' > /var/www/html/index.html","echo OK > /var/www/html/health.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent"].concat(o.ssl?["firewall-cmd --add-service=https --permanent"]:[]).concat(["firewall-cmd --reload"])); }
/* お題 187・188 の本社（CORE と利用者・Web サーバー 2 台・BIG-IP） */
function lbHq(B,no,o){ o=o||{}; const n="10."+no+".";
  B.dev("l3switch","core","CORE",420,60); B.f5("bigip","BIGIP1",720,60,"bigip1.minato.local");
  let t="hostname CORE\nno ip domain lookup\nip routing\nvlan 10\n name USERS\nvlan 20\n name SERVERS\nvlan 30\n name LB-EXT\n";
  t+="interface GigabitEthernet1/0/1\n description CL1\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n";
  t+="interface GigabitEthernet1/0/2\n description PC1\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n";
  t+="interface GigabitEthernet1/0/3\n description WEB1\n switchport mode access\n switchport access vlan 20\n spanning-tree portfast\n";
  t+="interface GigabitEthernet1/0/4\n description WEB2\n switchport mode access\n switchport access vlan 20\n spanning-tree portfast\n";
  t+="interface GigabitEthernet1/0/5\n description BIGIP1 1.1 external\n switchport mode access\n switchport access vlan 30\n spanning-tree portfast\n";
  t+="interface GigabitEthernet1/0/6\n description BIGIP1 1.2 internal\n switchport mode access\n switchport access vlan 20\n spanning-tree portfast\n";
  t+="interface Vlan10\n ip address "+n+"10.1 255.255.255.0\n no shutdown\ninterface Vlan20\n ip address "+n+"20.1 255.255.255.0\n no shutdown\ninterface Vlan30\n ip address "+n+"30.1 255.255.255.0\n no shutdown\n";
  t+=(o.coreExtra||"");
  B.conf("core",t);
  B.linux("cl1","CL1",120,-40,n+"10.21","255.255.255.0",n+"10.1"); B.dev("pc","pc1","PC1",120,120); B.pc("pc1",n+"10.22","255.255.255.0",n+"10.1");
  lbWeb(B,"web1","WEB1",300,300,n+"20.11",n+"20.1",o); lbWeb(B,"web2","WEB2",560,300,n+"20.12",n+"20.1",o);
  B.link("core","GigabitEthernet1/0/1","cl1","Ethernet0"); B.link("core","GigabitEthernet1/0/2","pc1","Ethernet0");
  B.link("core","GigabitEthernet1/0/3","web1","Ethernet0"); B.link("core","GigabitEthernet1/0/4","web2","Ethernet0");
  B.link("core","GigabitEthernet1/0/5","bigip","1.1"); B.link("core","GigabitEthernet1/0/6","bigip","1.2");
  B.lx("cl1",["echo '"+n+"30.100 www.minato.local www' >> /etc/hosts"]);
  B.net.recompute(); return {n:n}; }
/* tmsh を流す（完成している部分を作るとき） */
function lbTmsh(B,id,lines){ const sh={net:B.net,id:id,tm:true,tmCtx:""}; lines.forEach(function(l){ const out=f5Tmsh(sh,l); if(out&&out.length&&!/^Saving/.test(out[0])&&typeof console!=="undefined") console.warn("tpl tmsh",l,out); }); f5Save(B.net.dev(id)); B.net.recompute(); }
function lbBase187(n){ return ["create net vlan external interfaces add { 1.1 { untagged } }","create net vlan internal interfaces add { 1.2 { untagged } }",
  "create net self 10."+n+".30.5 address 10."+n+".30.5/24 vlan external allow-service none","create net self 10."+n+".20.5 address 10."+n+".20.5/24 vlan internal allow-service default",
  "create net route default network default gw 10."+n+".30.1"]; }
function lbLtm187(n){ return ["create ltm monitor http mon_web defaults-from http send \"GET /health.html HTTP/1.1\\r\\nHost: www.minato.local\\r\\nConnection: close\\r\\n\\r\\n\" recv \"200 OK\"",
  "create ltm pool pool_web members add { 10."+n+".20.11:80 10."+n+".20.12:80 } monitor mon_web",
  "create ltm virtual vs_web destination 10."+n+".30.100:80 ip-protocol tcp profiles add { http } pool pool_web source-address-translation { type automap }"]; }

/* ---------- お題 188 の土台＝お題 187 の完成形 ---------- */
function lbHq188(B){ lbHq(B,188); lbTmsh(B,"bigip",lbBase187(188).concat(lbLtm187(188)).concat(["save sys config"])); }

/* ---------- Palo Alto（お題 189・190・191）：インターネット側の ISP-RTR・SW-INET・EXT-WEB（・EXT-CL）、社内の SW-TRUST・CL1・PC1 ---------- */
function paEdge(B,no,o){ o=o||{}; const n="10."+no+".";
  B.pan("pa","PA1",420,60,"PA1"); B.dev("router","isp","ISP-RTR",680,60); B.dev("switch","swi","SW-INET",900,60);
  B.conf("isp","hostname ISP-RTR\nno ip domain lookup\ninterface GigabitEthernet0/0\n description PA1 untrust\n ip address 203.0.113.1 255.255.255.240\n no shutdown\ninterface GigabitEthernet0/1\n description INTERNET\n ip address 198.51.100.1 255.255.255.0\n no shutdown\n");
  B.conf("swi","hostname SW-INET\nno ip domain lookup\n");
  B.linux("extweb","EXT-WEB",1080,-40,"198.51.100.10","255.255.255.0","198.51.100.1"); B.lxPkg("extweb",["httpd"]);
  B.lx("extweb",["echo '<h1>EXT-WEB (internet)</h1>' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.link("pa","ethernet1/1","isp","GigabitEthernet0/0"); B.link("isp","GigabitEthernet0/1","swi","GigabitEthernet0/1"); B.link("swi","FastEthernet0/1","extweb","Ethernet0");
  if(o.extcl){ B.linux("extcl","EXT-CL",1080,170,"198.51.100.50","255.255.255.0","198.51.100.1"); B.link("swi","FastEthernet0/2","extcl","Ethernet0"); }
  B.dev("switch","sw","SW-TRUST",160,60); B.conf("sw","hostname SW-TRUST\nno ip domain lookup\n");
  B.link("pa","ethernet1/2","sw","GigabitEthernet0/1"); B.linux("cl1","CL1",-40,-40,n+"10.21","255.255.255.0",n+"10.1"); B.dev("pc","pc1","PC1",-40,160); B.pc("pc1",n+"10.22","255.255.255.0",n+"10.1");
  B.link("sw","FastEthernet0/1","cl1","Ethernet0"); B.link("sw","FastEthernet0/2","pc1","Ethernet0");
  B.net.recompute(); return {n:n}; }
/* 設定モードの行を流してコミット */
function paCli(B,id,lines,commit){ const sh={net:B.net,id:id}; lines.forEach(function(l){ const T=panTok(l), w0=panW(T[0]); const out=w0==="set"?panSet(sh,T.slice(1)):w0==="delete"?panDelete(sh,T.slice(1)):w0==="move"?panMove(sh,T.slice(1)):null; if(out&&out.length&&typeof console!=="undefined") console.warn("tpl pan",l,out); });
  if(commit!==false){ const r=B.net.panCommit(B.net.dev(id)); if(!r.ok&&typeof console!=="undefined") console.warn("tpl commit",r.err); } B.net.recompute(); }
function paBase189(n){ return ["set network profiles interface-management-profile allow-ping ping yes",
  "set network interface ethernet ethernet1/1 layer3 ip 203.0.113.2/28",
  "set network interface ethernet ethernet1/2 layer3 ip 10."+n+".10.1/24","set network interface ethernet ethernet1/2 layer3 interface-management-profile allow-ping",
  "set zone untrust network layer3 ethernet1/1","set zone trust network layer3 ethernet1/2","set network virtual-router default interface [ ethernet1/1 ethernet1/2 ]",
  "set network virtual-router default routing-table ip static-route default-route destination 0.0.0.0/0 nexthop ip-address 203.0.113.1",
  "set rulebase security rules allow-out from trust to untrust source 10."+n+".10.0/24 destination any application [ web-browsing ssl dns ping ] service application-default action allow",
  "set rulebase nat rules snat-out from trust to untrust source 10."+n+".10.0/24 destination any service any source-translation dynamic-ip-and-port interface-address interface ethernet1/1"]; }
/* お題 190：DMZ（ethernet1/3）と DMZ-WEB */
function paDmz(B,no,x,y){ const n="10."+no+"."; B.linux("dmzweb","DMZ-WEB",x||420,y||300,n+"20.10","255.255.255.0",n+"20.1"); B.lxPkg("dmzweb",["httpd"]);
  B.lx("dmzweb",["echo '<h1>DMZ-WEB www.minato.example</h1>' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.link("pa","ethernet1/3","dmzweb","Ethernet0"); B.net.recompute(); }
/* お題 191：DMZ の BIG-IP 2 台（冗長化）とサーバーのスイッチ */
function lbHa191(B){ const n="10.191.";
  B.dev("switch","swd","SW-DMZ",420,260); B.conf("swd","hostname SW-DMZ\nno ip domain lookup\n"); B.link("pa","ethernet1/3","swd","GigabitEthernet0/1");
  B.f5("bigip1","BIGIP1",260,420,"bigip1.minato.local"); B.f5("bigip2","BIGIP2",580,420,"bigip2.minato.local");
  B.link("swd","FastEthernet0/1","bigip1","1.1"); B.link("swd","FastEthernet0/2","bigip2","1.1"); B.link("bigip1","1.3","bigip2","1.3");
  B.dev("switch","sws","SW-SRV",420,580); B.conf("sws","hostname SW-SRV\nno ip domain lookup\n"); B.link("sws","FastEthernet0/1","bigip1","1.2"); B.link("sws","FastEthernet0/2","bigip2","1.2");
  lbWeb(B,"web1","WEB1",260,720,n+"30.21",n+"30.1"); lbWeb(B,"web2","WEB2",580,720,n+"30.22",n+"30.1");
  B.link("sws","FastEthernet0/3","web1","Ethernet0"); B.link("sws","FastEthernet0/4","web2","Ethernet0"); B.net.recompute(); }
function paDmzIf(n){ return ["set network interface ethernet ethernet1/3 layer3 ip 10."+n+".20.1/24","set network interface ethernet ethernet1/3 layer3 interface-management-profile allow-ping","set zone dmz network layer3 ethernet1/3","set network virtual-router default interface ethernet1/3"]; }

var ODAI_TPL_LB=[
{id:"odai187",name:"お題 187 BIG-IP の基本（配置のみ）",tag:"お題",desc:"お題集のお題 187 の構成です。CORE（Catalyst 9300、VLAN 10 利用者・20 サーバー・30 BIG-IP の外側）、Web サーバー WEB1・WEB2（httpd）、利用者の CL1（Linux）と PC1、BIG-IP（何も設定していない）。BIG-IP に VLAN・Self IP・プール・ヘルスモニター・仮想サーバーを作り、www（10.187.30.100）への HTTP を 2 台に振り分けます。",saved:true,
  build:function(B){ lbHq(B,187); },
  notes:odaiNote(-330,40,["お題 187 BIG-IP の基本","","① VLAN external（1.1）・internal（1.2）","   Self IP 10.187.30.5／10.187.20.5、デフォルトルート → 10.187.30.1","② モニター mon_web（GET /health.html、200 OK）","③ プール pool_web：WEB1・WEB2 の 80 番","④ 仮想サーバー vs_web：10.187.30.100:80、HTTP、SNAT Auto Map","⑤ CL1 から curl http://www.minato.local/ を何度か → WEB1・WEB2 に交互"])},
{id:"odai188",name:"お題 188 HTTPS とパーシステンス（配置のみ）",tag:"お題",desc:"お題集のお題 188 の構成です。お題 187 の完成形（vs_web で HTTP を WEB1・WEB2 に振り分け済み）。BIG-IP で HTTPS を終端し（SSL オフロード）、HTTP は HTTPS に転送、同じ利用者は同じサーバーに（Cookie パーシステンス）、サーバーのログに利用者のアドレス（X-Forwarded-For）を残します。",saved:true,
  build:function(B){ lbHq188(B); },
  notes:odaiNote(-330,40,["お題 188 HTTPS とパーシステンス","","① 証明書と鍵 www（自己署名、CN www.minato.local）","② Client SSL プロファイル cs_www、HTTP プロファイル http_xff（XFF）","③ vs_web_https：10.188.30.100:443、Cookie パーシステンス","④ vs_web（80）に iRule _sys_https_redirect","⑤ WEB1・WEB2 の httpd の LogFormat を %{X-Forwarded-For}i に","⑥ CL1：curl -k -i https://www.minato.local/ → Set-Cookie、-b で同じサーバー"])},
{id:"odai189",name:"お題 189 Palo Alto の基本（配置のみ）",tag:"お題",desc:"お題集のお題 189 の構成です。PA1（PA-VM、何も設定していない）、インターネット側の ISP-RTR・SW-INET・EXT-WEB（198.51.100.10）、社内のスイッチ SW-TRUST と CL1・PC1（10.189.10.0/24）。インターフェース・ゾーン・仮想ルーター・セキュリティポリシー・送信元 NAT を設定して、社内から Web を見られるようにします。",saved:true,
  build:function(B){ paEdge(B,189); },
  notes:odaiNote(-330,40,["お題 189 Palo Alto の基本","","① ethernet1/1 untrust 203.0.113.2/28、ethernet1/2 trust 10.189.10.1/24","   仮想ルーター default、デフォルトルート → 203.0.113.1","② 管理プロファイル allow-ping を ethernet1/2 に","③ セキュリティ allow-out：trust → untrust","   web-browsing・ssl・dns・ping（application-default）","④ NAT snat-out：ethernet1/1 のアドレスに変換","⑤ Commit → CL1 から curl http://198.51.100.10/、show log traffic"])},
{id:"odai190",name:"お題 190 Palo Alto で DMZ を公開（配置のみ）",tag:"お題",desc:"お題集のお題 190 の構成です。お題 189 の完成形（社内からインターネットへ出られる）に、DMZ の Web サーバー DMZ-WEB（10.190.20.10、ethernet1/3 につないだだけ）と、インターネットの利用者 EXT-CL（198.51.100.50）を足しました。203.0.113.10 で DMZ-WEB を公開し、DMZ から社内へは行かせません。",saved:true,
  build:function(B){ paEdge(B,190,{extcl:true}); paDmz(B,190); paCli(B,"pa",paBase189(190)); },
  notes:odaiNote(-330,40,["お題 190 Palo Alto で DMZ を公開","","① ethernet1/3 dmz 10.190.20.1/24（allow-ping）","② アドレス web-public 203.0.113.10・web-dmz 10.190.20.10","③ NAT dnat-web：untrust → untrust、web-public の HTTP → web-dmz","④ セキュリティ allow-web-in：untrust → dmz、宛先 web-public、web-browsing","   allow-admin-ssh：trust → dmz、ssh、deny-dmz-to-trust：dmz → trust 拒否","⑤ Commit → EXT-CL から curl http://203.0.113.10/","   NAT の to は変換前（untrust）、ポリシーの宛先は変換前のアドレス"])},
{id:"odai191",name:"お題 191 BIG-IP の冗長化と Palo Alto（配置のみ）",tag:"お題",desc:"お題集のお題 191 の構成です。インターネットの出口 PA1（社内⇔インターネットは設定済み、DMZ の ethernet1/3 も設定済み）、DMZ に BIG-IP 2 台（BIGIP1・BIGIP2、つないだだけ。1.3 同士が HA 用）、サーバーのスイッチ SW-SRV と WEB1・WEB2（ゲートウェイは BIG-IP の Floating Self IP 10.191.30.1）。BIG-IP を Active-Standby にして、インターネットから 203.0.113.12 で Web を公開します。",saved:true,
  build:function(B){ paEdge(B,191,{extcl:true}); lbHa191(B); paCli(B,"pa",paBase189(191).concat(paDmzIf(191))); },
  notes:odaiNote(-330,40,["お題 191 BIG-IP の冗長化と Palo Alto","","① BIGIP1・2：VLAN external（1.1）・internal（1.2）・ha（1.3）と Self IP","② ConfigSync・Failover は ha の Self IP、BIGIP1 で信頼を追加","   デバイスグループ dg_web（Sync-Failover）→ 同期","③ BIGIP1：Floating Self IP 10.191.30.1、プールと vs_web 10.191.20.100:80","   → dg_web に同期","④ PA1：NAT 203.0.113.12 → 10.191.20.100、セキュリティ allow-vip-in","⑤ EXT-CL から curl http://203.0.113.12/、BIGIP1 を Standby にしても見える"])}
];
TEMPLATES.push.apply(TEMPLATES,ODAI_TPL_LB);
