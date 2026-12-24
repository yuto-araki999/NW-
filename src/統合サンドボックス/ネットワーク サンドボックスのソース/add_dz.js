/* =====================================================================
   Sandbox V16 — お題 214〜219「設計の比較」：同じ要件を A 案と B 案で作り、並べて確かめる検証環境
   どのテンプレートも、左に A 案・右に B 案（機器名の頭に A- / B-）。アドレスは 10.<お題>.x
   ===================================================================== */
function dzOspf(rid,nets,passive){ return "router ospf 1\n router-id "+rid+"\n"+nets.map(function(n){ return " network "+n+" area 0\n"; }).join("")+(passive||[]).map(function(p){ return " passive-interface "+p+"\n"; }).join(""); }
function dzRt(ip){ return " no switchport\n ip address "+ip+" 255.255.255.252\n ip ospf network point-to-point\n no shutdown\n"; }
/* ---------- 215 LAN：L2 アクセス（STP＋HSRP）と L3 アクセス（ルーテッドアクセス） ---------- */
const DZ215={
acore1:"hostname A-CORE1\nip routing\nno ip domain lookup\nspanning-tree mode rapid-pvst\nspanning-tree vlan 10 root primary\nvlan 10\n name USER\n"+
 "interface GigabitEthernet1/0/1\n description A-ACC1\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet1/0/2\n description A-ACC2\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet1/0/8\n description A-CORE2\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet2/0/1\n description A-RTR\n"+dzRt("10.215.1.1")+
 "interface Vlan10\n ip address 10.215.10.2 255.255.255.0\n standby 10 ip 10.215.10.1\n standby 10 priority 110\n standby 10 preempt\n no shutdown\n"+
 dzOspf("10.215.0.1",["10.215.1.0 0.0.0.3","10.215.10.0 0.0.0.255"],["Vlan10"]),
acore2:"hostname A-CORE2\nip routing\nno ip domain lookup\nspanning-tree mode rapid-pvst\nspanning-tree vlan 10 root secondary\nvlan 10\n name USER\n"+
 "interface GigabitEthernet1/0/1\n description A-ACC1\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet1/0/2\n description A-ACC2\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet1/0/8\n description A-CORE1\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet2/0/1\n description A-RTR\n"+dzRt("10.215.1.5")+
 "interface Vlan10\n ip address 10.215.10.3 255.255.255.0\n standby 10 ip 10.215.10.1\n standby 10 preempt\n no shutdown\n"+
 dzOspf("10.215.0.2",["10.215.1.4 0.0.0.3","10.215.10.0 0.0.0.255"],["Vlan10"]),
aacc:function(n){ return "hostname A-ACC"+n+"\nno ip domain lookup\nspanning-tree mode rapid-pvst\nvlan 10\n name USER\n"+
 "interface GigabitEthernet0/1\n description A-CORE1\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface GigabitEthernet0/2\n description A-CORE2\n switchport mode trunk\n switchport trunk allowed vlan 10\n"+
 "interface FastEthernet0/1\n description PC-A"+n+"\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"; },
artr:"hostname A-RTR\nno ip domain lookup\ninterface GigabitEthernet0/0\n description A-CORE1\n ip address 10.215.1.2 255.255.255.252\n ip ospf network point-to-point\n no shutdown\n"+
 "interface GigabitEthernet0/1\n description A-CORE2\n ip address 10.215.1.6 255.255.255.252\n ip ospf network point-to-point\n no shutdown\n"+
 "interface GigabitEthernet0/2\n description SRV-A\n ip address 10.215.200.1 255.255.255.0\n no shutdown\n"+
 dzOspf("10.215.0.9",["10.215.1.0 0.0.0.3","10.215.1.4 0.0.0.3","10.215.200.0 0.0.0.255"],["GigabitEthernet0/2"]),
bcore:function(n){ const b=n===1?0:4; return "hostname B-CORE"+n+"\nip routing\nno ip domain lookup\n"+
 "interface GigabitEthernet1/0/1\n description B-ACC1\n"+dzRt("10.215.2."+(2+b))+
 "interface GigabitEthernet1/0/2\n description B-ACC2\n"+dzRt("10.215.2."+(10+b))+
 "interface GigabitEthernet2/0/1\n description B-RTR\n"+dzRt("10.215.3."+(1+b))+
 dzOspf("10.215.0."+(10+n),["10.215.2.0 0.0.0.255","10.215.3.0 0.0.0.255"]); },
bacc:function(n){ const v=10+n, a=n===1?0:8; return "hostname B-ACC"+n+"\nip routing\nno ip domain lookup\nvlan "+v+"\n name USER"+n+"\n"+
 "interface GigabitEthernet1/0/1\n description PC-B"+n+"\n switchport mode access\n switchport access vlan "+v+"\n spanning-tree portfast\n"+
 "interface GigabitEthernet2/0/1\n description B-CORE1\n"+dzRt("10.215.2."+(1+a))+
 "interface GigabitEthernet2/0/2\n description B-CORE2\n"+dzRt("10.215.2."+(5+a))+
 "interface Vlan"+v+"\n ip address 10.215."+v+".1 255.255.255.0\n no shutdown\n"+
 dzOspf("10.215.0."+(20+n),["10.215.2.0 0.0.0.255","10.215."+v+".0 0.0.0.255"],["Vlan"+v]); },
brtr:"hostname B-RTR\nno ip domain lookup\ninterface GigabitEthernet0/0\n description B-CORE1\n ip address 10.215.3.2 255.255.255.252\n ip ospf network point-to-point\n no shutdown\n"+
 "interface GigabitEthernet0/1\n description B-CORE2\n ip address 10.215.3.6 255.255.255.252\n ip ospf network point-to-point\n no shutdown\n"+
 "interface GigabitEthernet0/2\n description SRV-B\n ip address 10.215.201.1 255.255.255.0\n no shutdown\n"+
 dzOspf("10.215.0.19",["10.215.3.0 0.0.0.255","10.215.201.0 0.0.0.255"],["GigabitEthernet0/2"])};
