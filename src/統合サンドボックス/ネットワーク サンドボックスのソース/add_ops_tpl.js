/* =====================================================================
   V43 GUI — お題 279〜284「運用で起きること」のテンプレート
     本社：HQ-WAN（IOSv）・HQ-CORE1／2（C9407R、Po1・HSRP・STP の root は CORE1）・HQ-ACC1／2（2960）
           ZBX1（Zabbix 7.0・rsyslog）・MAIL1（Postfix、通知メールの SMTP）・SRV1・PC1・PC2・PRN1（複合機）・ADM1（管理用 PC）
     支店：BR-RTR・BR-SW・BR-PC1・BR-PC2。本社と支店は CARRIER（キャリアの閉域網を 1 台で表したもの）でつなぐ
     アドレス：本社 10.55.0.0/16（VLAN 10 利用者・99 管理・100 サーバー、リンク 10.55.0.0/24、ループバック 10.55.255.0/24）、支店 10.56.0.0/16
   ===================================================================== */
var OPS_COMM="Minato#Mon", OPS_ZBX="10.55.100.10", OPS_MAIL="10.55.100.25";
var OPS_HOSTS=[["HQ-WAN","10.55.255.1","snmp","本社",null],["HQ-CORE1","10.55.99.2","snmp","本社",null],["HQ-CORE2","10.55.99.3","snmp","本社",null],["HQ-ACC1","10.55.99.11","snmp","本社",null],["HQ-ACC2","10.55.99.12","snmp","本社",null],
  ["BR-RTR","10.56.255.1","snmp","支店","HQ-WAN"],["BR-SW","10.56.10.2","snmp","支店","BR-RTR"],["SRV1","10.55.100.20","none","サーバー",null],["MAIL1",OPS_MAIL,"none","サーバー",null],["ZBX1",OPS_ZBX,"agent","サーバー",null]];
function opsCommon(h,o){ return ["hostname "+h,"no ip domain-lookup","ip domain-name minato.local","enable secret Minato#En4ble","username netadmin privilege 15 secret Minato#Adm1n","clock timezone JST 9 0","crypto key generate rsa modulus 2048","ip ssh version 2","line vty 0 4"," login local"," transport input ssh"].join("\n"); }
function opsMon(o,src){ const L=[];
  if(o.snmp){ L.push("access-list 99 permit "+OPS_ZBX,"snmp-server community "+(o.comm||OPS_COMM)+" RO 99","snmp-server location Tokyo-HQ","snmp-server contact netops@minato.local","snmp-server ifindex persist"); }
  if(o.log){ L.push("service timestamps log datetime msec localtime show-timezone","service sequence-numbers","logging buffered 64000 informational","logging trap informational","logging source-interface "+src,"logging host "+OPS_ZBX); }
  return L.join("\n"); }
