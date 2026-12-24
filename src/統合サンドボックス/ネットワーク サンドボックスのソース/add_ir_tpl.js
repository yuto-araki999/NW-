/* =====================================================================
   Sandbox V20 — お題 227・228「セキュリティ事故の一次対応」
   227 事故にそなえる準備（ログ・時刻・NetFlow・ログインの記録・設定変更の記録・隔離 VLAN・控え）をして、
       訓練（PC3 の不審な外向き通信）で一次対応（見つける → 端末の特定 → 隔離・遮断 → 証拠を残す → 第一報）をする
   228 事故の一次対応（障害対応の形：228-1〜228-5）
   みなと商事 本社：10.228.0.0/16（VLAN 10 利用者・20 サーバー・99 管理・999 隔離）、インターネット側 192.0.2.0/30
   ===================================================================== */
const IR_EN="Minato#En4ble", IR_ADM="Minato#Adm1n";
const IR_C2="198.51.100.66";
function irCommon(host,o){ o=o||{}; return "hostname "+host+"\nenable secret "+IR_EN+"\nusername netadmin privilege 15 secret "+IR_ADM+"\n"+(o.legacy?"username admin privilege 15 password admin123\n":"")+
  "service password-encryption\nno ip domain lookup\nip domain name minato.local\ncrypto key generate rsa modulus 2048\nip ssh version 2\n"; }
/* 準備（お題 227 の解答の形）：時刻・ログ・ログインの記録・設定変更の記録 */
function irPrep(o){ o=o||{}; return "clock timezone JST 9 0\nservice timestamps log datetime msec localtime show-timezone\nlogging buffered 64000 informational\nlogging host 10.228.99.10\nlogging trap informational\n"+
  "ntp server 10.228.99.10\nlogin on-failure log\nlogin on-success log\n"+(o.noBlk?"":"login block-for 120 attempts 5 within 60\nlogin quiet-mode access-class VTY-MGMT\n")+
  "archive\n log config\n  logging enable\n  notify syslog contenttype plaintext\n  hidekeys\n"; }
function irVty(ac){ return "ip access-list standard VTY-MGMT\n permit 10.228.99.0 0.0.0.255\nline vty 0 4\n"+(ac?" access-class VTY-MGMT in\n":"")+" exec-timeout 10 0\n login local\n transport input ssh\n"; }
function irEdge(st,o){ o=o||{}; const F=st==="fixed";
  return irCommon("EDGE-RTR",o)+
  "interface GigabitEthernet0/0\n description ISP\n ip address 192.0.2.2 255.255.255.252\n ip nat outside\n no shutdown\ninterface GigabitEthernet0/1\n description CORE-SW\n ip address 10.228.255.1 255.255.255.252\n ip nat inside\n ip access-group OUT-FILTER in\n no shutdown\n"+
  "ip access-list standard NAT-IN\n permit 10.228.0.0 0.0.255.255\nip nat inside source list NAT-IN interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 192.0.2.1\nip route 10.228.0.0 255.255.0.0 10.228.255.2\n"+
  "ip access-list extended OUT-FILTER\n remark egress policy: web, DNS and ping only\n permit tcp 10.228.0.0 0.0.255.255 any eq www\n permit tcp 10.228.0.0 0.0.255.255 any eq 443\n permit udp 10.228.0.0 0.0.255.255 any eq domain\n permit icmp 10.228.0.0 0.0.255.255 any\n permit ip 10.228.99.0 0.0.0.255 host 10.228.255.1\n"+(F?" deny ip any any log\n":" deny ip any any\n")+
  (F?irPrep(o):"")+irVty(F&&!o.noAc); }