function dzBase215(B){ const N=B.net;
  B.dev("router","artr","A-RTR",310,60); B.dev("server","srva","SRV-A",110,60);
  B.dev("l3switch","acore1","A-CORE1",160,220); B.dev("l3switch","acore2","A-CORE2",460,220);
  B.dev("switch","aacc1","A-ACC1",160,400); B.dev("switch","aacc2","A-ACC2",460,400);
  B.dev("pc","pca1","PC-A1",160,540); B.dev("pc","pca2","PC-A2",460,540);
  B.dev("router","brtr","B-RTR",910,60); B.dev("server","srvb","SRV-B",1110,60);
  B.dev("l3switch","bcore1","B-CORE1",760,220); B.dev("l3switch","bcore2","B-CORE2",1060,220);
  B.dev("l3switch","bacc1","B-ACC1",760,400); B.dev("l3switch","bacc2","B-ACC2",1060,400);
  B.dev("pc","pcb1","PC-B1",760,540); B.dev("pc","pcb2","PC-B2",1060,540);
  B.link("artr","GigabitEthernet0/0","acore1","GigabitEthernet2/0/1"); B.link("artr","GigabitEthernet0/1","acore2","GigabitEthernet2/0/1"); B.link("artr","GigabitEthernet0/2","srva","Ethernet0");
  B.link("acore1","GigabitEthernet1/0/8","acore2","GigabitEthernet1/0/8");
  B.link("aacc1","GigabitEthernet0/1","acore1","GigabitEthernet1/0/1"); B.link("aacc1","GigabitEthernet0/2","acore2","GigabitEthernet1/0/1");
  B.link("aacc2","GigabitEthernet0/1","acore1","GigabitEthernet1/0/2"); B.link("aacc2","GigabitEthernet0/2","acore2","GigabitEthernet1/0/2");
  B.link("aacc1","FastEthernet0/1","pca1","Ethernet0"); B.link("aacc2","FastEthernet0/1","pca2","Ethernet0");
  B.link("brtr","GigabitEthernet0/0","bcore1","GigabitEthernet2/0/1"); B.link("brtr","GigabitEthernet0/1","bcore2","GigabitEthernet2/0/1"); B.link("brtr","GigabitEthernet0/2","srvb","Ethernet0");
  B.link("bacc1","GigabitEthernet2/0/1","bcore1","GigabitEthernet1/0/1"); B.link("bacc1","GigabitEthernet2/0/2","bcore2","GigabitEthernet1/0/1");
  B.link("bacc2","GigabitEthernet2/0/1","bcore1","GigabitEthernet1/0/2"); B.link("bacc2","GigabitEthernet2/0/2","bcore2","GigabitEthernet1/0/2");
  B.link("bacc1","GigabitEthernet1/0/1","pcb1","Ethernet0"); B.link("bacc2","GigabitEthernet1/0/1","pcb2","Ethernet0");
  B.pc("srva","10.215.200.10","255.255.255.0","10.215.200.1"); B.pc("srvb","10.215.201.10","255.255.255.0","10.215.201.1");
  B.pc("pca1","10.215.10.11","255.255.255.0","10.215.10.1"); B.pc("pca2","10.215.10.12","255.255.255.0","10.215.10.1");
  B.pc("pcb1","10.215.11.11","255.255.255.0","10.215.11.1"); B.pc("pcb2","10.215.12.11","255.255.255.0","10.215.12.1");
  B.conf("acore1",DZ215.acore1); B.conf("acore2",DZ215.acore2); B.conf("aacc1",DZ215.aacc(1)); B.conf("aacc2",DZ215.aacc(2)); B.conf("artr",DZ215.artr);
  B.conf("bcore1",DZ215.bcore(1)); B.conf("bcore2",DZ215.bcore(2)); B.conf("bacc1",DZ215.bacc(1)); B.conf("bacc2",DZ215.bacc(2)); B.conf("brtr",DZ215.brtr);
  N.recompute(); }
