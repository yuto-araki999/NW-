// 構築手順書の画面の画像を撮る(Phase 1〜10 を一から実行しながら)
const L=require('./lib'); const PW='Lab#Admin2026'; const fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const {b,p,errs}=await L.start('/home/claude/wl/test/wlan_test.html');
  const D={}; const put=(k,v)=>{ D[k]=v; };
  const R=async(lbl,cmds,ans)=>{ const o=await L.run(p,lbl,cmds,ans); const e=L.errsOf(o); if(e) console.log('['+lbl+'] ERR',e); return o; };
  const tick=async(n)=>{ for(let i=0;i<(n||6);i++){ await L.E(p,`(wlTick(App.net),App.net.recompute(),1)`); await sleep(1500); } };
  const hot=()=>L.E(p,`App.net.data.devs.filter(isWlc).forEach(d=>{ if(d.wha&&d.wha.role==="standby") d.wha.since-=30000; }),1`);
  const S=async(t)=>{ const st=await L.steps(p); console.log(t, st.replace(/Phase /g,'P').slice(0,200)); };
  const SH='/home/claude/wl/manual/shots/';
  const pane=async(id,f,clip)=>{ await L.E(p,`(App.sel="${id}",(document.getElementById("stDev")||{click(){}}).click(),renderDevPane(),renderCanvas(),1)`); await p.waitForTimeout(500);
    const el=await p.$('#side'); if(clip){ const bb=await el.boundingBox(); await p.screenshot({path:SH+f,clip:{x:bb.x,y:bb.y,width:bb.width,height:Math.min(bb.height,clip)}}); } else await el.screenshot({path:SH+f}); };
  const cv=async(f)=>{ await L.E(p,`(App.sel=null,renderDevPane(),renderCanvas(),1)`); await p.waitForTimeout(500); const el=await p.$('#canvas'); await el.screenshot({path:SH+f}); };
  const ise=async(go,f)=>{ await L.E(p,`(iseOpen("ise",Object.assign(${JSON.stringify(go)},{auth:true})),1)`); await p.waitForTimeout(600); const el=await p.$('#iseWin'); await el.screenshot({path:SH+f}); await L.E(p,`(iseClose(),1)`); };
  await L.E(p,`(document.querySelectorAll('#dock .x, #dock [data-close]').forEach(b=>{}),1)`);
  await cv('topo_start.png'); await pane('w1','wlc_start.png');
  // Phase 1
  await R('ACC-HQ',['','enable','configure terminal','interface range GigabitEthernet1/0/1 - 2','switchport mode access','switchport access vlan 11','spanning-tree portfast','end']);
  await R('CORE',['','enable','configure terminal','ip dhcp pool AP-POOL','option 43 hex f104.0a1e.0a05','end']);
  await tick(3);
  put('p1_binding', await R('CORE',['show ip dhcp binding']));
  await S('P1');
  // Phase 2
  const v=['vlan 10','name WLC-MGMT','vlan 20','name STAFF','vlan 30','name GUEST','vlan 40','name SALES','vlan 50','name DEV','exit'];
  await R('WLC1',['','enable','configure terminal','hostname WLC1','no ip domain lookup'].concat(v,['interface Vlan10','ip address 10.30.10.5 255.255.255.0','no shutdown',
    'interface TenGigabitEthernet0/0/0','description CORE','switchport mode trunk','switchport trunk allowed vlan 10,20,30,40,50','exit','ip route 0.0.0.0 0.0.0.0 10.30.10.1',
    'username admin privilege 15 secret '+PW,'enable secret '+PW,'line vty 0 4','login local','transport input ssh','exit','ntp server 10.30.100.10','wireless management interface Vlan10','end','write memory']));
  await R('WLC2',['','enable','configure terminal','hostname WLC2','no ip domain lookup','vlan 10','name WLC-MGMT','exit','interface Vlan10','ip address 10.30.10.6 255.255.255.0','no shutdown',
    'interface TenGigabitEthernet0/0/0','description CORE','switchport mode trunk','switchport trunk allowed vlan 10,20,30,40,50','exit','ip route 0.0.0.0 0.0.0.0 10.30.10.1',
    'username admin privilege 15 secret '+PW,'enable secret '+PW,'end','write memory']);
  await tick(3);
  put('p2_ping', await R('CORE',['ping 10.30.10.5','ping 10.30.10.6']));
  put('p2_wif', await R('WLC1',['show wireless interface summary']));
  put('p2_ap', await R('WLC1',['show ap summary']));
  await S('P2'); await pane('ap1','ap_p2.png');
  // Phase 3
  const rmi='redun-management interface Vlan10 chassis 1 address 10.30.10.11 chassis 2 address 10.30.10.12';
  put('p3_wlc2', await R('WLC2',['configure terminal',rmi,'end','write memory','chassis 1 renumber 2'],['yes']));
  put('p3_wlc1', await R('WLC1',['configure terminal',rmi,'end','write memory','chassis 1 priority 2','show chassis']));
  await R('WLC1',['reload'],['y']); await R('WLC2',['reload'],['y']);
  await tick(2); await hot(); await tick(2);
  put('p3_chassis', await R('WLC1',['','enable','show chassis'],[PW]));
  put('p3_red', await R('WLC1',['show redundancy']));
  put('p3_rmi', await R('WLC1',['show chassis rmi']));
  put('p3_states', await R('WLC1',['show redundancy states']));
  put('p3_stby', await R('WLC2',['','enable']));
  put('p3_ap', await R('WLC1',['show ap summary']));
  await S('P3'); await pane('w1','wlc_ha.png'); await pane('w2','wlc_stby.png');
  // Phase 4
  const n1=await L.E(p,`wlApName(App.net.dev("ap1"))`), n2=await L.E(p,`wlApName(App.net.dev("ap2"))`);
  const m1=await L.E(p,`wlApMac("ap1")`), m2=await L.E(p,`wlApMac("ap2")`), mb=await L.E(p,`wlApMac("bap")`);
  put('p4_cdp', await R('WLC1',['show ap cdp neighbors']));
  put('p4_rename', await R('WLC1',['ap name '+n1+' name AP-HQ-01','ap name '+n2+' name AP-HQ-02','show ap summary']));
  await S('P4');
  // Phase 5
  await R('WLC1',['configure terminal','wlan STAFF 1 LAB-STAFF','no security wpa akm dot1x','security wpa akm psk','security wpa psk set-key ascii 0 Lab#Staff2026','no shutdown',
    'wireless profile policy PP-STAFF','vlan 20','no shutdown','wireless tag policy PT-HQ','wlan STAFF policy PP-STAFF','exit','ap '+m1,'policy-tag PT-HQ','exit','ap '+m2,'policy-tag PT-HQ','end']);
  await pane('ns','ns_list.png');
  await L.E(p,`(wifiConnect(App.net,"ns","LAB-STAFF",{key:"Lab#Staff2026"}),App.net.recompute(),1)`); await tick(3);
  await pane('ns','ns_wifi.png');
  put('p5_wlan', await R('WLC1',['show wlan summary']));
  put('p5_tag', await R('WLC1',['show ap tag summary']));
  put('p5_cli', await R('WLC1',['show wireless client summary']));
  put('p5_ip', await L.E(p,`App.net.dev("ns").cfg.ip`));
  await S('P5');
  // Phase 6
  await L.E(p,`(function(){ const S=App.net.dev("ise").sda.ise; S.nads=S.nads||[]; S.nads.push({name:"WLC",ip:"10.30.10.5",secret:"Lab#Radius26"}); S.groups=S.groups||[]; S.groups.push("SALES","DEV");
    S.users.push({name:"sales01",pw:"Lab#User2026",group:"SALES"},{name:"dev01",pw:"Lab#User2026",group:"DEV"});
    S.profiles.push({name:"WL-SALES",vlan:"SALES"},{name:"WL-DEV",vlan:"DEV"}); S.rules.push({name:"WL-SALES",kind:"user",group:"SALES",prof:"WL-SALES"},{name:"WL-DEV",kind:"user",group:"DEV",prof:"WL-DEV"}); App.net.recompute(); return 1; })()`);
  await S('P6'); await ise({top:'admin',sub:'nads'},'ise_nads.png'); await ise({top:'admin',sub:'ids'},'ise_ids.png'); await ise({top:'policy',sub:'results'},'ise_results.png'); await ise({top:'policy',sub:'sets'},'ise_sets.png');
  // Phase 7
  await R('WLC1',['configure terminal','aaa new-model','radius server ISE','address ipv4 10.30.100.20 auth-port 1812 acct-port 1813','key Lab#Radius26','exit',
    'aaa group server radius ISE-GRP','server name ISE','exit','aaa authentication dot1x DOT1X-ISE group ISE-GRP',
    'wlan CORP 2 LAB-CORP','security dot1x authentication-list DOT1X-ISE','no shutdown','wireless profile policy PP-CORP','vlan 20','aaa-override','no shutdown',
    'wireless tag policy PT-HQ','wlan CORP policy PP-CORP','end']);
  await L.E(p,`(wifiConnect(App.net,"s1","LAB-CORP",{user:"sales01",pw:"Lab#User2026"}),wifiConnect(App.net,"d1","LAB-CORP",{user:"dev01",pw:"Lab#User2026"}),App.net.recompute(),1)`); await tick(3);
  put('p7_cli', await R('WLC1',['show wireless client summary']));
  const ms1=await L.E(p,`macOf("s1","wlan0")||""`);
  put('p7_ms1', ms1);
  put('p7_ips', await L.E(p,`["s1","d1","ns"].map(x=>x+":"+App.net.dev(x).cfg.ip).join(" ")`));
  await S('P7'); await pane('s1','s1_wifi.png'); await ise({top:'ops',sub:'live'},'ise_live.png');
  // Phase 8
  await R('CORE',['','enable','configure terminal','ip access-list extended GUEST-IN','permit udp any any eq bootps','deny ip any 10.0.0.0 0.255.255.255','permit ip any any','exit','interface Vlan30','ip access-group GUEST-IN in','end']);
  await R('WLC1',['configure terminal','aaa authentication login WEBAUTH-LOCAL local','aaa authorization network default local','parameter-map type webauth global','type webauth','virtual-ip ipv4 192.0.2.1','exit',
    'user-name guest01','description GUEST','password 0 Lab#Guest2026','type network-user description GUEST guest-user lifetime year 0 month 0 day 1 hour 0','exit',
    'wlan GUEST 3 LAB-GUEST','no security wpa akm dot1x','no security wpa wpa2','no security wpa','security web-auth','security web-auth authentication-list WEBAUTH-LOCAL','security web-auth parameter-map global','no shutdown',
    'wireless profile policy PP-GUEST','vlan 30','no shutdown','wireless tag policy PT-HQ','wlan GUEST policy PP-GUEST','end']);
  put('p8_run', await R('WLC1',['show running-config | section wlan GUEST','show running-config | section parameter-map','show running-config | section user-name']));
  await L.E(p,`(wifiConnect(App.net,"g1","LAB-GUEST",{open:true}),App.net.recompute(),1)`); await tick(3);
  await pane('g1','guest_pending.png');
  put('p8_login_bad', await L.E(p,`JSON.stringify(wwLogin(App.net,"g1","guest01","x"))`));
  put('p8_login', await L.E(p,`JSON.stringify(wwLogin(App.net,"g1","guest01","Lab#Guest2026"))`));
  await tick(1);
  await pane('g1','guest_ok.png');
  put('p8_ping', await L.E(p,`"ext="+App.net.ping("g1",ip2n("198.51.100.10")).ok+" srv="+App.net.ping("g1",ip2n("10.30.100.10")).ok`));
  put('p8_log', await R('WLC1',['show logging | include WEBAUTH']));
  await S('P8');
  // Phase 9
  await R('BR-SW',['','enable','configure terminal','interface FastEthernet0/1','description AP-BR-01','switchport mode trunk','switchport trunk native vlan 110','switchport trunk allowed vlan 110,120','end']);
  await tick(4);
  const nb=await L.E(p,`wlApName(App.net.dev("bap"))`);
  put('p9_ap0', await R('WLC1',['show ap summary']));
  await R('WLC1',['ap name '+nb+' name AP-BR-01','configure terminal','wireless profile flex FP-BR','native-vlan-id 110','vlan-name BR-STAFF','vlan-id 120','exit','exit',
    'wireless tag site ST-BR','flex-profile FP-BR','no local-site','exit','wireless profile policy PP-BR-STAFF','no central switching','no central dhcp','vlan BR-STAFF','no shutdown','exit',
    'wireless tag policy PT-BR','wlan STAFF policy PP-BR-STAFF','exit','ap '+mb,'policy-tag PT-BR','site-tag ST-BR','end']);
  await tick(3);
  await L.E(p,`(wifiConnect(App.net,"nb","LAB-STAFF",{key:"Lab#Staff2026"}),App.net.recompute(),1)`); await tick(4);
  put('p9_ap', await R('WLC1',['show ap summary']));
  put('p9_5g', await R('WLC1',['show ap dot11 5ghz summary']));
  put('p9_taginfo', await R('WLC1',['show ap name AP-BR-01 tag info']));
  put('p9_flex', await R('WLC1',['show wireless profile flex detailed FP-BR']));
  put('p9_ip', await L.E(p,`App.net.dev("nb").cfg.ip`));
  await S('P9'); await pane('nb','nb_wifi.png'); await pane('bap','ap_br.png');
  // Phase 10
  put('p10_before', await R('WLC1',['show ap dot11 5ghz summary']));
  await R('WLC1',['ap name AP-HQ-01 dot11 5ghz channel global','ap name AP-HQ-02 dot11 5ghz channel global','ap name AP-HQ-01 dot11 24ghz channel global','ap name AP-HQ-02 dot11 24ghz channel global']);
  await tick(2);
  put('p10_after', await R('WLC1',['show ap dot11 5ghz summary']));
  put('p10_swo', await R('WLC1',['write memory','redundancy force-switchover'],['y','y']));
  await tick(2);
  put('p10_chassis', await R('WLC2',['','enable','show chassis'],[PW]));
  put('p10_hist', await R('WLC2',['show redundancy switchover history']));
  put('p10_ap', await R('WLC2',['show ap summary']));
  put('p10_cli', await R('WLC2',['show wireless client summary']));
  await hot(); await tick(2);
  put('p10_red', await R('WLC2',['show redundancy | include state']));
  put('p10_ping', await L.E(p,`"s1->srv1="+App.net.ping("s1",ip2n("10.30.100.10")).ok`));
  await S('P10'); await cv('topo_done.png'); await pane('w2','wlc_done.png');
  console.log('ERRS',errs.slice(0,8));
  await b.close(); })();
