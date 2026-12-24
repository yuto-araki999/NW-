/* =====================================================================
   #241 総合演習（お題 255）— Cisco の 6 製品（Secure Endpoint・Secure Email・Secure Web・Meraki・Secure Network Analytics・ThousandEyes）と社内 DNS を足す。
     「配置のみ」（odai11）に機器と配線を足し、インターネット側のサービス（PUB-DNS・各社のクラウド・取引先のメールサーバー・Web サイト）は設定済みにする。
     「完成形」（odai255）は、解答例（docs/sougou/answers_255.md → add_sougou_cfg.js の SG_CFG）どおりに全部を設定した形。
     INTERNET のポートを 16 に（port13〜16）。
   ===================================================================== */
(function(){ ["port13","port14","port15","port16"].forEach(function(p){ if(INET_PORTS.indexOf(p)<0) INET_PORTS.push(p); }); })();
var SG_SER={hq:"Q2KN-5HQM-T255",mx:"Q2KN-8NGY-X255",ms:"Q2HP-6NGS-W255"}, SG_PUBDNS="198.18.53.53";
function SG_COMMON(h){ return ["hostname "+h,"no ip domain-lookup","ip domain-name minato.local","enable secret Minato#En4ble","username netadmin privilege 15 secret Minato#Adm1n","service password-encryption",
  "crypto key generate rsa modulus 2048","ip ssh version 2","ip access-list standard ACL-VTY"," permit 10.1.99.0 0.0.0.255"," deny any log","line console 0"," login local"," exec-timeout 10 0"," logging synchronous",
  "line vty 0 4"," access-class ACL-VTY in"," login local"," transport input ssh"," exec-timeout 10 0","banner motd #Authorized access only#"].join("\n"); }
/* ---------- 配置のみに足す機器と配線 ---------- */
function sgPlace(B){ const N=B.net;
  B.win("pdns","PUB-DNS",560,-60,SG_PUBDNS,"255.255.255.0","198.18.53.1","srv",["127.0.0.1"]);
  B.se("secloud","SE-CLOUD",700,-60,"198.18.20.10","255.255.255.0","198.18.20.1");
  B.wsa("websites","WEB-SITES",840,-60,"198.18.80.80","255.255.255.0","198.18.80.1",[],"web");
  B.mkCloud("mkcloud","MK-CLOUD",980,-60,"198.18.40.40","255.255.255.0","198.18.40.1");
  B.teCloud("tecloud","TE-CLOUD",1120,-60,"198.18.60.60","255.255.255.0","198.18.60.1",SG_PUBDNS);
  B.linux("partner","PARTNER",420,-60,"198.18.25.25","255.255.255.0","198.18.25.1"); B.lxSet("partner",{host:"mx.partner.example"}); N.dev("partner").cfg.dns=[SG_PUBDNS];
  B.esa("esa","ESA",360,40,"172.16.20.25","255.255.255.0","172.16.20.1",[SG_PUBDNS]);
  B.mkNet("Tokyo-HQ",{vlans:[{id:1,name:"Default",subnet:"192.168.128.0/24",mxip:"192.168.128.1",vpn:false}]});
  B.mkNet("Nagoya-Branch",{vlans:[{id:1,name:"Default",subnet:"192.168.128.0/24",mxip:"192.168.128.1",vpn:false}]});
  B.mkDev("mx","hqmx","HQ-MX",860,250,SG_SER.hq,{ip:"203.0.113.38",mask:"255.255.255.252",gw:"203.0.113.37",dns:SG_PUBDNS},null);
  B.mkDev("mx","ngymx","NGY-MX",1840,200,SG_SER.mx,{ip:"203.0.113.34",mask:"255.255.255.252",gw:"203.0.113.33",dns:SG_PUBDNS},null);
  B.mkDev("ms","ngyms","NGY-MS",1840,360,SG_SER.ms,{ip:"10.3.99.2",mask:"255.255.255.0",gw:"10.3.99.1",dns:SG_PUBDNS},null);
  B.dev("pc","ngypc1","NGY-PC1",1760,500); B.linux("ngyagt","NGY-AGT",1920,500,null,null,null);
  B.win("dns1","DNS1",820,800,null,null,null,"srv",null); B.linux("mail1","MAIL1",930,800,null,null,null);
  B.wsa("wsa","WSA",1040,800,"10.1.100.40","255.255.255.0","10.1.100.1",["10.1.100.10"]);
  B.sna("sna","SNA",1150,800,"10.1.100.50","255.255.255.0","10.1.100.1"); B.linux("teagthq","TE-AGT-HQ",1260,800,null,null,null);
  B.win("pc2","PC2",420,660,null,null,null,"cli",null); N.dev("pc2").cfg.dhcp={on:true,srv:null};
  B.links([["pdns","Ethernet0","inet","port8"],["secloud","Ethernet0","inet","port9"],["websites","Ethernet0","inet","port10"],["mkcloud","Ethernet0","inet","port11"],["tecloud","Ethernet0","inet","port12"],
    ["partner","Ethernet0","inet","port13"],["hqmx","GigabitEthernet0/0","inet","port14"],["ngymx","GigabitEthernet0/0","inet","port15"],
    ["hqfw","Ethernet1/4","esa","Ethernet0"],["hqmx","GigabitEthernet0/1","core","GigabitEthernet1/0/3"],
    ["srvsw","FastEthernet0/5","dns1","Ethernet0"],["srvsw","FastEthernet0/6","mail1","Ethernet0"],["srvsw","FastEthernet0/7","wsa","Ethernet0"],["srvsw","FastEthernet0/8","sna","Ethernet0"],["srvsw","GigabitEthernet0/2","teagthq","Ethernet0"],
    ["stk","GigabitEthernet1/0/6","pc2","Ethernet0"],
    ["ngymx","GigabitEthernet0/1","ngyms","GigabitEthernet0/1"],["ngyms","FastEthernet0/1","ngypc1","Ethernet0"],["ngyms","FastEthernet0/2","ngyagt","Ethernet0"]]);
  B.winSet("pdns",{host:"PUB-DNS",tz:"Tokyo Standard Time",feat:{"DNS":true,"RSAT-DNS-Server":true}}); B.winSet("dns1",{host:"DNS1",tz:"Tokyo Standard Time"}); B.winSet("pc2",{host:"PC2"});
  B.winPs("pc2",["mkdir C:\\Users\\admin\\Downloads"]);
  N.recompute(); }