function opsSvi(v,ip,pr,o){ const L=["interface Vlan"+v," ip address "+ip+" 255.255.255.0"," standby "+v+" ip 10.55."+v+".1"]; if(pr) L.push(" standby "+v+" priority "+pr); L.push(" standby "+v+" preempt"," no shutdown"); return L.join("\n"); }
function opsBase(B,o){ o=o||{}; const N=B.net;
  B.dev("router","wan","HQ-WAN",470,40); B.dev("router","car","CARRIER",800,40); B.dev("router","br","BR-RTR",1080,40);
  B.dev("l3switch","core1","HQ-CORE1",300,190); B.dev("l3switch","core2","HQ-CORE2",640,190); B.dev("switch","acc1","HQ-ACC1",230,370); B.dev("switch","acc2","HQ-ACC2",700,370); B.dev("switch","bsw","BR-SW",1080,190);
  B.dev("pc","pc1","PC1",100,530); B.dev("pc","pc2","PC2",230,560); B.dev("pc","adm1","ADM1",360,530); B.dev("server","srv1","SRV1",540,540);
  B.linux("zbx1","ZBX1",680,560,OPS_ZBX,"255.255.255.0",o.zbxGw||"10.55.100.1"); B.linux("mail1","MAIL1",820,540,OPS_MAIL,"255.255.255.0","10.55.100.1"); B.dev("pc","prn1","PRN1",950,500);
  B.dev("pc","bpc1","BR-PC1",1000,350); B.dev("pc","bpc2","BR-PC2",1160,350);
  B.links([["wan","GigabitEthernet0/0","car","GigabitEthernet0/0"],["car","GigabitEthernet0/1","br","GigabitEthernet0/0"],["br","GigabitEthernet0/1","bsw","GigabitEthernet0/1"],
    ["wan","GigabitEthernet0/1","core1","GigabitEthernet1/0/1"],["wan","GigabitEthernet0/2","core2","GigabitEthernet1/0/1"],
    ["core1","GigabitEthernet1/0/2","core2","GigabitEthernet1/0/2"],["core1","GigabitEthernet1/0/3","core2","GigabitEthernet1/0/3"],
    ["core1","GigabitEthernet1/0/4","acc1","GigabitEthernet0/1"],["core2","GigabitEthernet1/0/4","acc1","GigabitEthernet0/2"],["core1","GigabitEthernet1/0/5","acc2","GigabitEthernet0/1"],["core2","GigabitEthernet1/0/5","acc2","GigabitEthernet0/2"],
    ["acc1","FastEthernet0/1","pc1","Ethernet0"],["acc1","FastEthernet0/2","pc2","Ethernet0"],["acc1","FastEthernet0/8","adm1","Ethernet0"],
    ["acc2","FastEthernet0/1","srv1","Ethernet0"],["acc2","FastEthernet0/2","zbx1","Ethernet0"],["acc2","FastEthernet0/3","mail1","Ethernet0"],["acc2","FastEthernet0/5","prn1","Ethernet0"],
    ["bsw","FastEthernet0/1","bpc1","Ethernet0"],["bsw","FastEthernet0/2","bpc2","Ethernet0"]]);
  B.pc("pc1","10.55.10.11","255.255.255.0","10.55.10.1"); B.pc("pc2","10.55.10.12","255.255.255.0","10.55.10.1"); B.pc("prn1","10.55.10.50","255.255.255.0","10.55.10.1"); B.pc("adm1","10.55.99.100","255.255.255.0","10.55.99.1");
  B.pc("srv1","10.55.100.20","255.255.255.0","10.55.100.1"); B.pc("bpc1","10.56.10.11","255.255.255.0","10.56.10.1"); B.pc("bpc2","10.56.10.12","255.255.255.0","10.56.10.1");
  const vl="vlan 10\n name USERS\nvlan 99\n name MGMT\nvlan 100\n name SERVERS";
  B.conf("wan",opsCommon("HQ-WAN",o)+"\ninterface Loopback0\n ip address 10.55.255.1 255.255.255.255\ninterface GigabitEthernet0/0\n description to CARRIER (IP-VPN)\n ip address 172.16.55.1 255.255.255.252\n no shutdown\n"+
    "interface GigabitEthernet0/1\n description to HQ-CORE1\n ip address 10.55.0.1 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/2\n description to HQ-CORE2\n ip address 10.55.0.5 255.255.255.252\n no shutdown\n"+
    "router ospf 1\n router-id 10.55.255.1\n network 10.55.0.0 0.0.255.255 area 0\n network 172.16.55.0 0.0.0.3 area 0\nntp master 3\n"+opsMon(o,"Loopback0"));
  B.conf("car","hostname CARRIER\nno ip domain-lookup\nenable secret Minato#En4ble\ninterface GigabitEthernet0/0\n description to MINATO HQ\n ip address 172.16.55.2 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description to MINATO OSAKA\n ip address 172.16.55.5 255.255.255.252\n"+(o.carDown?" shutdown\n":" no shutdown\n")+"router ospf 1\n network 172.16.55.0 0.0.0.255 area 0");
  B.conf("br",opsCommon("BR-RTR",o)+"\ninterface Loopback0\n ip address 10.56.255.1 255.255.255.255\ninterface GigabitEthernet0/0\n description WAN (IP-VPN)\n ip address 172.16.55.6 255.255.255.252\n no shutdown\ninterface GigabitEthernet0/1\n description to BR-SW\n ip address 10.56.10.1 255.255.255.0\n no shutdown\n"+
    "router ospf 1\n router-id 10.56.255.1\n network 172.16.55.4 0.0.0.3 area 0\n network 10.56.0.0 0.0.255.255 area 0\nntp server "+(o.brNtp||"10.55.255.1")+"\n"+opsMon(o,"Loopback0"));
  B.conf("bsw",opsCommon("BR-SW",o)+"\ninterface FastEthernet0/1\n description BR-PC1\n switchport mode access\n spanning-tree portfast\ninterface FastEthernet0/2\n description BR-PC2\n switchport mode access\n spanning-tree portfast\ninterface GigabitEthernet0/1\n description to BR-RTR\ninterface Vlan1\n ip address 10.56.10.2 255.255.255.0\n no shutdown\nip default-gateway 10.56.10.1\nntp server 10.55.255.1\n"+opsMon(o,"Vlan1"));
  const core=function(id,h,me,lo,stp,pr){ const mem=function(n){ return "interface "+n+"\n description to "+(id==="core1"?"HQ-CORE2":"HQ-CORE1")+" (Po1)\n switchport mode trunk\n"+(o.poBad&&id==="core1"&&n==="GigabitEthernet1/0/3"?" switchport trunk allowed vlan 10,99\n":"")+" channel-group 1 mode active"; };
    const tr=function(n,d){ return "interface "+n+"\n description to "+d+"\n switchport mode trunk"+(o.trunkNo99?"\n switchport trunk allowed vlan 10,100":""); };
    B.conf(id,opsCommon(h,o)+"\nip routing\n"+vl+"\nspanning-tree mode rapid-pvst\nspanning-tree vlan 10,99,100 priority "+stp+"\ninterface Loopback0\n ip address 10.55.255."+lo+" 255.255.255.255\n"+
      "interface GigabitEthernet1/0/1\n description to HQ-WAN\n no switchport\n ip address 10.55.0."+me+" 255.255.255.252\n no shutdown\n"+mem("GigabitEthernet1/0/2")+"\n"+mem("GigabitEthernet1/0/3")+"\ninterface Port-channel1\n description to "+(id==="core1"?"HQ-CORE2":"HQ-CORE1")+"\n switchport mode trunk\n"+
      tr("GigabitEthernet1/0/4","HQ-ACC1")+"\n"+tr("GigabitEthernet1/0/5","HQ-ACC2")+"\n"+
      opsSvi(10,"10.55.10."+(id==="core1"?2:3),pr&&!(o.hsrpDrift&&id==="core1")?pr:null)+"\n"+opsSvi(99,"10.55.99."+(id==="core1"?2:3),pr)+"\n"+opsSvi(100,"10.55.100."+(id==="core1"?2:3),pr)+"\n"+
      "router ospf 1\n router-id 10.55.255."+lo+"\n network 10.55.0.0 0.0.255.255 area 0\nntp server 10.55.255.1\n"+opsMon(o,"Vlan99")); };
  core("core1","HQ-CORE1",2,2,4096,110); core("core2","HQ-CORE2",6,3,8192,null);
  const acc=function(id,h,ip,ports){ B.conf(id,opsCommon(h,o)+"\n"+vl+"\nspanning-tree mode rapid-pvst\ninterface GigabitEthernet0/1\n description to HQ-CORE1\n switchport mode trunk\ninterface GigabitEthernet0/2\n description to HQ-CORE2\n switchport mode trunk\n"+
      ports.map(function(p){ return "interface "+p[0]+"\n description "+p[1]+"\n switchport mode access\n switchport access vlan "+p[2]+"\n spanning-tree portfast"+(p[3]?"\n"+p[3]:""); }).join("\n")+
      "\ninterface Vlan99\n ip address "+ip+" 255.255.255.0\n no shutdown\nip default-gateway 10.55.99.1\nntp server 10.55.255.1\n"+opsMon(o,"Vlan99")); };
  acc("acc1","HQ-ACC1","10.55.99.11",[["FastEthernet0/1","PC1",10],["FastEthernet0/2","PC2",10],["FastEthernet0/6","DESK (free)",10,o.bpdu?" spanning-tree bpduguard enable":""],["FastEthernet0/8","ADM1",99]]);
  acc("acc2","HQ-ACC2","10.55.99.12",[["FastEthernet0/1","SRV1",100],["FastEthernet0/2","ZBX1",100],["FastEthernet0/3","MAIL1",100],["FastEthernet0/4","AUTO1",100],["FastEthernet0/5","PRN1 (MFP)",10,o.duplex?" speed 100\n duplex full":""]]);
  N.recompute();
  /* MAIL1：Postfix（通知メールの受け口） */
  B.lxPkg("mail1",["postfix"]); B.lx("mail1",["postconf -e 'inet_interfaces = all'","postconf -e 'mynetworks = 127.0.0.0/8, 10.55.0.0/16'","systemctl enable --now postfix","firewall-cmd --add-service=smtp --permanent","firewall-cmd --reload"]);
  /* ZBX1：Zabbix 7.0（サーバー・Web・エージェント）と MariaDB はキッティング済み */
  B.lxPkg("zbx1",["zabbix-release"]); B.lxPkg("zbx1",["zabbix-server-mysql","zabbix-web-mysql","zabbix-apache-conf","zabbix-sql-scripts","zabbix-selinux-policy","zabbix-agent","mariadb-server"]); B.lxPkg("zbx1",["net-snmp-utils"]);
  B.lx("zbx1",["sed -i 's/^Server=127.0.0.1$/Server=127.0.0.1,"+OPS_ZBX+"/' /etc/zabbix/zabbix_agentd.conf","systemctl enable --now mariadb","systemctl enable --now zabbix-server zabbix-agent httpd php-fpm","firewall-cmd --add-service={http,zabbix-server,zabbix-agent} --permanent","firewall-cmd --reload"]);
  if(o.rsys) B.lx("zbx1",("cat > /etc/rsyslog.d/remote.conf <<'EOF'\n# ネットワーク機器のログを UDP 514 で受け取り、送信元ごとのファイルに書く\nmodule(load=\"imudp\")\ninput(type=\"imudp\" port=\"514\")\ntemplate(name=\"RemoteLogs\" type=\"string\" string=\"/var/log/remote/%FROMHOST-IP%.log\")\nif $fromhost-ip != '127.0.0.1' then ?RemoteLogs\n& stop\nEOF\nsystemctl restart rsyslog\nfirewall-cmd --add-service=syslog --permanent\nfirewall-cmd --reload").split("\n"));
  if(o.zbx){ const D=zbxX(zbxDb(lxOf(N.dev("zbx1"))));
    OPS_HOSTS.forEach(function(x){ const tpl=x[2]==="snmp"?["icmp","ios-snmp"]:x[2]==="agent"?["icmp","linux-agent"]:["icmp"]; N.zbxAddHost("zbx1",{name:x[0],ip:x[1],iface:x[2],comm:OPS_COMM,tpl:tpl});
      N.zbxSetHost("zbx1",x[0],{grp:x[3],parent:o.noDeps?null:x[4],macros:x[2]==="snmp"?{"{$SNMP_COMMUNITY}":OPS_COMM}:{}}); });
    D.media={smtp:o.smtp||OPS_MAIL,port:25,helo:"minato.local",from:"zabbix@minato.local",on:true};
    D.users=[{name:"ops",email:"ops@minato.local",sev:[0,1,2,3,4,5],on:true}];
    D.actions=[{id:D.aseq++,name:"障害を運用担当に通知",minSev:o.actSev!=null?o.actSev:3,grp:null,users:["ops"],recovery:true,on:true}]; }
  ["wan","car","br","bsw","core1","core2","acc1","acc2"].forEach(function(id){ B.cli(id,["enable","write memory"],"Minato#En4ble"); });
  N.recompute(); }