/* ---------- 216 WAN：予備の回線へ切りかえる（フローティングスタティックだけ と IP SLA＋track） ---------- */
function dzR(host,ifs,extra){ return "hostname "+host+"\nno ip domain lookup\n"+ifs.map(function(x){ return "interface "+x[0]+"\n description "+x[1]+"\n ip address "+x[2]+" "+(x[3]||"255.255.255.252")+"\n no shutdown\n"; }).join("")+(extra||""); }
function dzBase216(B){ const N=B.net;
  [["a",0,"A",0],["b",1,"B",4]].forEach(function(S){ const p=S[0], L=S[2], o=S[3], X=S[1]*600, lan=10+S[1], srv=200+S[1];
    B.dev("pc","pc"+p,"PC-"+L,X+60,300); B.dev("router",p+"br",L+"-BR",X+200,300);
    B.dev("router",p+"nw1",L+"-NW1",X+340,180); B.dev("router",p+"nw2",L+"-NW2",X+340,420);
    B.dev("router",p+"hq",L+"-HQ",X+480,300); B.dev("server","srv"+p,"SRV-"+L,X+480,120);
    B.link("pc"+p,"Ethernet0",p+"br","GigabitEthernet0/2"); B.link(p+"br","GigabitEthernet0/0",p+"nw1","GigabitEthernet0/0"); B.link(p+"br","GigabitEthernet0/1",p+"nw2","GigabitEthernet0/0");
    B.link(p+"nw1","GigabitEthernet0/1",p+"hq","GigabitEthernet0/0"); B.link(p+"nw2","GigabitEthernet0/1",p+"hq","GigabitEthernet0/1"); B.link(p+"hq","GigabitEthernet0/2","srv"+p,"Ethernet0");
    B.pc("pc"+p,"10.216."+lan+".11","255.255.255.0","10.216."+lan+".1"); B.pc("srv"+p,"10.216."+srv+".10","255.255.255.0","10.216."+srv+".1");
    const n1=(1+o), n2=(2+o), n3=(3+o), n4=(4+o), dst="10.216."+srv+".0 255.255.255.0", src="10.216."+lan+".0 255.255.255.0";
    const sla=p==="b"?"ip sla 1\n icmp-echo 10.216."+n3+".2 source-interface GigabitEthernet0/2\n frequency 5\nip sla schedule 1 life forever start-time now\ntrack 1 ip sla 1 reachability\nip route 10.216."+n3+".2 255.255.255.255 10.216."+n1+".1\nip route "+dst+" 10.216."+n1+".1 track 1\n":"ip route "+dst+" 10.216."+n1+".1\n";
    B.conf(p+"br",dzR(L+"-BR",[["GigabitEthernet0/0",L+"-NW1（本線）","10.216."+n1+".2"],["GigabitEthernet0/1",L+"-NW2（予備）","10.216."+n2+".2"],["GigabitEthernet0/2","LAN","10.216."+lan+".1","255.255.255.0"]],sla+"ip route "+dst+" 10.216."+n2+".1 250\n"));
    B.conf(p+"nw1",dzR(L+"-NW1",[["GigabitEthernet0/0",L+"-BR","10.216."+n1+".1"],["GigabitEthernet0/1",L+"-HQ","10.216."+n3+".1"]],"ip route "+src+" 10.216."+n1+".2\nip route "+dst+" 10.216."+n3+".2\n"));
    B.conf(p+"nw2",dzR(L+"-NW2",[["GigabitEthernet0/0",L+"-BR","10.216."+n2+".1"],["GigabitEthernet0/1",L+"-HQ","10.216."+n4+".1"]],"ip route "+src+" 10.216."+n2+".2\nip route "+dst+" 10.216."+n4+".2\n"));
    B.conf(p+"hq",dzR(L+"-HQ",[["GigabitEthernet0/0",L+"-NW1（本線）","10.216."+n3+".2"],["GigabitEthernet0/1",L+"-NW2（予備）","10.216."+n4+".2"],["GigabitEthernet0/2","SRV-"+L,"10.216."+srv+".1","255.255.255.0"]],"ip route "+src+" 10.216."+n3+".1\nip route "+src+" 10.216."+n4+".1 250\n")); });
  N.recompute(); }