function irCore(st){ const F=st==="fixed";
  return irCommon("CORE-SW")+"ip routing\nvlan 10\n name USER\nvlan 20\n name SERVER\nvlan 99\n name MGMT\n"+
  "interface GigabitEthernet1/0/1\n description EDGE-RTR\n no switchport\n ip address 10.228.255.2 255.255.255.252\n no shutdown\n"+
  "interface GigabitEthernet1/0/2\n description ACC-SW1\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 10,99\ninterface GigabitEthernet1/0/3\n description ACC-SW2\n switchport trunk encapsulation dot1q\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n"+
  "interface GigabitEthernet1/0/5\n description SRV\n switchport mode access\n switchport access vlan 20\ninterface GigabitEthernet1/0/6\n description MON\n switchport mode access\n switchport access vlan 99\ninterface GigabitEthernet1/0/7\n description ADMIN-PC\n switchport mode access\n switchport access vlan 99\n"+
  "interface Vlan10\n ip address 10.228.10.1 255.255.255.0\n"+(F?" ip flow ingress\n":"")+" no shutdown\ninterface Vlan20\n ip address 10.228.20.1 255.255.255.0\n ip access-group SRV-PROTECT out\n no shutdown\ninterface Vlan99\n ip address 10.228.99.1 255.255.255.0\n no shutdown\n"+
  "ip route 0.0.0.0 0.0.0.0 10.228.255.1\nip dhcp excluded-address 10.228.10.1 10.228.10.99\nip dhcp pool USER\n network 10.228.10.0 255.255.255.0\n default-router 10.228.10.1\n"+
  "ip access-list extended SRV-PROTECT\n permit tcp 10.228.0.0 0.0.255.255 host 10.228.20.10 eq www\n permit tcp 10.228.0.0 0.0.255.255 host 10.228.20.10 eq 443\n permit tcp 10.228.99.0 0.0.0.255 host 10.228.20.10 eq 22\n permit icmp 10.228.0.0 0.0.255.255 host 10.228.20.10\n"+(F?" deny ip any any log\n":" deny ip any any\n")+
  (F?"ip flow-export source Vlan99\nip flow-export version 9\nip flow-export destination 10.228.99.10 9995\n"+irPrep():"")+irVty(F); }
function irAcc(n,st){ const F=st==="fixed", h="ACC-SW"+n, P=n===1?[["1","PC1"],["2","PC2"],["3","PC3"]]:[["1","PC4"],["2","PC5"]];
  return irCommon(h)+"vlan 10\n name USER\nvlan 99\n name MGMT\n"+(F?"vlan 999\n name QUARANTINE\n":"")+
  P.map(function(p){ return "interface FastEthernet0/"+p[0]+"\n description "+p[1]+"\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n spanning-tree bpduguard enable\n"; }).join("")+
  "interface GigabitEthernet0/1\n description CORE-SW\n switchport mode trunk\n switchport trunk allowed vlan 10,99\n switchport nonegotiate\ninterface Vlan99\n ip address 10.228.99."+(10+n)+" 255.255.255.0\n no shutdown\nip default-gateway 10.228.99.1\n"+
  (F?irPrep():"")+irVty(F); }