/* 過去の値（筋書き）：1 時間ごと。fn(t,日の何時,何日前) */
function opsSeries(D,host,key,name,days,fn,extra){ const now=Date.now(), P=[]; const h0=new Date(now); h0.setMinutes(0,0,0);
  for(let i=days*24;i>=0;i--){ const t=h0.getTime()-i*3600000; const d=new Date(t); P.push([t,Math.max(0,+fn(t,d.getHours(),i/24,d.getDay()).toFixed(2))]); }
  D.series[host+"|"+key]=Object.assign({name:name,pts:P},extra||{}); }
function opsDay(off,h,m){ const d=new Date(); d.setDate(d.getDate()+off); d.setHours(h,m||0,0,0); return d.getTime(); }
function opsSeedP(D,host,key,name,sev,since,end,x){ const H=D.hosts.find(function(y){ return y.name===host; }); D.seedProb.push(Object.assign({id:"s"+D.seedProb.length,host:H?H.id:0,hname:host,key:key,name:name,sev:sev,since:since,end:end,grp:H?H.grp:null},x||{})); }
function opsSeedL(D,t,kind,host,pname,sev,status,info){ D.seedLog.push({id:"l"+D.seedLog.length,t:t,action:"障害を運用担当に通知",kind:kind,host:host,pname:pname,sev:sev,user:"ops",to:"ops@minato.local",status:status||"Sent",info:info||""}); }
function opsZ(N){ return zbxX(zbxDb(lxOf(N.dev("zbx1")))); }
function opsOk(N,src,ip,port){ N.recompute(); const r=port?N.flow(src,ip2n(ip),port,false):N.ping(src,ip2n(ip),null,false); return !!(r&&r.ok); }
function opsPoll(N){ try{ N.zbxPoll("zbx1",true); }catch(e){} return zbxRt(N,"zbx1"); }
function opsOpen(N,host,key){ const R=opsPoll(N), H=N.zbxHost("zbx1",host); return !!H&&R.prob.some(function(p){ return p.host===H.id&&!p.end&&(!key||p.key===key); }); }
function opsOpenCnt(N,noRestart){ const R=opsPoll(N); return R.prob.filter(function(p){ return !p.end&&!(noRestart&&p.key==="restart"); }).length; }