/* ---------- インターネット側（契約先・取引先）の設定。配置のみでも入っている ---------- */
function sgProvider(B){ const N=B.net, Z=function(z,recs){ return ["Add-DnsServerPrimaryZone -Name "+z+" -ZoneFile "+z+".dns"].concat(recs); }, A=function(z,n,ip){ return "Add-DnsServerResourceRecordA -ZoneName "+z+" -Name "+n+" -IPv4Address "+ip; };
  let ps=Z(SE_DOM,SE_HOSTS.map(function(h){ return A(SE_DOM,h.split(".")[0],"198.18.20.10"); }));
  WSA_DOMS.forEach(function(z){ ps=ps.concat(Z(z,[A(z,"\"@\"","198.18.80.80")].concat(z==="dl.example"?[]:[A(z,"www","198.18.80.80")]))); });
  ps=ps.concat([A("partner.example","mx","198.18.25.25"),"Add-DnsServerResourceRecordMX -ZoneName partner.example -Name \"@\" -MailExchange mx.partner.example -Preference 10"]);
  ps=ps.concat(Z("thousandeyes.com",[A("thousandeyes.com","c1","198.18.60.60"),A("thousandeyes.com","downloads","198.18.60.60")]));
  ps=ps.concat(Z("minato.example",[A("minato.example","www","203.0.113.5"),A("minato.example","mail","203.0.113.6"),"Add-DnsServerResourceRecordMX -ZoneName minato.example -Name \"@\" -MailExchange mail.minato.example -Preference 10"]));
  B.winPs("pdns",ps);
  B.lxPkgs("partner",["postfix","s-nail"]);
  B.lx("partner",["useradd -m tanaka","postconf -e 'inet_interfaces = all'","postconf -e 'mydomain = partner.example'","postconf -e 'mydestination = $myhostname, localhost.$mydomain, localhost, partner.example'","systemctl enable --now postfix","firewall-cmd --permanent --add-service=smtp","firewall-cmd --reload"]);
  B.lxFile("partner","/home/tanaka/invoice_2026.exe",SE_SAMPLES["/tools/invoice_2026.exe"]); B.lxFile("partner","/home/tanaka/report_q3.pdf",SE_SAMPLES["/tools/report_q3.pdf"]);
  const T=ESAC(N.dev("esa").cfg); T.rdns={"198.18.25.25":"mx.partner.example","10.1.100.25":"mail1.minato.local"};
  N.recompute(); }