/* 土台。st：vendor（お題 227 のはじめ。ログと記録の準備なし）／fixed（227 を終えた形）。o.c2：PC3 が C2 にビーコン（227 の訓練・228-5） */
function irBase228(B,st,o){ o=o||{}; const N=B.net;
  B.dev("router","isp","ISP",420,-120); B.linux("web","INET-WEB",180,-120,"198.51.100.10","255.255.255.192","198.51.100.1"); B.linux("c2","INET-SRV",660,-120,IR_C2,"255.255.255.192","198.51.100.65"); B.linux("atk","INET-PC",900,-120,"203.0.113.50","255.255.255.0","203.0.113.1");
  B.dev("router","edge","EDGE-RTR",420,20); B.dev("l3switch","core","CORE-SW",420,170); B.dev("switch","acc1","ACC-SW1",180,320); B.dev("switch","acc2","ACC-SW2",660,320);
  B.linux("srv","SRV",900,170,"10.228.20.10","255.255.255.0","10.228.20.1"); B.linux("mon","MON",-60,170,"10.228.99.10","255.255.255.0","10.228.99.1"); B.dev("pc","adm","ADMIN-PC",-60,320);
  [["pc1","PC1",40],["pc2","PC2",180],["pc3","PC3",320]].forEach(function(p){ B.dev("pc",p[0],p[1],p[2],470); }); [["pc4","PC4",580],["pc5","PC5",740]].forEach(function(p){ B.dev("pc",p[0],p[1],p[2],470); });
  B.link("isp","GigabitEthernet0/0","edge","GigabitEthernet0/0"); B.link("isp","GigabitEthernet0/1","web","Ethernet0"); B.link("isp","GigabitEthernet0/2","atk","Ethernet0");
  B.link("edge","GigabitEthernet0/1","core","GigabitEthernet1/0/1"); B.link("core","GigabitEthernet1/0/2","acc1","GigabitEthernet0/1"); B.link("core","GigabitEthernet1/0/3","acc2","GigabitEthernet0/1");
  B.link("core","GigabitEthernet1/0/5","srv","Ethernet0"); B.link("core","GigabitEthernet1/0/6","mon","Ethernet0"); B.link("core","GigabitEthernet1/0/7","adm","Ethernet0");
  B.link("acc1","FastEthernet0/1","pc1","Ethernet0"); B.link("acc1","FastEthernet0/2","pc2","Ethernet0");
  if(o.pc3at==="acc2") B.link("acc2","FastEthernet0/4","pc3","Ethernet0"); else B.link("acc1","FastEthernet0/3","pc3","Ethernet0");
  B.link("acc2","FastEthernet0/1","pc4","Ethernet0"); B.link("acc2","FastEthernet0/2","pc5","Ethernet0");
  /* INET-WEB は 198.51.100.0/26（ISP の Gi0/1）、INET-SRV は 198.51.100.64/26（ISP の Gi0/3） */
  B.link("isp","GigabitEthernet0/3","c2","Ethernet0");
  B.pc("adm","10.228.99.50","255.255.255.0","10.228.99.1");
  [["pc1",11],["pc2",12],["pc3",13],["pc4",14],["pc5",15]].forEach(function(p){ if(o.dhcp&&o.dhcp.indexOf(p[0])>=0) return; B.pc(p[0],"10.228.10."+p[1],"255.255.255.0","10.228.10.1"); });
  B.conf("isp","hostname ISP\ninterface GigabitEthernet0/0\n ip address 192.0.2.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n ip address 198.51.100.1 255.255.255.192\n no shutdown\ninterface GigabitEthernet0/2\n ip address 203.0.113.1 255.255.255.0\n no shutdown\ninterface GigabitEthernet0/3\n ip address 198.51.100.65 255.255.255.192\n no shutdown\n");
  B.conf("edge",irEdge(st,o.edge)+(o.edgeExtra||"")); B.conf("core",irCore(st)); B.conf("acc1",irAcc(1,st)+(o.acc1Extra||"")); B.conf("acc2",irAcc(2,st)+(o.acc2Extra||""));
  B.lxPkgs("web",["httpd"]); B.lx("web",["echo 'INET-WEB（ふつうの Web サイト）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("c2",["httpd","mod_ssl"]); B.lx("c2",["echo 'It works' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=https --permanent","firewall-cmd --reload"]);
  B.lxPkgs("srv",["httpd"]); B.lx("srv",["echo 'SRV（社内の Web サーバー）' > /var/www/html/index.html","systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  B.lxPkgs("mon",["httpd","nfdump"]);
  B.lx("mon",["mkdir -p /var/log/network","cat > /etc/rsyslog.d/network.conf <<'EOF'","module(load=\"imudp\")","input(type=\"imudp\" port=\"514\")",
    "if $fromhost-ip == '10.228.255.1' then /var/log/network/edge-rtr.log","& stop","if $fromhost-ip == '10.228.99.1' or $fromhost-ip == '10.228.255.2' then /var/log/network/core-sw.log","& stop",
    "if $fromhost-ip == '10.228.99.11' then /var/log/network/acc-sw1.log","& stop","if $fromhost-ip == '10.228.99.12' then /var/log/network/acc-sw2.log","& stop","EOF",
    "cat > /etc/chrony.conf <<'EOF'","local stratum 8","allow 10.228.0.0/16","driftfile /var/lib/chrony/drift","EOF",
    "echo 'MON（監視サーバー）' > /var/www/html/index.html","systemctl enable --now httpd","systemctl restart chronyd","systemctl restart rsyslog","systemctl enable --now nfcapd",
    "firewall-cmd --add-port=514/udp --permanent","firewall-cmd --add-port=9995/udp --permanent","firewall-cmd --add-service=ntp --permanent","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]);
  if(o.rogue){ B.dev("router","rogue","WLAN-RTR",900,470); B.link("acc2","FastEthernet0/5","rogue","GigabitEthernet0/0");
    B.conf("rogue","hostname WLAN-RTR\ninterface GigabitEthernet0/0\n ip address 192.168.1.1 255.255.255.0\n no shutdown\nip dhcp excluded-address 192.168.1.1 192.168.1.9\nip dhcp pool HOME\n network 192.168.1.0 255.255.255.0\n default-router 192.168.1.1\n dns-server 192.168.1.1\n"); }
  if(o.c2!==false) N.irAdd("pc3",{k:"beacon",dst:IR_C2,ports:[443,4444],every:60,first:4});
  if(o.dhcp){ N.recompute(); o.dhcp.forEach(function(id){ N.dev(id).cfg.dhcp={on:true}; }); }
  N.recompute(); N.recompute(); }
/* 過去の時刻で起きたことにする（ログの時刻を、申告の「◯分前から」に合わせる） */
function irPast(msAgo,fn){ const r=Date.now, T=r.call(Date)-msAgo; Date.now=function(){ return T; }; try{ return fn(); } finally{ Date.now=r; } }
/* ほかのチャットと同じ形の控え（flash:baseline.cfg）を置く：228 を終えた日の設定 */
function irBaseline(N,ids){ ids.forEach(function(id){ const dv=N.dev(id), F=rvFlash(dv); F["baseline.cfg"]={text:runningConfig(N,dv,dv.cfg,false).join("\n")+"\n",t:Date.now()-6*86400000}; }); }

const IR_TPL=[
{id:"odai228",name:"お題 228 セキュリティ事故の一次対応（準備と訓練）",tag:"お題",
 desc:"本社のネットワーク（EDGE-RTR・CORE-SW・ACC-SW1・ACC-SW2）に、事故にそなえる準備を入れます：時刻（NTP）、ログを監視サーバー（MON）に集める、ログインの成功と失敗の記録、設定変更の記録（archive log config）、外向きの ACL の拒否を記録（log）、NetFlow、隔離用の VLAN 999、設定の控え。準備ができたら訓練：MON に見えてきた不審な通信から、端末を特定して隔離し、外への通信を止め、証拠を残して第一報を書きます。",saved:true,
 build:function(B){ irBase228(B,"vendor"); },
 notes:odaiNote(-420,-120,["お題 228 セキュリティ事故の一次対応","準備と訓練","","① 時刻とログ（NTP・logging host）","② ログインと設定変更の記録","③ ACL の拒否に log・NetFlow","④ 隔離 VLAN 999・控え（baseline.cfg）","⑤ 訓練：MON のログから端末を特定","   ARP → MAC → スイッチのポート","⑥ 隔離・遮断・証拠・第一報"])}];
const IR_TS=[
["1","EDGE-RTR へのログイン失敗が止まらない","監視の担当から：「15 分ほど前から、EDGE-RTR の %SEC_LOGIN-4-LOGIN_FAILED が 1 分に 10 件くらい MON に届いている。ユーザー名は admin や root。いまも続いている」。EDGE-RTR は先月入れ替えたばかりで、お題 228 の準備のうち、vty の接続元の制限とログイン失敗のブロックだけ、まだ入れていない。",
 function(B){ irBase228(B,"fixed",{c2:false,edge:{noAc:true,noBlk:true}}); B.net.irAdd("atk",{k:"brute",dst:"192.0.2.2",port:22,every:6,users:["admin","root","cisco","admin","test","netadmin"],first:2}); },
 ["ログイン失敗が止まらない","","MON：tail /var/log/network/edge-rtr.log","EDGE-RTR：show logging | include LOGIN","（だれが・どこから・成功は？）","→ vty の access-class・login block-for"],[],
 function(N){ const a=N.dev("atk").ir[0]; for(let i=0;i<90;i++) irPast((15*60-i*10)*1000,function(){ N.irRun("atk",a); }); }],
["2","サーバーへの通信の拒否ログが急に増えた","監視の担当から：「10 分ほど前から、CORE-SW の %SEC-6-IPACCESSLOGP（list SRV-PROTECT denied）が急に増えた。あて先はサーバーの VLAN（10.228.20.0/24）のいろいろなアドレスとポート。いまも続いている」。利用者からの問い合わせはない。",
 function(B){ irBase228(B,"fixed",{c2:false}); B.net.irAdd("pc5",{k:"scan",net:"10.228.20.0/24",hosts:[1,10,11,12,20,21,30],ports:[21,22,23,80,135,139,443,445,3389,8080],per:6,every:10,first:2}); },
 ["拒否ログが急に増えた","","MON：tail /var/log/network/core-sw.log","CORE-SW：show access-lists SRV-PROTECT","show ip arp → show mac address-table","→ どの PC？ どう隔離する？"],[],
 function(N){ const a=N.dev("pc5").ir[0]; for(let i=0;i<60;i++) irPast((10*60-i*10)*1000,function(){ N.irRun("pc5",a); }); }],
["3","EDGE-RTR の設定が知らないユーザーで変えられた","監視の担当から：「数分前、EDGE-RTR から、User:admin の設定変更のログ（%PARSER-5-CFGLOG_LOGGEDCMD）がいくつか届いた。そのあと、EDGE-RTR のログが MON に届かなくなった」。情報システム部の人は、だれも EDGE-RTR をさわっていない。admin は前の業者が使っていた古いユーザー。",
 function(B){ irBase228(B,"fixed",{c2:false,edge:{noAc:true,legacy:true}}); },
 ["知らないユーザーの設定変更","","MON：grep EDGE の最後のログ","EDGE-RTR：show archive log config all","show logging | include LOGIN|CONFIG","→ 何を変えた？ 証拠 → 戻す"],[],
 function(N){ irTamper(N); }],
["4","2 階の PC だけインターネットにも社内にもつながらない","2 階（ACC-SW2）の利用者から：「けさから、PC4 がインターネットにも社内のサーバーにもつながらない。PC5 は使える」。PC4 は DHCP でアドレスをもらっている（社内の DHCP サーバーは CORE-SW）。2 階では、きのう来客があった。",
 function(B){ irBase228(B,"fixed",{c2:false,dhcp:["pc4","pc5"],rogue:true,acc2Extra:"interface FastEthernet0/5\n switchport mode access\n switchport access vlan 10\n"}); },
 ["2 階の PC4 だけつながらない","","PC4：ipconfig /all（DHCP Server は？）","ACC-SW2：show mac address-table","→ 見知らぬ DHCP サーバーはどこ？","→ DHCP snooping"],[],
 function(N){ irRogueLease(N); }],
["5","感染した PC を隔離したのに、外への不審な通信が止まらない","セキュリティの担当から：「MON に、10.228.10.13 から 198.51.100.66 の 4444 番への拒否ログが 1 分ごとに出ていたので、10.228.10.13 は PC3 と台帳にあったので、ACC-SW1 の Fa0/3（説明 PC3）を隔離 VLAN 999 に移した。ところが、そのあとも同じログが 1 分ごとに出ている」。PC3 はノート PC で、席は決まっていない。",
 function(B){ irBase228(B,"fixed",{pc3at:"acc2",acc2Extra:"interface FastEthernet0/4\n description FREE-SEAT\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n spanning-tree bpduguard enable\n"}); },
 ["隔離したのに止まらない","","MON：tail /var/log/network/edge-rtr.log","CORE-SW：show ip arp 10.228.10.13","show mac address-table address …","→ 説明（description）ではなく MAC で"],
 [["acc1",["configure terminal","interface FastEthernet0/3"," switchport access vlan 999","end","write memory"]]],
 function(N){ const a=N.dev("pc3").ir[0]; for(let i=0;i<20;i++) irPast((20-i)*60000,function(){ N.irRun("pc3",a); }); }]];
/* 229-3：古いユーザー admin で外から入られ、設定を変えられた（ログイン失敗 3 回 → 成功 → 設定変更 → ログを止める） */
function irTamper(N){ const ip="203.0.113.77", m=60000;
  [250,244,238].forEach(function(t){ irPast(t*1000,function(){ N.loginEvt("edge",false,"admin",ip,"ssh"); }); }); irPast(231000,function(){ N.loginEvt("edge",true,"admin",ip,"ssh"); });
  const s=new Session(N,"edge",{vty:true,addr:ip}); s.silent=true; s.aaaUser="admin"; s.srcAddr=ip; s.mode="P";
  [[205,"configure terminal"],[204,"username support privilege 15 secret Supp0rt#2026"],[171,"ip nat inside source static tcp 10.228.20.10 22 192.0.2.2 2222"],[140,"no logging host 10.228.99.10"],[132,"end"]].forEach(function(x){ irPast(x[0]*1000,function(){ s.submit(x[1]); }); });
  N.recompute(); }
/* 229-4：PC4 は先に答えた WLAN-RTR（来客が持ちこんだ家庭用の無線ルーター）の DHCP を受け取った。PC5 は CORE-SW から */
function irLease(N,h,srv,gi){ const c=N.dev(h).cfg, o=N.dhcpServe(srv,ip2n(gi),h,true); if(!o||o.ip==null) return null; const now=Date.now();
  c.ip=n2ip(o.ip); c.mask=o.mask; c.gw=o.gw; c.dns=(o.dns&&o.dns[0])||null; c.dhcp={on:true,srv:srv,pool:o.pool,ifn:"GigabitEthernet0/0",relay:null,gi:gi,at:now-3*3600000,exp:now+21*3600000,dom:o.dom}; N.recompute(); return o; }
function irRogueLease(N){ N.dhcpRenew("pc5"); irLease(N,"pc4","rogue","192.168.1.1"); }
IR_TS.forEach(function(x){ const no="229-"+x[0];
  IR_TPL.push({id:"ts229_"+x[0],name:"お題 "+no+" "+x[1]+"（障害あり）",tag:"障害対応",desc:"お題集のお題 "+no+"。"+x[2]+"［お題 228（セキュリティ事故の一次対応）の準備を終えた形に、この申告の事故を入れてあります］",
    saved:true,tsNo:no,tsTicket:x[2],tsLive:x[5]||[],tsLiveFn:x[6]||null,build:function(B){ x[3](B); irBaseline(B.net,["edge","core","acc1","acc2"]); B.net.recompute(); },notes:odaiNote(-420,-120,["お題 "+no+" "+x[1],"障害対応：お題集の「お題 "+no+"」",""].concat(x[4]))}); });
TS_TPL.push.apply(TS_TPL,IR_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,IR_TPL);
/* 事故の役と Quiet Mode：1 秒ごとに見る */
setInterval(function(){ try{ if(App.net&&App.net.data) irTick(App.net); }catch(e){} },1000);