/* ---------- 217 セキュリティ：サーバーの前を ACL（L3 スイッチ）で守るか、ステートフルの FW（ASA）で守るか ---------- */
function dzBase217(B){ const N=B.net;
  B.dev("l3switch","asw","A-L3SW",260,260); B.linux("ausr","A-USER",100,420,"10.217.10.11","255.255.255.0","10.217.10.1"); B.linux("asrv","A-SRV",420,420,"10.217.100.10","255.255.255.0","10.217.100.1");
  B.link("asw","GigabitEthernet1/0/1","ausr","Ethernet0"); B.link("asw","GigabitEthernet1/0/2","asrv","Ethernet0");
  B.conf("asw","hostname A-L3SW\nip routing\nno ip domain lookup\nvlan 10\n name USER\nvlan 100\n name SERVER\n"+
   "interface GigabitEthernet1/0/1\n description A-USER\n switchport mode access\n switchport access vlan 10\n spanning-tree portfast\n"+
   "interface GigabitEthernet1/0/2\n description A-SRV\n switchport mode access\n switchport access vlan 100\n spanning-tree portfast\n"+
   "ip access-list extended TO-SRV\n 10 permit tcp 10.217.10.0 0.0.0.255 host 10.217.100.10 eq www\n 20 permit icmp 10.217.10.0 0.0.0.255 host 10.217.100.10 echo\n 100 deny ip any any\n"+
   "ip access-list extended FROM-SRV\n 10 permit tcp host 10.217.100.10 eq www 10.217.10.0 0.0.0.255 established\n 20 permit icmp host 10.217.100.10 10.217.10.0 0.0.0.255 echo-reply\n 100 deny ip any any\n"+
   "interface Vlan10\n ip address 10.217.10.1 255.255.255.0\n no shutdown\ninterface Vlan100\n ip address 10.217.100.1 255.255.255.0\n ip access-group TO-SRV out\n ip access-group FROM-SRV in\n no shutdown\n");
  B.fw("asa","bfw","B-FW",860,260); B.dev("switch","bsw1","B-SW1",700,380); B.dev("switch","bsw2","B-SW2",1020,380);
  B.linux("busr","B-USER",700,520,"10.217.20.11","255.255.255.0","10.217.20.1"); B.linux("bsrv","B-SRV",1020,520,"10.217.200.10","255.255.255.0","10.217.200.1");
  B.link("bfw","Ethernet1/1","bsw1","GigabitEthernet0/1"); B.link("bfw","Ethernet1/2","bsw2","GigabitEthernet0/1"); B.link("bsw1","FastEthernet0/1","busr","Ethernet0"); B.link("bsw2","FastEthernet0/1","bsrv","Ethernet0");
  B.conf("bsw1","hostname B-SW1\nno ip domain lookup\n"); B.conf("bsw2","hostname B-SW2\nno ip domain lookup\n");
  B.fwConf("bfw",["enable","configure terminal","hostname B-FW","enable password Minato#En4ble",
   "interface Ethernet1/1"," nameif inside"," security-level 100"," ip address 10.217.20.1 255.255.255.0"," no shutdown",
   "interface Ethernet1/2"," nameif dmz"," security-level 50"," ip address 10.217.200.1 255.255.255.0"," no shutdown",
   "access-list INSIDE-IN extended permit tcp 10.217.20.0 255.255.255.0 host 10.217.200.10 eq www",
   "access-list INSIDE-IN extended permit icmp 10.217.20.0 255.255.255.0 host 10.217.200.10 echo",
   "access-group INSIDE-IN in interface inside","policy-map global_policy"," class inspection_default","  inspect icmp","end","write memory"],"");
  N.recompute();
  ["asrv","bsrv"].forEach(function(id){ B.lxPkgs(id,["httpd"]); B.lxFile(id,"/var/www/html/index.html",(id==="asrv"?"A-SRV":"B-SRV")+"\n"); B.lx(id,["systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); });
  ["ausr","busr"].forEach(function(id){ B.lxPkgs(id,["httpd"]); B.lxFile(id,"/var/www/html/index.html",(id==="ausr"?"A-USER":"B-USER")+"\n"); B.lx(id,["systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); });
  N.recompute(); }
/* ---------- 218 サーバー：Web の冗長化（keepalived の VIP で片方を使う と HAProxy で 2 台に振り分ける） ---------- */
function dzKa(host,prio,state){ return "global_defs {\n    router_id "+host+"\n    enable_script_security\n    script_user root\n}\n\nvrrp_script chk_httpd {\n    script \"/usr/bin/systemctl is-active --quiet httpd\"\n    interval 2\n    fall 2\n    rise 2\n}\n\n"+
 "vrrp_instance VI_1 {\n    state "+state+"\n    interface eth0\n    virtual_router_id 218\n    priority "+prio+"\n    advert_int 1\n    authentication {\n        auth_type PASS\n        auth_pass Mk218vr\n    }\n    virtual_ipaddress {\n        10.218.10.100/24\n    }\n    track_script {\n        chk_httpd\n    }\n}\n"; }
const DZ_HAP="global\n    log         127.0.0.1 local2\n    chroot      /var/lib/haproxy\n    pidfile     /var/run/haproxy.pid\n    maxconn     4000\n    user        haproxy\n    group       haproxy\n    daemon\n    stats socket /var/lib/haproxy/stats\n\n"+
 "defaults\n    mode                    http\n    log                     global\n    option                  httplog\n    option                  dontlognull\n    timeout connect         10s\n    timeout client          1m\n    timeout server          1m\n    timeout check           10s\n\n"+
 "frontend web\n    bind *:80\n    default_backend webs\n\nbackend webs\n    balance roundrobin\n    option httpchk GET /\n    server web1 10.218.20.11:80 check inter 2s fall 3 rise 2\n    server web2 10.218.20.12:80 check inter 2s fall 3 rise 2\n";
function dzBase218(B){ const N=B.net;
  B.dev("switch","asw","A-SW",260,240); B.linux("acl","CL-A",100,100,"10.218.10.50","255.255.255.0",null);
  B.linux("aweb1","A-WEB1",160,420,"10.218.10.11","255.255.255.0",null); B.linux("aweb2","A-WEB2",380,420,"10.218.10.12","255.255.255.0",null);
  B.link("asw","FastEthernet0/1","acl","Ethernet0"); B.link("asw","FastEthernet0/2","aweb1","Ethernet0"); B.link("asw","FastEthernet0/3","aweb2","Ethernet0");
  B.dev("switch","bsw","B-SW",860,240); B.linux("bcl","CL-B",700,100,"10.218.20.50","255.255.255.0",null); B.linux("blb","B-LB",1020,100,"10.218.20.10","255.255.255.0",null);
  B.linux("bweb1","B-WEB1",760,420,"10.218.20.11","255.255.255.0",null); B.linux("bweb2","B-WEB2",980,420,"10.218.20.12","255.255.255.0",null);
  B.link("bsw","FastEthernet0/1","bcl","Ethernet0"); B.link("bsw","FastEthernet0/2","blb","Ethernet0"); B.link("bsw","FastEthernet0/3","bweb1","Ethernet0"); B.link("bsw","FastEthernet0/4","bweb2","Ethernet0");
  B.conf("asw","hostname A-SW\nno ip domain lookup\n"); B.conf("bsw","hostname B-SW\nno ip domain lookup\n");
  N.recompute();
  [["aweb1","A-WEB1"],["aweb2","A-WEB2"],["bweb1","B-WEB1"],["bweb2","B-WEB2"]].forEach(function(x){ B.lxPkgs(x[0],["httpd"]); B.lxFile(x[0],"/var/www/html/index.html",x[1]+"\n"); B.lx(x[0],["systemctl enable --now httpd","firewall-cmd --add-service=http --permanent","firewall-cmd --reload"]); });
  [["aweb1","A-WEB1",110,"MASTER"],["aweb2","A-WEB2",100,"BACKUP"]].forEach(function(x){ B.lxPkgs(x[0],["keepalived"]); B.lxFile(x[0],"/etc/keepalived/keepalived.conf",dzKa(x[1],x[2],x[3])); B.lx(x[0],["firewall-cmd --add-rich-rule='rule protocol value=\"vrrp\" accept' --permanent","firewall-cmd --reload","systemctl enable --now keepalived"]); });
  B.lxPkgs("blb",["haproxy"]); B.lxFile("blb","/etc/haproxy/haproxy.cfg",DZ_HAP); B.lx("blb",["firewall-cmd --add-service=http --permanent","firewall-cmd --reload","systemctl enable --now haproxy"]);
  N.recompute(); }
/* ---------- 219 無線：拠点の AP をローカルモードにするか FlexConnect にするか（お題 181 の完成形の AP-BR-02 だけローカルモードに） ---------- */
function dzBase219(B){ tsWlBase(B,"182"); const N=B.net, w=N.dev("wlc").cfg.wl, k=wlApMac("bap2").replace(/[^0-9a-f]/gi,"").toLowerCase();
  Object.keys(w.aps).forEach(function(m){ if(m.replace(/[^0-9a-f]/gi,"").toLowerCase()===k) w.aps[m]={ptag:"PT-HQ",stag:"default-site-tag",rtag:null}; });
  N.recompute(); }
const DZ_TPL=[
{id:"dz215",name:"お題 215 設計の比較：L2 アクセスと L3 アクセス（A 案・B 案の検証環境）",tag:"お題",
 desc:"同じ要件（アクセススイッチ 2 台をコア 2 台につなぎ、どちらのコアが止まっても通信を続ける）を、A 案（L2 アクセス：STP と HSRP）と B 案（L3 アクセス：アクセスまでルーティング、OSPF の等コスト）で作って並べてあります。両方とも設定済み。止めたり見比べたりして、設計の違いを確かめます。",saved:true,
 build:function(B){ dzBase215(B); },
 notes:odaiNote(-330,40,["お題 215 設計の比較","L2 アクセス（A）と L3 アクセス（B）","","A：show spanning-tree vlan 10・show standby brief","B：show ip route ospf・show ip ospf neighbor","PC から SRV に ping・tracert","→ リンクやコアを止めて比べる","→ 同じ VLAN を 2 台に置けるのは？"])}
];
DZ_TPL.push(
{id:"dz216",name:"お題 216 設計の比較：予備回線への切りかえ（A 案・B 案の検証環境）",tag:"お題",
 desc:"拠点（BR）から本社（HQ）のサーバーへ、本線（NW1）と予備（NW2）の 2 回線。A 案はフローティングスタティック（予備の経路を AD 250 で待たせる）だけ、B 案はそれに IP SLA と track を足して、本線の向こう側まで届くかを見張ります。両方とも設定済み。",saved:true,
 build:function(B){ dzBase216(B); },
 notes:odaiNote(-330,40,["お題 216 設計の比較","予備回線への切りかえ","","A-BR・B-BR：show ip route static","B-BR：show ip sla summary・show track","→ NW1 の向こう側（NW1 の Gi0/1）を止める","→ PC から SRV に ping・tracert"])},
{id:"dz217",name:"お題 217 設計の比較：ACL と ステートフル FW（A 案・B 案の検証環境）",tag:"お題",
 desc:"利用者からサーバーへは Web（TCP 80）と ping だけ、サーバーから利用者へは始められない、という同じ要件を、A 案は L3 スイッチの ACL（行きと帰りの 2 つ）、B 案は ASA（inside と dmz）で作ってあります。両方とも設定済み。",saved:true,
 build:function(B){ dzBase217(B); },
 notes:odaiNote(-330,40,["お題 217 設計の比較","ACL（A）と ステートフル FW（B）","","USER → SRV：curl・ping・ssh","SRV → USER：curl・ping","A-L3SW：show access-lists","B-FW：show conn・show access-list","→ 帰りの通信をどう通している？"])},
{id:"dz218",name:"お題 218 設計の比較：VIP の切りかえと負荷分散（A 案・B 案の検証環境）",tag:"お題",
 desc:"Web サーバー 2 台を止まらないようにする同じ要件を、A 案は keepalived の VIP（10.218.10.100、ふだんは A-WEB1 だけが受ける）、B 案は HAProxy（B-LB の 10.218.20.10 で 2 台に振り分ける）で作ってあります。両方とも設定済み。",saved:true,
 build:function(B){ dzBase218(B); },
 notes:odaiNote(-330,40,["お題 218 設計の比較","VIP（A）と 負荷分散（B）","","CL-A：curl http://10.218.10.100 を何回か","CL-B：curl http://10.218.20.10 を何回か","→ WEB1 の httpd を止める・電源を切る","→ B-LB の電源を切る"])},
{id:"dz219",name:"お題 219 設計の比較：拠点の AP のモード（A 案・B 案の検証環境）",tag:"お題",
 desc:"お題 182 の完成形の拠点で、AP-BR-02 だけをローカルモード（端末の通信を本社の WLC1 まで運ぶ、A 案）に、AP-BR-01 は FlexConnect のローカルスイッチング（拠点で折り返す、B 案）のままにしてあります。",saved:true,
 build:function(B){ dzBase219(B); },
 notes:odaiNote(-330,40,["お題 219 設計の比較","ローカルモード（A）と FlexConnect（B）","","WLC1：show ap summary・show wireless client summary","NOTE-BR1・NOTE-BR2：ipconfig・tracert","→ BR-RTR の WAN 側を止める"])},
{id:"dz220",name:"お題 220 設計の比較：設定の配り方（A 案・B 案の検証環境）",tag:"お題",
 desc:"お題 199 の完成形です。AUTO1 には、お題 196 の Jinja2＋Netmiko（~/netauto の deploy.py、A 案）と、お題 199 の Ansible のリソースモジュール（~/netops、B 案）の両方があります。同じ変更を両方で流して比べます。",saved:true,
 build:function(B){ tsAutoBase(B,"199"); },
 notes:odaiNote(-330,40,["お題 220 設計の比較","Jinja2＋Netmiko（A）と Ansible（B）","","A：cd ~/netauto → python3 deploy.py","B：cd ~/netops → ansible-playbook …","→ 2 回流す・まちがいを入れる","→ --dry-run と --check"])});
TEMPLATES.push.apply(TEMPLATES,DZ_TPL);