/* ---------- 完成形 ---------- */
function sgCfg(k){ const t=SG_CFG[k]; if(t==null) throw new Error("SG_CFG に "+k+" がない"); return t; }
function sgLines(k){ return sgCfg(k).split("\n"); }
/* Linux の行を 1 つの端末で流す。a は、その行で聞かれたときに答える値（順に） */
/* 組み立ての端末：待ち時間のあるコマンド（ansible-galaxy・ssh-keyscan・ansible-playbook など）も、その場で終わらせる。
   組み立てたネットワークはあとでデータに書き出して開き直すので、あとから終わる処理は残らない */
function sgNow(v){ return {then:function(f,g){ try{ const r=f?f(v):v; return (r&&typeof r.then==="function")?r:sgNow(r); }catch(e){ if(g) return sgNow(g(e)); throw e; } }}; }
function sgLx(B,id,lines){ const s=new LxShell(B.net,id,{remote:true}); s.silent=true; s.noHist=true;
  const sl0=sleep; sleep=function(){ return sgNow(); };
  try{
  /* dnf install は入れたあとの形にする（依存パッケージも） */
  lines.forEach(function(x){ const l=Array.isArray(x)?x[0]:x, ans=Array.isArray(x)?x.slice(1):[];
    const m=/^(?:sudo )?dnf (?:-y )?install (?:-y )?(.+)$/.exec(l);
    if(m&&!s.here){ const L=lxOf(B.net.dev(id)), all=[]; m[1].trim().split(/\s+/).filter(function(n){ return !/^-/.test(n); }).forEach(function(n){ lxDeps(L,n,[]).concat([n]).forEach(function(d){ if(all.indexOf(d)<0) all.push(d); }); }); B.net.lxInstall(id,all); return; }
    s.submit(l); let g=0; while(s.pend&&ans.length&&g++<6) s.submit(ans.shift()); });
  } finally { sleep=sl0; }
  return s; }