const OPS_FULL={snmp:true,log:true,zbx:true,rsys:true};
const OPS_TPL=[
{id:"odai279",name:"お題 279 Zabbix で機器を監視し、障害を通知する（監視の設定の前）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,
  desc:"お題集のお題 279。本社と支店のネットワークは動いています。ZBX1 には Zabbix 7.0（サーバー・Web・エージェント）が入って起動済みですが、監視するホストはまだありません。機器の SNMP もまだです。① 機器に SNMP（読み取りだけ、ZBX1 だけに許す）→ ② ZBX1 の機器ペインの「Zabbix」でホストを登録（グループ・テンプレート・{$SNMP_COMMUNITY}・上位のホスト）→ ③ 通知（メディアタイプ・ユーザー・アクション）→ ④ ポートを止めて、障害とメールの記録（アクションログ）を確かめる。",
  build:function(B){ opsBase(B,{rsys:false}); },
  notes:odaiNote(-320,60,["お題 279 Zabbix で監視し、通知する","","① 機器に SNMP（RO・ACL 99）","② ZBX1 → 機器ペインの「Zabbix」","   ホスト・グループ・上位のホスト","③ 通知：メディアタイプ・ユーザー・","   アクション（Average 以上）","④ ポートを止めて、障害と","   アクションログを見る"])},
{id:"odai280",name:"お題 280 毎朝の定期点検（点検の前）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,
  desc:"お題集のお題 280。監視と syslog は設定済みのネットワークで、月曜の朝の定期点検をします。点検表（作業シート）の項目を上から順に見て、気になるところを記録し、直せるものは直します。このテンプレートには、点検で見つけてほしいことがいくつか入っています。",
  build:function(B){ opsBase(B,Object.assign({},OPS_FULL,{hsrpDrift:true,brNtp:"10.55.255.11",bpdu:true})); const N=B.net;
    B.dev("switch","desk","DESK-SW",100,400); B.conf("desk","hostname DESK-SW"); B.link("desk","GigabitEthernet0/1","acc1","FastEthernet0/6"); N.recompute();
    const D=opsZ(N); N.zbxSetHost("zbx1","BR-SW",{on:false});
    N.dev("br").opsStart=clone(N.dev("br").cfg); B.cli("br",["enable","configure terminal","ip access-list extended TEST-TMP"," permit ip host 10.56.10.11 any","end"],"Minato#En4ble");
    const wd=N.dev("wan"), lg=[]; const tz=function(t){ const d=new Date(t); return MON[d.getMonth()]+" "+p2(d.getDate())+" "+p2(d.getHours())+":"+p2(d.getMinutes())+":"+p2(d.getSeconds())+"."+String(d.getMilliseconds()).padStart(3,"0")+" JST"; };
    for(let i=0;i<12;i++){ const t=opsDay(-1,2,13)+i*47000; lg.push(String(100+i).padStart(6,"0")+": "+tz(t)+": %SEC_LOGIN-4-LOGIN_FAILED: Login failed [user: admin] [Source: 10.55.10.12] [localport: 22] [Reason: Login Authentication Failed] at "+tz(t).replace(/\.\d+ JST$/," JST")); }
    wd.opsLog=lg; wd.opsLogSeq=111; },
  notes:odaiNote(-320,60,["お題 280 毎朝の定期点検","","点検表（作業シート）の順に：","① Zabbix の障害とホスト","② show logging（重大度 0〜4）","③ インターフェース・err-disabled","④ 冗長（HSRP・Po・STP）と OSPF","⑤ 時刻（NTP）と設定の保存","→ 気づいたことを記録して直す"])},
{id:"odai281",name:"お題 281 ログを集めて読む（syslog の設定の前）",tag:"お題",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,
  desc:"お題集のお題 281。Zabbix の監視は設定済みです。機器のログはまだ ZBX1 に集めていません。① ZBX1 の rsyslog で UDP 514 を受けて、送信元ごとのファイルに書く → ② 機器にログの設定（時刻の形・番号・重大度・送信元・宛先）→ ③ お題集の 3 つの出来事を起こして、届いたログを読む。",
  build:function(B){ opsBase(B,{snmp:true,zbx:true,log:false,rsys:false}); },
  notes:odaiNote(-320,60,["お題 281 ログを集めて読む","","① ZBX1：rsyslog（UDP 514・","   送信元ごとのファイル）","② 機器：timestamps・sequence-","   numbers・logging trap・host","③ 出来事を起こす","   → /var/log/remote/ を読む"])}];

