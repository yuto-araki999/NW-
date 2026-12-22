const L=require('./lib'); const PW='Lab#Admin2026'; const fs=require('fs');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{ const {b,p,errs}=await L.start('/home/claude/wl/test/wlan_test.html');
  const st=fs.readFileSync('/home/claude/wl/test/state_p3.json','utf8');
  await L.E(p,`(loadData(JSON.parse(${JSON.stringify(st)}),{id:null,name:"t"}),__T.sh={},1)`);
  const R=async(lbl,cmds,ans,show)=>{ const o=await L.run(p,lbl,cmds,ans); const e=L.errsOf(o); console.log('['+lbl+']',e||'ok'); if(show) console.log(o); return o; };
  const tick=async(n)=>{ for(let i=0;i<(n||6);i++){ await L.E(p,`(wlTick(App.net),App.net.recompute(),1)`); await sleep(1600); } };
  const S=async(t)=>console.log(t, (await L.steps(p)).replace(/Phase /g,'P'));
  await L.E(p,`App.net.data.devs.filter(isWlc).forEach(d=>{ if(d.wha&&d.wha.role==="standby") d.wha.since-=30000; }),1`);
  const n1=await L.E(p,`wlApName(App.net.dev("ap1"))`), n2=await L.E(p,`wlApName(App.net.dev("ap2"))`);
  const m1=await L.E(p,`wlApMac("ap1")`), m2=await L.E(p,`wlApMac("ap2")`), mb=await L.E(p,`wlApMac("bap")`), nb=await L.E(p,`wlApName(App.net.dev("bap"))`);
  // Phase 4
  await R('WLC1',['','enable','ap name '+n1+' name AP-HQ-01','ap name '+n2+' name AP-HQ-02','show ap summary'],[PW],true);
  await S('P4');
  // Phase 5
  await R('WLC1',['configure terminal','wlan STAFF 1 LAB-STAFF','no security wpa akm dot1x','security wpa akm psk','security wpa psk set-key ascii 0 Lab#Staff2026','no shutdown',
    'wireless profile policy PP-STAFF','vlan 20','no shutdown','wireless tag policy PT-HQ','wlan STAFF policy PP-STAFF','exit','ap '+m1,'policy-tag PT-HQ','exit','ap '+m2,'policy-tag PT-HQ','end']);
  await L.E(p,`(wifiConnect(App.net,"ns","LAB-STAFF",{key:"Lab#Staff2026"}),App.net.recompute(),1)`); await tick(3);
  await S('P5');
  // Phase 6 ISE (model)
  await L.E(p,`(function(){ const S=App.net.dev("ise").sda.ise; S.nads=S.nads||[]; S.nads.push({name:"WLC",ip:"10.30.10.5",secret:"Lab#Radius26"}); S.groups=S.groups||[]; S.groups.push("SALES","DEV");
    S.users.push({name:"sales01",pw:"Lab#User2026",group:"SALES"},{name:"dev01",pw:"Lab#User2026",group:"DEV"});
    S.profiles.push({name:"WL-SALES",vlan:"SALES"},{name:"WL-DEV",vlan:"DEV"}); S.rules.push({name:"WL-SALES",kind:"user",group:"SALES",prof:"WL-SALES"},{name:"WL-DEV",kind:"user",group:"DEV",prof:"WL-DEV"}); App.net.recompute(); return 1; })()`);
  await S('P6');
  // Phase 7
  await R('WLC1',['configure terminal','aaa new-model','radius server ISE','address ipv4 10.30.100.20 auth-port 1812 acct-port 1813','key Lab#Radius26','exit',
    'aaa group server radius ISE-GRP','server name ISE','exit','aaa authentication dot1x DOT1X-ISE group ISE-GRP',
    'wlan CORP 2 LAB-CORP','security dot1x authentication-list DOT1X-ISE','no shutdown','wireless profile policy PP-CORP','vlan 20','aaa-override','no shutdown',
    'wireless tag policy PT-HQ','wlan CORP policy PP-CORP','end']);
  await L.E(p,`(wifiConnect(App.net,"s1","LAB-CORP",{user:"sales01",pw:"Lab#User2026"}),wifiConnect(App.net,"d1","LAB-CORP",{user:"dev01",pw:"Lab#User2026"}),App.net.recompute(),1)`); await tick(3);
  console.log(await L.E(p,`["s1","d1","ns"].map(x=>x+":"+App.net.dev(x).cfg.ip+" "+(App.net.wl.cli[x]||{}).st).join(" | ")`));
  await S('P7');
  // Phase 8
  await R('CORE',['','enable','configure terminal','ip access-list extended GUEST-IN','permit udp any any eq bootps','deny ip any 10.0.0.0 0.255.255.255','permit ip any any','exit','interface Vlan30','ip access-group GUEST-IN in','end']);
  await R('WLC1',['configure terminal','aaa authentication login WEBAUTH-LOCAL local','aaa authorization network default local','parameter-map type webauth global','type webauth','virtual-ip ipv4 192.0.2.1','exit',
    'user-name guest01','description GUEST','password 0 Lab#Guest2026','type network-user description GUEST guest-user lifetime year 0 month 0 day 1 hour 0','exit',
    'wlan GUEST 3 LAB-GUEST','no security wpa akm dot1x','no security wpa wpa2','no security wpa','security web-auth','security web-auth authentication-list WEBAUTH-LOCAL','security web-auth parameter-map global','no shutdown',
    'wireless profile policy PP-GUEST','vlan 30','no shutdown','wireless tag policy PT-HQ','wlan GUEST policy PP-GUEST','end','show running-config | section wlan GUEST','show running-config | section parameter-map','show running-config | section user-name'],[],true);
  await L.E(p,`(wifiConnect(App.net,"g1","LAB-GUEST",{open:true}),App.net.recompute(),1)`); await tick(3);
  console.log('guest before', await L.E(p,`App.net.dev("g1").cfg.ip+" "+App.net.wl.cli.g1.st+" ping="+App.net.ping("g1",ip2n("198.51.100.10")).ok`));
  console.log('login bad', await L.E(p,`JSON.stringify(wwLogin(App.net,"g1","guest01","x"))`));
  console.log('login', await L.E(p,`JSON.stringify(wwLogin(App.net,"g1","guest01","Lab#Guest2026"))`));
  console.log('guest after', await L.E(p,`App.net.wl.cli.g1.st+" ext="+App.net.ping("g1",ip2n("198.51.100.10")).ok+" srv="+App.net.ping("g1",ip2n("10.30.100.10")).ok`));
  await S('P8');
  // Phase 9
  await R('BR-SW',['','enable','configure terminal','interface FastEthernet0/1','description AP-BR-01','switchport mode trunk','switchport trunk native vlan 110','switchport trunk allowed vlan 110,120','end']);
  await tick(4);
  await R('WLC1',['ap name '+nb+' name AP-BR-01','configure terminal','wireless profile flex FP-BR','native-vlan-id 110','vlan-name BR-STAFF','vlan-id 120','exit','exit',
    'wireless tag site ST-BR','flex-profile FP-BR','no local-site','exit','wireless profile policy PP-BR-STAFF','no central switching','no central dhcp','vlan BR-STAFF','no shutdown','exit',
    'wireless tag policy PT-BR','wlan STAFF policy PP-BR-STAFF','exit','ap '+mb,'policy-tag PT-BR','site-tag ST-BR','end'],[],false);
  await tick(3);
  await L.E(p,`(wifiConnect(App.net,"nb","LAB-STAFF",{key:"Lab#Staff2026"}),App.net.recompute(),1)`); await tick(4);
  console.log(await L.E(p,`"nb:"+App.net.dev("nb").cfg.ip+" "+(App.net.wl.cli.nb||{}).st+" ap="+(App.net.wl.cli.nb||{}).apName`));
  await S('P9');
  // Phase 10
  await R('WLC1',['show ap dot11 5ghz summary','ap name AP-HQ-01 dot11 5ghz channel global','ap name AP-HQ-02 dot11 5ghz channel global','ap name AP-HQ-01 dot11 24ghz channel global','ap name AP-HQ-02 dot11 24ghz channel global','show ap dot11 5ghz summary'],[],true);
  await R('WLC1',['write memory','redundancy force-switchover'],['y','y'],true);
  await tick(2);
  console.log(await L.run(p,'WLC2',['','enable','show chassis','show redundancy switchover history','show ap summary'],[PW]));
  console.log('after swo', await L.E(p,`["s1","d1","g1","nb","ns"].map(x=>x+":"+App.net.dev(x).cfg.ip+" "+(App.net.wl.cli[x]||{}).st).join(" | ")+" ping="+App.net.ping("s1",ip2n("10.30.100.10")).ok`));
  await L.E(p,`App.net.data.devs.filter(isWlc).forEach(d=>{ if(d.wha&&d.wha.role==="standby") d.wha.since-=30000; }),1`);
  await S('P10');
  console.log(await L.run(p,'WLC1',['']));
  console.log('ERRS',errs.slice(0,8));
  fs.writeFileSync('/home/claude/wl/test/state_done.json', await L.E(p,`JSON.stringify(App.net.data)`));
  await b.close(); })();