function sgDone(B){ const N=B.net, SK=(typeof window!=="undefined"&&window.SG_SKIP)||{};
  /* ---- 1 本社 LAN（FL-STK のプライオリティは設定の前に。設定の後は console にログインが要る） ---- */
  B.cli("stk",["enable","switch 1 priority 15","switch 2 priority 14"],"");
  B.conf("core",[SG_COMMON("CORE-9400"),sgCfg("CORE-9400"),sgCfg("CORE-9400#2"),sgCfg("CORE-9400#3")].join("\n"));
  B.conf("stk",[SG_COMMON("FL-STK"),sgCfg("FL-STK"),sgCfg("FL-STK#2")].join("\n"));
  B.conf("srvsw",[SG_COMMON("HQ-SRVSW"),sgCfg("HQ-SRVSW"),sgCfg("HQ-SRVSW#2")].join("\n"));
  B.pc("adm1","10.1.99.100","255.255.255.0","10.1.99.1");
  /* ---- 2 境界 ---- */
  B.cli("hqfw",["enable"].concat(sgLines("HQ-FW"),sgLines("HQ-FW#2")),"");
  B.cli("hqlb",["admin"].concat(sgLines("HQ-LB")),"y");
  B.conf("dmzsw",[SG_COMMON("HQ-DMZSW"),sgCfg("HQ-DMZSW")].join("\n"));
  B.pc("web1","172.16.10.11","255.255.255.0","172.16.10.1"); B.pc("web2","172.16.10.12","255.255.255.0","172.16.10.1"); B.pc("ext","192.0.2.2","255.255.255.252","192.0.2.1");
  N.recompute();
  /* ---- 3 DC（APIC の画面と FTD の画面で設定して展開） ---- */
  (function(){ const P=N.dev("apic1").aci.pol, sn=function(id){ return N.dev(id).aci.sn; };
    P.nodes=[{sn:sn("l101"),id:101,name:"leaf101",role:"leaf"},{sn:sn("s201"),id:201,name:"spine201",role:"spine"},{sn:sn("l102"),id:102,name:"leaf102",role:"leaf"}];
    P.bgp={asn:65010,rr:[201]};
    P.access={pools:[{name:"MINATO-VLANS",alloc:"static",from:1000,to:1099}],doms:[{name:"MINATO-PHYS",type:"phys",pool:"MINATO-VLANS"},{name:"MINATO-L3",type:"l3",pool:"MINATO-VLANS"}],
      aaeps:[{name:"MINATO-AAEP",doms:["MINATO-PHYS","MINATO-L3"]}],ipgs:[{name:"MINATO-PORTS",aaep:"MINATO-AAEP",type:"access"}],
      sels:[{name:"SRV-PORTS",nodes:"101-101",ports:"1-1",ipg:"MINATO-PORTS"},{name:"L3OUT-PORTS",nodes:"102-102",ports:"10-10",ipg:"MINATO-PORTS"}]};
    P.tenants=P.tenants.filter(function(t){ return t.name!=="MINATO"; });
    P.tenants.push({name:"MINATO",vrfs:[{name:"PROD",enforce:true}],
      bds:[{name:"APP-BD",vrf:"PROD",routing:true,subnets:[{gw:"10.10.10.1/24",pub:true}],l3outs:["L3OUT-DCFW"]}],
      aps:[{name:"BIZ",epgs:[{name:"APP",bd:"APP-BD",doms:["MINATO-PHYS"],paths:[{node:101,port:"eth1/1",encap:1010,mode:"untagged"}],prov:["APP-SVC"],cons:[]}]}],
      contracts:[{name:"APP-SVC",subjects:[{name:"app",filters:["HTTPS","icmp"]}]}],
      filters:[{name:"HTTPS",entries:[{name:"https",proto:"tcp",dport:"443"}]}],
      l3outs:[{name:"L3OUT-DCFW",vrf:"PROD",dom:"MINATO-L3",proto:"ospf",area:"0",nodes:[{node:102,rid:"10.0.255.102"}],ifs:[{node:102,port:"eth1/10",mode:"routed",ip:"10.0.4.1/30"}],
        eepgs:[{name:"CAMPUS",subnets:[{ip:"0.0.0.0/0",sec:true}],prov:[],cons:["APP-SVC"]}]}]});
    N.recompute(); N.recompute(); })();
  (function(){ const dv=N.dev("dcfw"), F=ftdPend(dv);
    Object.assign(F.ifs["Ethernet1/1"],{on:true,nameif:"campus",zone:"CAMPUS",ip:"10.0.3.1/30"}); Object.assign(F.ifs["Ethernet1/2"],{on:true,nameif:"dc",zone:"DC",ip:"10.0.4.2/30"});
    F.rules=[{id:1,name:"Allow-HTTPS-to-DC",sz:"CAMPUS",dz:"DC",src:"10.0.0.0/8",dst:"10.10.10.0/24",svc:"tcp/443",act:"allow"},{id:2,name:"Allow-Monitoring-ICMP",sz:"CAMPUS",dz:"DC",src:"10.1.100.0/24",dst:"10.10.10.0/24",svc:"icmp",act:"allow"}];
    F.seq=3; F.def="block"; F.ospf={on:true,pid:"1",rid:"10.0.255.21",nets:[{net:"10.0.3.0/30",area:"0"},{net:"10.0.4.0/30",area:"0"}],rc:false,rs:false,dio:false};
    ftdDeploy(dv); N.recompute(); })();
  B.pc("dcapp1","10.10.10.11","255.255.255.0","10.10.10.1");
  /* ---- 4 大阪支店（NFVIS で VM を作る） ---- */
  N.dev("nfv1").nfv.nets.push({name:"service-net",br:"service-br",ports:[],vlan:null});
  N.nfvDeploy("nfv1",{id:"osavr1",img:"c8000v",flv:"c8000v-small",name:"OSA-VR1",nics:{GigabitEthernet1:"wan-net",GigabitEthernet2:"service-net"},x:1240,y:860});
  N.nfvDeploy("nfv1",{id:"osafw1",img:"asav",flv:"ASAv10",name:"OSA-FW1",nics:{"GigabitEthernet0/0":"service-net","GigabitEthernet0/1":"lan-net"},x:1400,y:900});
  N.recompute();
  B.conf("osavr1",[SG_COMMON("OSA-VR1"),sgCfg("OSA-VR1")].join("\n"));
  B.cli("osafw1",["enable"].concat(sgLines("OSA-FW1")),"");
  B.pc("osapc","10.2.10.10","255.255.255.0","10.2.10.1");
  /* ---- 5 AWS（コンソールで VPC・VPN を作り、ダウンロードした設定を HQ-WAN に） ---- */
  (function(){ const P=N.dev("vpcp").aws; P.name="prod-vpc"; P.cidr="10.100.0.0/16";
    P.subnets=[{id:"subnet-1",name:"public",cidr:"10.100.0.0/24",az:0,rt:"rtb-2"},{id:"subnet-2",name:"app",cidr:"10.100.1.0/24",az:0,rt:"rtb-3"}];
    P.rts=[{id:"rtb-1",name:"main",main:true,routes:[],prop:false},{id:"rtb-2",name:"public-rt",main:false,routes:[{dst:"0.0.0.0/0",tgt:"igw"}],prop:false},
      {id:"rtb-3",name:"app-rt",main:false,routes:[{dst:"10.0.0.0/8",tgt:"tgw"},{dst:"0.0.0.0/0",tgt:"eni:eni2"}],prop:false}];
    P.sgs=[{id:"sg-1",name:"default",rules:[{proto:"all",port:"",src:"sg:sg-1"}]},{id:"sg-2",name:"c8kv-public",rules:[]},{id:"sg-3",name:"c8kv-nat",rules:[{proto:"all",port:"",src:"10.100.1.0/24"}]},
      {id:"sg-4",name:"app",rules:[{proto:"icmp",port:"",src:"10.0.0.0/8"},{proto:"tcp",port:"22",src:"10.1.99.0/24"}]}]; P.seq=5; N.recompute();
    Object.assign(P.enis.eni1,{subnet:"subnet-1",ip:null,sgs:["sg-2"],eip:"203.0.113.16"}); Object.assign(P.enis.eni2,{subnet:"subnet-2",ip:null,sgs:["sg-3"],sdc:false}); Object.assign(P.enis.eni3,{subnet:"subnet-2",ip:null,sgs:["sg-4"]});
    const O=N.dev("vpco").aws; O.name="old-vpc"; O.cidr="10.101.0.0/16"; O.subnets=[{id:"subnet-1",name:"old-a",cidr:"10.101.1.0/24",az:0,rt:null}]; N.recompute();
    O.enis.eni1.subnet="subnet-1"; O.enis.eni1.ip=null; O.rts[0].prop=true; O.sgs[0].rules.push({proto:"icmp",port:"",src:"10.1.0.0/16"},{proto:"tcp",port:"22",src:"10.1.99.0/24"});
    N.recompute(); })();
  const vt=N.awsNewVpn("tgw1","198.51.100.2",65000); N.recompute(); const vv=N.awsNewVpn("vgw1","198.51.100.2",65000); N.recompute();
  const aws=function(gw,v,base){ let inB=false; return N.awsCgwConfig(gw,v.id,{base:base}).filter(function(l){ if(/^!/.test(l)) return false; if(/^router bgp/.test(l)) inB=true; else if(/^\S/.test(l)) inB=false; return !(inB&&/^\s*network /.test(l)); }); };
  B.conf("hqwan",[SG_COMMON("HQ-WAN"),sgCfg("HQ-WAN")].concat(aws("tgw1",vt,0),aws("vgw1",vv,2)).join("\n"));
  N.recompute();
  B.conf("c8k1",sgCfg("C8KV1"));
  N.recompute();
  N.dhcpRenew("pc1"); N.recompute();
  /* ---- 6 監視と自動化 ---- */
  [["nfc1","1"],["nnmi1","2"],["im1","3"]].forEach(function(x){ sgLx(B,x[0],sgLines("NFC1・NNMI1・JP1IM1").map(function(l){ return l.replace("10.1.100.3x","10.1.100.3"+x[1]); })); });
  sgLx(B,"nnmi1",sgLines("NNMI1")); sgLx(B,"im1",sgLines("JP1IM1"));
  (function(){ const L=lxOf(N.dev("nnmi1")), D=nnmDb(L); D.comms=["Mn#Ro2026"]; D.fwd={on:true,host:"10.1.100.33",min:2,sync:true}; N.recompute(); N.nnmLoadSeeds("nnmi1",["10.0.255.11"]); })();
  sgLx(B,"ops1",sgLines("OPS1").filter(function(l){ return !/^ansible-vault encrypt|^ansible-playbook|^ls backup/.test(l); }).concat([["ansible-vault encrypt group_vars/ios/vault.yml","Minato#Vlt26","Minato#Vlt26"]]));
  N.recompute();
  /* ---- 7 社内 DNS ---- */
  /* Install-WindowsFeature は待ち時間のあるコマンドなので、組み立てでは役割を直接入れる */
  if(!SK.dns1){ const dl=sgLines("DNS1"); B.winPs("dns1",dl.filter(function(l){ return !/^Install-WindowsFeature/.test(l)&&!/^Add-DnsServer|^Set-DnsServer/.test(l); })); B.winSet("dns1",{feat:{"DNS":true,"RSAT-DNS-Server":true}}); N.recompute(); B.winPs("dns1",dl.filter(function(l){ return /^Add-DnsServer|^Set-DnsServer/.test(l); })); }
  /* ---- 8 メール ---- */
  if(!SK.mail1) sgLx(B,"mail1",sgLines("MAIL1"));
  B.esaDo("esa","ratAdd",{dom:"minato.example"}); B.esaDo("esa","routeAdd",{dom:"minato.example",dest:"10.1.100.25"}); B.esaDo("esa","sndAdd",{group:"RELAYLIST",snd:"10.1.100.25"});
  B.esaDo("esa","polSet",{as:true,asAct:"quarantine",av:true,amp:true,ampAct:"drop"}); B.esaDo("esa","commit");
  /* ---- 9 Web のプロキシ ---- */
  B.wsaDo("wsa","idAdd",{name:"ID.HQ",subs:"10.1.10.0/24"}); B.wsaDo("wsa","apAdd",{name:"AP.HQ",id:"ID.HQ"}); B.wsaDo("wsa","apSet",{name:"AP.HQ",cats:{"Games":"block"},rep:"global",amp:"global"}); B.wsaDo("wsa","commit");
  /* ---- 10 端末の守り ---- */
  B.seDo("secloud","polAdd",{name:"TOKYO-PC",from:"Protect"}); B.seDo("secloud","polSet",{name:"TOKYO-PC",files:"quarantine"}); B.seDo("secloud","grpAdd",{name:"TOKYO-PC",pol:"TOKYO-PC"});
  N.recompute(); N.dhcpRenew("pc2"); N.recompute();
  seInstall(N,N.dev("pc2"),"TOKYO-PC",SEC(N.dev("secloud").cfg).tok);
  /* ---- 11 名古屋営業所（Meraki） ---- */
  B.mkDo("claim",{serial:SG_SER.hq,net:"Tokyo-HQ"}); B.mkDo("claim",{serial:SG_SER.mx,net:"Nagoya-Branch"}); B.mkDo("claim",{serial:SG_SER.ms,net:"Nagoya-Branch"});
  B.mkDo("vlanSet",{net:"Tokyo-HQ",id:1,name:"Default",subnet:"10.0.6.0/29",mxip:"10.0.6.1"});
  B.mkDo("routeAdd",{net:"Tokyo-HQ",name:"HQ-LAN",subnet:"10.1.0.0/16",gw:"10.0.6.2",vpn:true}); B.mkDo("routeAdd",{net:"Tokyo-HQ",name:"DC",subnet:"10.10.0.0/16",gw:"10.0.6.2",vpn:true});
  B.mkDo("vpnSet",{net:"Tokyo-HQ",mode:"hub",hubs:[]});
  B.mkDo("vlanSet",{net:"Nagoya-Branch",id:1,name:"Default",subnet:"10.3.99.0/24",mxip:"10.3.99.1"});
  B.mkDo("vlanAdd",{net:"Nagoya-Branch",id:10,name:"Users",subnet:"10.3.10.0/24",mxip:"10.3.10.1",vpn:true});
  B.mkDo("vpnSet",{net:"Nagoya-Branch",mode:"spoke",hubs:["Tokyo-HQ"]});
  B.mkDo("portSet",{serial:SG_SER.ms,port:"1-2",type:"access",vlan:10});
  B.pc("ngypc1","10.3.10.21","255.255.255.0","10.3.10.1");
  N.recompute(); mkSync(N); N.recompute();
  /* ---- 12 通信の分析（CORE-9400 の EXP-SNA は 1 で入れた） ---- */
  B.snaDo("sna","grpAdd",{name:"HQ-Users",cidrs:"10.1.10.0/24"}); B.snaDo("sna","grpAdd",{name:"DC-Servers",cidrs:"10.10.10.0/24"});
  B.snaDo("sna","cseAdd",{name:"SSH-to-DC",src:"HQ-Users",dst:"DC-Servers",proto:"tcp",port:"22"});
  /* ---- 13 見え方の監視 ---- */
  /* IP は端末で、エージェントはインストーラーを流したあとと同じ形に（組み立ての端末ではスクリプトの終わりを待てないため） */
  if(!SK.te) [["teagthq","TE-AGT-HQ"],["ngyagt","NGY-AGT"]].forEach(function(x){ sgLx(B,x[0],sgLines(x[1]).filter(function(l){ return /^nmcli/.test(l); })); N.recompute(); teInstalled(B,x[0],TE_TOKEN); });
  N.recompute(); teSync(N);
  B.teDo("testAdd",{name:"DC-APP",type:"a2s",target:"10.10.10.11",port:443,interval:2,agents:["te-agt-hq","ngy-agt"]});
  B.teDo("testAdd",{name:"PUBLIC-WEB",type:"http",target:"https://www.minato.example/",interval:2,agents:["Tokyo, Japan"]});
  N.recompute(); N.recompute(); }