/* 障害対応 282〜284 */
const OPS_TS=[
/* 282 アラートが一斉に上がった */
["282","1","支店の 2 台が同時に落ちた","監視担当から：「いま、Zabbix に BR-RTR と BR-SW の Unavailable by ICMP ping（High）が同時に出て、メールも 2 通来た。支店の BR-PC1 からも『ネットワークが全部使えない』と電話があった」。作業記録：きのう、支店の機器を Zabbix に足した（上位のホストは入れていない）。キャリア（閉域網）からの工事の連絡は来ていない。",
 Object.assign({},OPS_FULL,{carDown:true,noDeps:true}),function(N){ return [["BR-PC1 → SRV1（ping）",opsOk(N,"bpc1","10.55.100.20")],["ZBX1 → BR-SW（ping）",opsOk(N,"zbx1","10.56.10.2")],["BR-SW の上位のホストが BR-RTR",((N.zbxHost("zbx1","BR-SW")||{}).parent)==="BR-RTR"],["BR-RTR の上位のホストが HQ-WAN",((N.zbxHost("zbx1","BR-RTR")||{}).parent)==="HQ-WAN"]]; },
 ["BR-RTR と BR-SW が同時に High","","HQ-WAN：show ip ospf neighbor","ping 172.16.55.2・172.16.55.6","→ どこまで届くか"]],
["282","2","本社の 7 件の障害が同時に出た","監視担当から：「8:42 ごろ、Zabbix に HQ-CORE1 の Unavailable by ICMP ping と、リンクダウン（Link down）がいくつも同時に出た。利用者からの問い合わせはまだない」。作業記録：なし（ゆうべからの作業はない）。",
 Object.assign({},OPS_FULL,{coreOff:true}),function(N){ return [["HQ-CORE1 の電源が入っている",!N.dev("core1").off],["ZBX1 → HQ-CORE1（ping）",opsOk(N,"zbx1","10.55.99.2")],["Zabbix の未解決の障害が 0 件（再起動の Warning は 10 分で消えるので数えない）",opsOpenCnt(N,true)===0]]; },
 ["HQ-CORE1 と Link down がまとめて","","どの機器が落ちて、どのリンクが","その機器に向いているか","PC1 → SRV1 の ping（利用者は？）"]],
["282","3","全部の機器で SNMP が取れなくなった","監視担当から：「10:00 ちょうどから、ネットワーク機器 7 台すべてに No SNMP data collection（Warning）が出ている。ping（ICMP）は通っている」。作業記録：けさ 9:30〜10:00、セキュリティ対策の作業（担当は別チーム）で、全機器の設定を Ansible で一括変更した。",
 Object.assign({},OPS_FULL,{comm:"Minato#Mon2"}),function(N){ const hs=OPS_HOSTS.filter(function(x){ return x[2]==="snmp"; }); return [["7 台とも SNMP が取れる",hs.every(function(x){ const H=N.zbxHost("zbx1",x[0]); opsPoll(N); const st=H&&zbxRt(N,"zbx1").st[H.id]; return !!(st&&st.avail&&st.avail.snmp); })],["機器の community は Minato#Mon2 のまま（作業の結果を戻さない）",JSON.stringify(N.dev("core1").cfg).indexOf("Minato#Mon2")>=0]]; },
 ["7 台に No SNMP（ICMP は OK）","","ZBX1：snmpget -v2c -c …","機器：show snmp community","作業記録の中身を見る"]],
["282","4","ほとんど全部の機器が落ちた（利用者は困っていない）","監視担当から：「いま Zabbix に、ネットワーク機器の Unavailable by ICMP ping（High）がずらっと出ている。メールも何通も来た。でも利用者からの電話は 1 本もない。SRV1 と MAIL1 は落ちていない」。作業記録：きのうの夕方、ZBX1 の OS の更新をして、ネットワークの設定ファイルを入れなおした。",
 Object.assign({},OPS_FULL,{zbxGw:"10.55.100.254"}),function(N){ return [["ZBX1 → HQ-WAN（ping）",opsOk(N,"zbx1","10.55.255.1")],["ZBX1 → BR-SW（ping）",opsOk(N,"zbx1","10.56.10.2")],["Zabbix の未解決の障害が 0 件",opsOpenCnt(N)===0]]; },
 ["SRV1・MAIL1 以外が High","","PC1 → HQ-WAN の ping","ZBX1：ip route","→ 監視する側を疑う"]],
/* 283 誤報と鳴らない監視 */
["283","1","メンテナンスを入れたのに、作業中にメールが来た","夜間作業の担当から：「きのうの夜 22:00〜23:40、HQ-ACC2 を交換した。Zabbix にメンテナンス（HQ-ACC2 の交換）を入れておいたのに、作業中にメールが 6 通来た。今夜 22:00〜24:00 は、同じように HQ-ACC1 を交換する。今夜はメールを出さないようにしたい」。",
 Object.assign({},OPS_FULL,{seed:"maint"}),function(N){ const D=opsZ(N), a=opsDay(0,22), b=opsDay(0,23,59); const cov=function(h){ return D.maint.some(function(m){ return m.on!==false&&m.hosts.indexOf(h)>=0&&m.from<=a&&m.to>=b; }); };
   return [["今夜 22:00〜24:00 に HQ-ACC1 がメンテナンス",cov("HQ-ACC1")],["同じ時間に HQ-CORE1 もメンテナンス（相手側のリンクダウン）",cov("HQ-CORE1")],["同じ時間に HQ-CORE2 もメンテナンス",cov("HQ-CORE2")]]; },
 ["きのうのメール 6 通","","アクションログ・障害（過去 7 日）","メンテナンスの期間とホスト","→ どの障害が通知されたか"]],
["283","2","リンクが切れていたのに、メールが来なかった","サーバー担当から：「きのう 10:12〜13:20、SRV1 のつながっている HQ-ACC2 の Fa0/1 が切れていた（ケーブルが抜けかけていた）。Zabbix の障害の一覧には出ていたが、メールは来なかった」。作業記録：先週、運用のチームで「メールが多すぎる」という話になり、アクションを見直した。",
 Object.assign({},OPS_FULL,{actSev:4,seed:"nosend"}),function(N){ const D=opsZ(N); const a=D.actions.find(function(x){ return x.on!==false&&(x.users||[]).indexOf("ops")>=0&&!x.grp; }); return [["Average（リンクダウン）以上を ops に通知するアクション",!!D.actions.some(function(x){ return x.on!==false&&(+x.minSev||0)<=3&&(x.users||[]).indexOf("ops")>=0&&!x.grp; })],["High 以上も ops に届く",!!a]]; },
 ["障害は出たが、メールなし","","アクションログに何もない","→ アクションの条件","   （深刻度）を見る"]],
["283","3","毎晩 2 時の帯域のアラートが邪魔","夜間の監視担当から：「毎晩 2:00 ごろ、HQ-WAN の Interface Gi0/0(to CARRIER (IP-VPN)): High bandwidth usage（Warning）が出て、30〜40 分で消える。毎回調べているが、毎晩の大阪へのバックアップ（2:00〜2:40）以外に何も起きていない」。作業記録：12/10、回線の試験のときに HQ-WAN のマクロを変えた（戻したかは不明）。",
 Object.assign({},OPS_FULL,{seed:"util"}),function(N){ const H=N.zbxHost("zbx1","HQ-WAN"); const u=H?zbxNum(H,"{$IF.UTIL.MAX}"):0; return [["HQ-WAN の {$IF.UTIL.MAX} が 70 以上（毎晩のバックアップ 60〜65% では出ない）",u>=70],["しきい値は 100 より小さい（監視をやめていない）",u<100]]; },
 ["毎晩 2:00 の Warning","","グラフ：HQ-WAN の Bits sent","（7 日）としきい値の線","ホストのマクロを見る"]],
["283","4","3 日前からメールが 1 通も来ない","監視担当から：「Zabbix に障害は出ているのに、3 日前からメールが 1 通も来ない。アクションログを見ると Failed が並んでいる」。作業記録：12/26、メールサーバーを新しい MAIL1（10.55.100.25）に入れかえた。古いサーバー（10.55.100.24）は撤去した。",
 Object.assign({},OPS_FULL,{smtp:"10.55.100.24",seed:"smtp"}),function(N){ const D=opsZ(N); return [["メディアタイプの SMTP サーバーが MAIL1（10.55.100.25）",!!D.media&&D.media.smtp==="10.55.100.25"],["ZBX1 → MAIL1 の 25 番",opsOk(N,"zbx1",OPS_MAIL,25)]]; },
 ["アクションログに Failed","","Failed の理由を読む","メディアタイプの SMTP サーバー","ZBX1 → 新旧のサーバーの 25 番"]],
/* 284 傾向から気づく */
["284","1","複合機のエラーが日ごとに増えている","総務から：「先週から、複合機（PRN1）の印刷やスキャンの送信が遅い。ときどき失敗する」。監視担当から：「Zabbix に HQ-ACC2 の Interface Fa0/5(PRN1 (MFP)): High error rate（Warning）が出ている。グラフでは 12/18 から増えている」。作業記録：12/18、複合機を新しい機種に入れかえた。同じ日に、つながっているポートの設定を『100 Mbps 全二重に固定』に変えた（前の機種の取扱説明書のとおり）。",
 Object.assign({},OPS_FULL,{duplex:true,seed:"crc"}),function(N){ const l=N.linkAt("acc2","FastEthernet0/5"); let g=null; try{ g=N.linkNeg(l); }catch(e){} return [["HQ-ACC2 Fa0/5 と PRN1 のデュプレックスがそろっている",!!g&&g.a.dup===g.b.dup],["速度が 100 Mbps 以上",!!g&&g.mbps>=100],["PC1 → PRN1（ping）",opsOk(N,"pc1","10.55.10.50")]]; },
 ["Fa0/5 のエラーが増え続ける","","show interfaces Fa0/5","show interfaces counters errors","速度とデュプレックスの両側"]],
["284","2","コアの間の 1 本だけ使用率が倍になった","監視担当から：「月次の報告をまとめていたら、HQ-CORE1 の Gi1/0/2（HQ-CORE2 との Po1 の 1 本目）の Bits sent が 12/15 から倍くらいになっている。昼の山がもうすぐしきい値の 90% に届きそう。Gi1/0/3 のほうは 12/15 から 0」。作業記録：12/15 の夜、VLAN の許可リストを見直す作業をした（作業者の記録：Gi1/0/3 だけ設定を入れなおした）。12/15 にリンクダウンのアラートが出たが、作業の影響と思って手で閉じた。",
 Object.assign({},OPS_FULL,{poBad:true,seed:"po"}),function(N){ N.recompute(); const V=N.view; const f=function(d,n){ const x=(V.chOf||{})[d+"|"+n]; return !!x&&x.flag==="P"; }; return [["HQ-CORE1 の Gi1/0/2・Gi1/0/3 が束ねられている（P）",f("core1","GigabitEthernet1/0/2")&&f("core1","GigabitEthernet1/0/3")],["HQ-CORE2 の Gi1/0/2・Gi1/0/3 も（P）",f("core2","GigabitEthernet1/0/2")&&f("core2","GigabitEthernet1/0/3")]]; },
 ["Gi1/0/2 だけ倍、Gi1/0/3 は 0","","show etherchannel summary","show interfaces Gi1/0/3 switchport","Po1 と Gi1/0/3 の設定を比べる"]],
["284","3","監視サーバーのディスクが毎日 3% ずつ増える","監視担当から：「Zabbix に ZBX1 の FS [/]: Space is low（used > 80%）の Warning が出た。グラフでは、毎日 3% くらいずつ増え続けている。このままだと 1 週間ほどで 100% になる」。作業記録：去年の 12 月に ZBX1 を入れてから、機器のログ（/var/log/remote/）は一度も消していない。",
 Object.assign({},OPS_FULL,{seed:"disk"}),function(N){ const dv=N.dev("zbx1"); let pct=100; try{ pct=(opsFsState(N,dv).find(function(r){ return r.mp==="/"; })||{}).pct; }catch(e){} const L=lxOf(dv), conf=Object.keys(L.fs).filter(function(p){ return p.indexOf("/etc/logrotate.d/")===0||p==="/etc/logrotate.conf"; }).map(function(p){ return L.fs[p]||""; }).join("\n");
   return [["logrotate の設定に /var/log/remote/ がある",/\/var\/log\/remote\//.test(conf)],["FS [/] の使用率が 80% 以下",pct<=80]]; },
 ["FS [/] が毎日 3% 増える","","df -h・du -sh /var/log/*","ls -lh /var/log/remote/","/etc/logrotate.d/ を見る"]]];

/* 障害の中身と、過去の値（筋書き）を入れる */
function opsTsBuild(B,x){ const o=x[4], N=B.net; opsBase(B,o); const D=opsZ(N);
  if(o.coreOff){ opsPoll(N); N.powerOff("core1"); N.recompute(); }
  if(o.seed==="maint"){ const s=opsDay(-1,22), e1=opsDay(-1,23,40);
    D.maint.push({id:D.mseq++,name:"HQ-ACC2 の交換",hosts:["HQ-ACC2"],from:opsDay(-1,22),to:opsDay(-1,23),on:true,collect:true});
    opsSeedP(D,"HQ-CORE1","link:Gi1/0/5","Interface Gi1/0/5(to HQ-ACC2): Link down",3,s+3*60000,e1+60000); opsSeedP(D,"HQ-CORE2","link:Gi1/0/5","Interface Gi1/0/5(to HQ-ACC2): Link down",3,s+3*60000,e1+60000);
    opsSeedP(D,"HQ-ACC2","icmp","Unavailable by ICMP ping",4,s+3*60000,e1+2*60000,{maint:"HQ-ACC2 の交換"});
    opsSeedL(D,s+3*60000+5000,"problem","HQ-CORE1","Interface Gi1/0/5(to HQ-ACC2): Link down",3); opsSeedL(D,s+3*60000+5000,"problem","HQ-CORE2","Interface Gi1/0/5(to HQ-ACC2): Link down",3);
    opsSeedL(D,opsDay(-1,23)+5000,"problem","HQ-ACC2","Unavailable by ICMP ping",4);
    opsSeedL(D,e1+60000,"recovery","HQ-CORE1","Interface Gi1/0/5(to HQ-ACC2): Link down",3); opsSeedL(D,e1+60000,"recovery","HQ-CORE2","Interface Gi1/0/5(to HQ-ACC2): Link down",3); opsSeedL(D,e1+2*60000,"recovery","HQ-ACC2","Unavailable by ICMP ping",4); }
  if(o.seed==="nosend"){ opsSeedP(D,"HQ-ACC2","link:Fa0/1","Interface Fa0/1(SRV1): Link down",3,opsDay(-1,10,12),opsDay(-1,13,20)); opsSeedP(D,"SRV1","icmp","Unavailable by ICMP ping",4,opsDay(-1,10,12)+20000,opsDay(-1,13,20)+20000);
    opsSeedL(D,opsDay(-1,10,12)+25000,"problem","SRV1","Unavailable by ICMP ping",4); opsSeedL(D,opsDay(-1,13,20)+25000,"recovery","SRV1","Unavailable by ICMP ping",4); }
  if(o.seed==="util"){ N.zbxSetHost("zbx1","HQ-WAN",{macros:{"{$IF.UTIL.MAX}":"50"}});
    opsSeries(D,"HQ-WAN","if.out[Gi0/0]","Interface Gi0/0(to CARRIER (IP-VPN)): Bits sent",7,function(t,h,dd,w){ const base=h>=9&&h<19&&w%6?180e6+40e6*Math.sin(h):30e6; const bk=h===2?580e6+(h32(String(Math.floor(dd)))%40)*1e6:0; return base+bk; },{speed:1e9});
    for(let i=1;i<=7;i++){ const a=opsDay(-i+1,2,1+(i%3)), b=a+(31+(i*7)%9)*60000; if(a<Date.now()) opsSeedP(D,"HQ-WAN","util:Gi0/0","Interface Gi0/0(to CARRIER (IP-VPN)): High bandwidth usage (>50%)",2,a,b); } }
  if(o.seed==="smtp"){ for(let i=3;i>=1;i--){ [[9,14,"HQ-ACC1","Interface Fa0/2(PC2): Link down",3],[16,40,"BR-SW","Unavailable by ICMP ping",4]].forEach(function(z){ const t=opsDay(-i,z[0],z[1]);
      opsSeedP(D,z[2],"x"+i+z[0],z[3],z[4],t,t+12*60000); opsSeedL(D,t+5000,"problem",z[2],z[3],z[4],"Failed","（シミュレーター：SMTP サーバー 10.55.100.24 の 25 番につながりません）"); opsSeedL(D,t+12*60000+5000,"recovery",z[2],z[3],z[4],"Failed","（シミュレーター：SMTP サーバー 10.55.100.24 の 25 番につながりません）"); }); }
    for(let i=6;i>=4;i--){ const t=opsDay(-i,11,5); opsSeedP(D,"HQ-ACC1","y"+i,"Interface Fa0/1(PC1): Link down",3,t,t+8*60000); opsSeedL(D,t+5000,"problem","HQ-ACC1","Interface Fa0/1(PC1): Link down",3); opsSeedL(D,t+8*60000+5000,"recovery","HQ-ACC1","Interface Fa0/1(PC1): Link down",3); } }
  if(o.seed==="crc"){ N.dev("prn1").cfg.opsBg={pps:40}; N.dev("acc2").opsCnt={"FastEthernet0/5":{crc:184213,runt:92107,ierr:276320,ip:8421090,ib:5221075800}};
    const c=new Date(); c.setDate(c.getDate()-10); c.setHours(10,0,0,0); const ch=c.getTime();
    opsSeries(D,"HQ-ACC2","if.err[Fa0/5]","Interface Fa0/5(PRN1 (MFP)): Inbound packets with errors",14,function(t,h,dd,w){ if(t<ch) return 0; const busy=h>=8&&h<20&&w%6; return busy?(5+(h32(String(t))%30)/10)*(1+(ch-t)/-86400000*0.05):0.2; }); }
  if(o.seed==="po"){ const c=new Date(); c.setDate(c.getDate()-13); c.setHours(22,30,0,0); const ch=c.getTime();
    const day=function(h,w){ return h>=9&&h<19&&w%6?1:0.25; };
    opsSeries(D,"HQ-CORE1","if.out[Gi1/0/2]","Interface Gi1/0/2(to HQ-CORE2 (Po1)): Bits sent",21,function(t,h,dd,w){ const g=1+(21-dd)*0.012, v=day(h,w)*(380e6+(h32(String(t))%60)*1e6)*g; return t<ch?v/2:v; },{speed:1e9,noLive:true});
    opsSeries(D,"HQ-CORE1","if.out[Gi1/0/3]","Interface Gi1/0/3(to HQ-CORE2 (Po1)): Bits sent",21,function(t,h,dd,w){ const g=1+(21-dd)*0.012, v=day(h,w)*(380e6+(h32(String(t)+"b")%60)*1e6)*g; return t<ch?v/2:0; },{speed:1e9,noLive:true});
    opsSeedP(D,"HQ-CORE1","link:Gi1/0/3","Interface Gi1/0/3(to HQ-CORE2 (Po1)): Link down",3,ch+60000,ch+25*60000,{closed:true,ack:{t:ch+25*60000,msg:"VLAN の許可リストの作業の影響。様子見で閉じる"}});
    opsSeedL(D,ch+65000,"problem","HQ-CORE1","Interface Gi1/0/3(to HQ-CORE2 (Po1)): Link down",3); }
  if(o.seed==="disk"){ const dv=N.dev("zbx1"), L=opsL(dv), now=Date.now();
    const files=[["10.55.99.2",3.3],["10.55.99.3",3.1],["10.55.255.1",2.4],["10.55.99.11",1.2],["10.55.99.12",1.1],["10.56.255.1",0.7],["10.56.10.2",0.5]];
    B.lx("zbx1",["mkdir -p /var/log/remote"]);
    files.forEach(function(f){ const p="/var/log/remote/"+f[0]+".log"; L.fs[p]=MON[new Date(now).getMonth()]+" "+p2(new Date(now).getDate())+" 08:00:01 "+f[0]+" 4512: %SYS-5-CONFIG_I: Configured from console by netadmin on vty0\n"; L.fsz[p]=f[1]*1073741824; L.fmt[p]=now-3600000; });
    let pct=80; try{ pct=(opsFsState(N,dv).find(function(r){ return r.mp==="/"; })||{}).pct; }catch(e){}
    opsSeries(D,"ZBX1","vfs.fs.pused[/]","FS [/]: Space: Used, in %",14,function(t,h,dd){ return Math.max(12,pct-dd*3-(24-h)*0.02); }); } }
OPS_TS.forEach(function(x){ const no=x[0]+"-"+x[1];
  OPS_TPL.push({id:"ts"+x[0]+"_"+x[1],name:"お題 "+no+" "+x[2]+"（障害あり）",tag:"障害対応",_renum:1,_renum2:1,_renum3:1,_renum4:1,_renum5:1,_renum6:1,_renum7:1,saved:true,tsNo:no,tsTicket:x[3],tsLive:[],tsCheck:x[5],
    desc:"お題集のお題 "+no+"。"+x[3]+"［お題 279〜281 を組み終えた形（Zabbix・SNMP・syslog は設定済み）に、この申告の原因となる障害を入れてあります］",
    build:function(B){ opsTsBuild(B,x); },
    notes:odaiNote(-320,80,["お題 "+no+" "+x[2],"障害対応：お題集の「お題 "+no+"」",""].concat(x[6]))}); });
/* 保存していない変更を残す：テンプレートの「保存済み」のあとで、startup-config を作業前のものに戻す */
(function(){ const b0=buildTemplate; buildTemplate=function(T){ const D=b0.apply(this,arguments); (D.devs||[]).forEach(function(d){ if(d.opsStart){ d.start=d.opsStart; delete d.opsStart; } }); return D; }; })();
TS_TPL.push.apply(TS_TPL,OPS_TPL.filter(function(T){ return /^ts/.test(T.id); })); TEMPLATES.push.apply(TEMPLATES,OPS_TPL);