/* ---------- テンプレート ---------- */
(function(){ const T=TEMPLATES.filter(function(t){ return t.id==="odai11"; })[0]; if(!T) return; const b0=T.build;
  T._oldName=T.name; T._renum=1; T.name="お題 255 総合演習（配置のみ）";
  T.desc="お題 255 の全社ネットワーク（本社 LAN・ASA と IPCOM・FTD と ACI・HQ-WAN・NFVIS の大阪支店・AWS・監視サーバーと、社内 DNS・メール（Secure Email）・Web のプロキシ（Secure Web）・端末の守り（Secure Endpoint）・Meraki の名古屋営業所・NetFlow の分析（Secure Network Analytics）・ThousandEyes）を配線だけした状態です。"+
    "インターネット側（PUB-DNS・各社のクラウド・取引先のメールサーバー・Web サイト）は設定済みです。支店の OSA-VR1・OSA-FW1 は NFVIS でデプロイするところから、ほかもすべて自分で設定します。手順は「総合演習 手順書」タブ。";
  T.build=function(B){ b0.apply(this,arguments); sgPlace(B); sgProvider(B); };
  T.notes=odaiNote(-260,40,["お題 255 総合演習","機器の配置と配線だけ済んでいます。","お題集の「総合演習 手順書」の順に","区切りながら設定します","","① 本社 LAN ② 境界 ③ DC ④ 大阪支店","⑤ AWS ⑥ 監視と自動化 ⑦ 社内 DNS","⑧ メール ⑨ Web のプロキシ ⑩ 端末の守り","⑪ 名古屋営業所 ⑫ 通信の分析 ⑬ 見え方の監視"]);
  const i=TEMPLATES.indexOf(T);
  TEMPLATES.splice(i+1,0,{id:"odai255",_renum:1,name:"お題 255 総合演習（完成形）",tag:"お題",saved:true,
    desc:"お題 255 を「総合演習 手順書」（と解答例）どおりに最後まで設定した形です。答え合わせや、障害を入れて切り分けの練習をするときの土台に使います。",
    build:function(B){ T.build(B); sgDone(B); },
    notes:odaiNote(-260,40,["お題 255 総合演習（完成形）","手順書どおりに全部の設定が入っています。","確かめる項目は「試験項目一覧_総合演習.xlsx」"])}); })();
