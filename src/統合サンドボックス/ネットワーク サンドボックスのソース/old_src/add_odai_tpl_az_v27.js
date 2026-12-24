/* =====================================================================
   Azure 編：お題 202〜209 の共通部品とテンプレート
   オンプレ：INTERNET・R1（198.51.100.2、LAN 192.168.1.0/24 を NAT）・管理端末 ADMIN（Rocky Linux 9・Azure CLI、サインイン済み）
   Azure：サブスクリプション Minato-Azure（東日本）。お題ごとにリソース グループ rg-odaiNNN
   azStartNNN＝お題の始まりの状態、azDoneNNN＝解答例どおりに仕上げた状態（障害対応 207〜209 の土台）
   ===================================================================== */
var AZ_PW="Minato#Azure2026", AZ_PSK="MinatoVpnKey2026", AZ_ST207="stminato207lab";
function azOdaiBase(B,o){ o=o||{}; const N=B.net; B.inet("inet","INTERNET",o.ix!=null?o.ix:560,o.iy!=null?o.iy:40);
  B.dev("router","r1","R1",o.rx!=null?o.rx:140,o.ry!=null?o.ry:40); B.linux("admin","ADMIN",o.ax!=null?o.ax:140,o.ay!=null?o.ay:220,"192.168.1.10","255.255.255.0","192.168.1.1");
  B.link("r1","GigabitEthernet0/0","inet","port1"); B.link("r1","GigabitEthernet0/1","admin","Ethernet0");
  B.conf("r1","hostname R1\nno ip domain-lookup\ninterface GigabitEthernet0/0\n description to INTERNET\n ip address 198.51.100.2 255.255.255.0\n ip nat outside\n no shutdown\ninterface GigabitEthernet0/1\n description LAN\n ip address 192.168.1.1 255.255.255.0\n ip nat inside\n no shutdown\naccess-list 1 permit 192.168.1.0 0.0.0.255\nip nat inside source list 1 interface GigabitEthernet0/0 overload\nip route 0.0.0.0 0.0.0.0 198.51.100.1");
  const ad=N.dev("admin"); ad.cfg.dns=["8.8.8.8"]; B.lxSet("admin",{host:"admin.minato.local"}); B.lxPkg("admin",["azure-cli","bind-utils"]);
  B.lxFile("admin","/root/.azure/azureProfile.json",JSON.stringify({installationId:"6b0f1c2d-3e4a-4b5c-8d6e-7f8091a2b3c4",subscriptions:azCliProfile()}),{o:"root",g:"root",m:"600"});
  B.lxFile("admin","/root/.azure/config","[cloud]\nname = AzureCloud\n\n[core]\noutput = json\n",{o:"root",g:"root",m:"600"});
  const X=azx(N); X.portal={user:AZ.user,ip:"198.51.100.2"}; X.log=[]; N.recompute(); }
function azChk(r){ if(r&&r.err) throw new Error("テンプレートの組み立て："+r.err+" "+r.msg); return r; }
function azTVm(N,rg,name,vnet,sub,o){ o=o||{}; return azChk(AZOP.vmCreate(N,Object.assign({rg:rg,name:name,vnet:vnet,subnet:sub,nsg:"",pip:"",user:"azureuser",auth:"password",pw:AZ_PW},o))); }
function azTNginx(N,rg,vm){ const R=azFind(N,"vm",vm,rg), d=azVmDev(N,R); ubuInstall(N,d,"nginx"); lxWrite(N,d,"/var/www/html/index.html",vm+"\n"); }
/* ---------- 203（故障試験の土台） ---------- */
function azDone203(N){ const g="rg-odai203"; azChk(AZOP.rgCreate(N,{name:g}));
  azChk(AZOP.vnetCreate(N,{rg:g,name:"vnet-odai203",addr:["10.203.0.0/16"],subnets:[{name:"snet-web",prefix:"10.203.1.0/24"},{name:"snet-db",prefix:"10.203.2.0/24"}]}));
  azChk(AZOP.nsgCreate(N,{rg:g,name:"nsg-web"})); azChk(AZOP.nsgCreate(N,{rg:g,name:"nsg-db"}));
  azChk(AZOP.ruleSet(N,{rg:g,nsg:"nsg-web",name:"Allow-HTTP",pri:100,dir:"Inbound",acc:"Allow",proto:"Tcp",src:["Internet"],sport:["*"],dst:["*"],dport:["80"]}));
  azChk(AZOP.ruleSet(N,{rg:g,nsg:"nsg-web",name:"Allow-SSH-Office",pri:110,dir:"Inbound",acc:"Allow",proto:"Tcp",src:["198.51.100.2"],sport:["*"],dst:["*"],dport:["22"]}));
  azChk(AZOP.ruleSet(N,{rg:g,nsg:"nsg-db",name:"Allow-SSH-Web",pri:100,dir:"Inbound",acc:"Allow",proto:"Tcp",src:["10.203.1.0/24"],sport:["*"],dst:["*"],dport:["22"]}));
  azChk(AZOP.ruleSet(N,{rg:g,nsg:"nsg-db",name:"Deny-Web-Other",pri:110,dir:"Inbound",acc:"Deny",proto:"*",src:["10.203.1.0/24"],sport:["*"],dst:["*"],dport:["*"]}));
  azChk(AZOP.subnetUpdate(N,{rg:g,vnet:"vnet-odai203",name:"snet-web",nsg:"nsg-web"})); azChk(AZOP.subnetUpdate(N,{rg:g,vnet:"vnet-odai203",name:"snet-db",nsg:"nsg-db"}));
  azTVm(N,g,"vm-web1","vnet-odai203","snet-web",{pip:"pip-vm-web1"}); azTVm(N,g,"vm-db1","vnet-odai203","snet-db"); azTNginx(N,g,"vm-web1");
  azChk(AZOP.basCreate(N,{rg:g,name:"vnet-odai203-bastion",vnet:"vnet-odai203",sku:"Developer"})); }
/* ---------- 204 ---------- */
function azStart204(N){ const g="rg-odai204"; azChk(AZOP.rgCreate(N,{name:g}));
  azChk(AZOP.vnetCreate(N,{rg:g,name:"vnet-odai204",addr:["10.204.0.0/16"],subnets:[{name:"snet-web",prefix:"10.204.1.0/24"}]}));
  azChk(AZOP.nsgCreate(N,{rg:g,name:"nsg-web"})); azChk(AZOP.subnetUpdate(N,{rg:g,vnet:"vnet-odai204",name:"snet-web",nsg:"nsg-web"}));
  azTVm(N,g,"vm-web1","vnet-odai204","snet-web"); azTVm(N,g,"vm-web2","vnet-odai204","snet-web"); azLog(N,"テンプレートの準備（お題 204）","/subscriptions/"+AZ.sub+"/resourceGroups/"+g); }
function azDone204(N){ const g="rg-odai204"; azStart204(N);
  azChk(AZOP.pipCreate(N,{rg:g,name:"pip-natgw"})); azChk(AZOP.natCreate(N,{rg:g,name:"natgw-odai204",pips:["pip-natgw"]})); azChk(AZOP.subnetUpdate(N,{rg:g,vnet:"vnet-odai204",name:"snet-web",nat:"natgw-odai204"}));
  azTNginx(N,g,"vm-web1"); azTNginx(N,g,"vm-web2");
  azChk(AZOP.pipCreate(N,{rg:g,name:"pip-lb"})); azChk(AZOP.lbCreate(N,{rg:g,name:"lb-web",fe:"fe-web",pip:"pip-lb",pool:"bepool-web"}));
  ["vm-web1","vm-web2"].forEach(function(v){ azChk(AZOP.lbPoolMember(N,{rg:g,lb:"lb-web",pool:"bepool-web",nic:v+"VMNic"})); });
  azChk(AZOP.lbProbe(N,{rg:g,lb:"lb-web",name:"hp-http",proto:"Http",port:80,path:"/",interval:5}));
  azChk(AZOP.lbRule(N,{rg:g,lb:"lb-web",name:"rule-http",fe:"fe-web",pool:"bepool-web",probe:"hp-http",proto:"Tcp",fport:80,bport:80,reset:true,noSnat:true}));
  azChk(AZOP.lbNatRule(N,{rg:g,lb:"lb-web",name:"nat-ssh-web1",fe:"fe-web",proto:"Tcp",fport:50001,bport:22,nic:"vm-web1VMNic"}));
  azChk(AZOP.lbNatRule(N,{rg:g,lb:"lb-web",name:"nat-ssh-web2",fe:"fe-web",proto:"Tcp",fport:50002,bport:22,nic:"vm-web2VMNic"}));
  azChk(AZOP.ruleSet(N,{rg:g,nsg:"nsg-web",name:"Allow-HTTP",pri:100,dir:"Inbound",acc:"Allow",proto:"Tcp",src:["Internet"],sport:["*"],dst:["*"],dport:["80"]}));
  azChk(AZOP.ruleSet(N,{rg:g,nsg:"nsg-web",name:"Allow-SSH-Office",pri:110,dir:"Inbound",acc:"Allow",proto:"Tcp",src:["198.51.100.2"],sport:["*"],dst:["*"],dport:["22"]})); }
/* ---------- 205 ---------- */
function azStart205(N){ const g="rg-odai205"; azChk(AZOP.rgCreate(N,{name:g}));
  azChk(AZOP.vnetCreate(N,{rg:g,name:"vnet-hub",addr:["10.205.0.0/16"],subnets:[{name:"AzureFirewallSubnet",prefix:"10.205.1.0/26"}]}));
  azChk(AZOP.vnetCreate(N,{rg:g,name:"vnet-spoke1",addr:["10.215.0.0/16"],subnets:[{name:"snet-app",prefix:"10.215.1.0/24"}]}));
  azChk(AZOP.vnetCreate(N,{rg:g,name:"vnet-spoke2",addr:["10.225.0.0/16"],subnets:[{name:"snet-app",prefix:"10.225.1.0/24"}]}));
  azTVm(N,g,"vm-spoke1","vnet-spoke1","snet-app"); azTVm(N,g,"vm-spoke2","vnet-spoke2","snet-app"); azLog(N,"テンプレートの準備（お題 205）","/subscriptions/"+AZ.sub+"/resourceGroups/"+g); }
function azDone205(N){ const g="rg-odai205"; azStart205(N);
  ["spoke1","spoke2"].forEach(function(s){ azChk(AZOP.peeringCreate(N,{rg:g,vnet:"vnet-hub",name:"peer-hub-"+s,remote:"vnet-"+s,remoteRg:g,fwd:true})); azChk(AZOP.peeringCreate(N,{rg:g,vnet:"vnet-"+s,name:"peer-"+s+"-hub",remote:"vnet-hub",remoteRg:g,fwd:true})); });
  azChk(AZOP.fwpCreate(N,{rg:g,name:"fwp-odai205",sku:"Standard"})); azChk(AZOP.pipCreate(N,{rg:g,name:"pip-fw"}));
  azChk(AZOP.fwCreate(N,{rg:g,name:"fw-odai205",vnet:"vnet-hub",pip:"pip-fw",policy:"fwp-odai205",sku:"Standard"})); const fpip=azFind(N,"pip","pip-fw",g).p.ip;
  const P={rg:g,policy:"fwp-odai205"};
  azChk(AZOP.rcgSet(N,Object.assign({name:"DefaultDnatRuleCollectionGroup",pri:100},P))); azChk(AZOP.rcgSet(N,Object.assign({name:"DefaultNetworkRuleCollectionGroup",pri:200},P))); azChk(AZOP.rcgSet(N,Object.assign({name:"DefaultApplicationRuleCollectionGroup",pri:300},P)));
  azChk(AZOP.collSet(N,Object.assign({rcg:"DefaultDnatRuleCollectionGroup",name:"dnat-ssh",pri:100,kind:"Dnat",action:"Dnat"},P)));
  azChk(AZOP.fwRuleSet(N,Object.assign({rcg:"DefaultDnatRuleCollectionGroup",coll:"dnat-ssh",name:"ssh-spoke1",src:["198.51.100.2"],dst:[fpip],ports:["50022"],protos:["TCP"],tAddr:"10.215.1.4",tPort:"22"},P)));
  azChk(AZOP.collSet(N,Object.assign({rcg:"DefaultNetworkRuleCollectionGroup",name:"net-spoke",pri:200,kind:"Network",action:"Allow"},P)));
  azChk(AZOP.fwRuleSet(N,Object.assign({rcg:"DefaultNetworkRuleCollectionGroup",coll:"net-spoke",name:"allow-spoke-icmp-ssh",src:["10.215.0.0/16","10.225.0.0/16"],dst:["10.215.0.0/16","10.225.0.0/16"],ports:["22"],protos:["TCP","ICMP"]},P)));
  azChk(AZOP.collSet(N,Object.assign({rcg:"DefaultApplicationRuleCollectionGroup",name:"app-web",pri:300,kind:"Application",action:"Allow"},P)));
  azChk(AZOP.fwRuleSet(N,Object.assign({rcg:"DefaultApplicationRuleCollectionGroup",coll:"app-web",name:"allow-ubuntu",src:["10.215.0.0/16","10.225.0.0/16"],protos:["Http:80","Https:443"],fqdns:["*.ubuntu.com","ifconfig.me"]},P)));
  azChk(AZOP.rtCreate(N,{rg:g,name:"rt-spoke",bgpProp:false})); azChk(AZOP.routeSet(N,{rg:g,rt:"rt-spoke",name:"default-to-fw",prefix:"0.0.0.0/0",type:"VirtualAppliance",nh:azFind(N,"fw","fw-odai205",g).p.ip}));
  ["spoke1","spoke2"].forEach(function(s){ azChk(AZOP.subnetUpdate(N,{rg:g,vnet:"vnet-"+s,name:"snet-app",rt:"rt-spoke"})); }); }
/* ---------- 206 ---------- */
function azStart206(N){ const g="rg-odai206"; azChk(AZOP.rgCreate(N,{name:g}));
  azChk(AZOP.vnetCreate(N,{rg:g,name:"vnet-odai206",addr:["10.206.0.0/16"],subnets:[{name:"snet-app",prefix:"10.206.1.0/24"}]}));
  azChk(AZOP.vnetCreate(N,{rg:g,name:"vnet-odai206-spoke",addr:["10.216.0.0/16"],subnets:[{name:"snet-app",prefix:"10.216.1.0/24"}]}));
  azTVm(N,g,"vm-app1","vnet-odai206","snet-app"); azTVm(N,g,"vm-spoke1","vnet-odai206-spoke","snet-app"); azLog(N,"テンプレートの準備（お題 206）","/subscriptions/"+AZ.sub+"/resourceGroups/"+g); }
function azR1Vpn(pip){ return ["crypto ikev2 proposal AZ-PROP"," encryption aes-cbc-256"," integrity sha256"," group 14","exit","crypto ikev2 policy AZ-POL"," proposal AZ-PROP","exit",
  "crypto ikev2 keyring AZ-KR"," peer AZURE","  address "+pip,"  pre-shared-key "+AZ_PSK," exit","exit",
  "crypto ikev2 profile AZ-PROF"," match identity remote address "+pip+" 255.255.255.255"," authentication remote pre-share"," authentication local pre-share"," keyring local AZ-KR","exit",
  "crypto ipsec transform-set AZ-TS esp-aes 256 esp-sha256-hmac"," mode tunnel","exit","crypto ipsec profile AZ-IPSEC"," set transform-set AZ-TS"," set ikev2-profile AZ-PROF","exit",
  "interface Tunnel1"," description to Azure vgw-odai206"," ip address 192.168.255.1 255.255.255.255"," tunnel source GigabitEthernet0/0"," tunnel destination "+pip," tunnel mode ipsec ipv4"," tunnel protection ipsec profile AZ-IPSEC","exit",
  "ip route 10.206.255.30 255.255.255.255 Tunnel1",
  "router bgp 65010"," bgp log-neighbor-changes"," neighbor 10.206.255.30 remote-as 65515"," neighbor 10.206.255.30 ebgp-multihop 255"," neighbor 10.206.255.30 update-source Tunnel1"," address-family ipv4"," network 192.168.1.0 mask 255.255.255.0"," neighbor 10.206.255.30 activate"," exit-address-family","exit"]; }
function azDone206(N,B){ const g="rg-odai206"; azStart206(N);
  azChk(AZOP.subnetCreate(N,{rg:g,vnet:"vnet-odai206",name:"GatewaySubnet",prefix:"10.206.255.0/27"}));
  azChk(AZOP.pipCreate(N,{rg:g,name:"pip-vgw"})); azChk(AZOP.vgwCreate(N,{rg:g,name:"vgw-odai206",vnet:"vnet-odai206",pip:"pip-vgw",sku:"VpnGw1AZ",gen:"Generation1",asn:65515,now:true}));
  azChk(AZOP.lngCreate(N,{rg:g,name:"lng-office",gwIp:"198.51.100.2",prefixes:[],asn:65010,bgpIp:"192.168.255.1"}));
  azChk(AZOP.connCreate(N,{rg:g,name:"cn-office",vgw:"vgw-odai206",lng:"lng-office",psk:AZ_PSK,bgp:true,ike:"IKEv2"})); const C=azFind(N,"conn","cn-office",g); if(C) C.p.t0=0;
  B.cli("r1",["enable","configure terminal"].concat(azR1Vpn(azFind(N,"pip","pip-vgw",g).p.ip)).concat(["end","write memory"]));
  azChk(AZOP.peeringCreate(N,{rg:g,vnet:"vnet-odai206",name:"peer-hub-spoke",remote:"vnet-odai206-spoke",remoteRg:g,fwd:true,gwTransit:true}));
  azChk(AZOP.peeringCreate(N,{rg:g,vnet:"vnet-odai206-spoke",name:"peer-spoke-hub",remote:"vnet-odai206",remoteRg:g,fwd:true,useRemote:true})); N.recompute(); }
/* ---------- 207 ---------- */
function azDone207(N,B){ azDone206(N,B); const g="rg-odai207", h="rg-odai206"; azChk(AZOP.rgCreate(N,{name:g}));
  azChk(AZOP.subnetCreate(N,{rg:h,vnet:"vnet-odai206",name:"snet-pe",prefix:"10.206.2.0/24"})); azChk(AZOP.subnetCreate(N,{rg:h,vnet:"vnet-odai206",name:"snet-dnsin",prefix:"10.206.3.0/28",deleg:"Microsoft.Network/dnsResolvers"}));
  azChk(AZOP.stCreate(N,{rg:g,name:AZ_ST207,sku:"Standard_LRS",kind:"StorageV2",pna:"Disabled",anon:false}));
  const V=azFind(N,"vnet","vnet-odai206",h), S=azFind(N,"st",AZ_ST207,g);
  azChk(AZOP.peCreate(N,{rg:g,name:"pe-"+AZ_ST207,vnet:"vnet-odai206",vnetRg:h,subnet:"snet-pe",target:S.id,group:"blob",conn:"pe-"+AZ_ST207,nicName:"pe-"+AZ_ST207+"-nic"}));
  azChk(AZOP.pdzCreate(N,{rg:g,name:"privatelink.blob.core.windows.net"})); azChk(AZOP.pdzLink(N,{rg:g,zone:"privatelink.blob.core.windows.net",name:"link-vnet-odai206",vnet:V.id,reg:false}));
  azChk(AZOP.peZoneGroup(N,{rg:g,pe:"pe-"+AZ_ST207,name:"default",zone:"privatelink.blob.core.windows.net"}));
  azChk(AZOP.pdzCreate(N,{rg:g,name:"minato.internal"})); azChk(AZOP.pdzLink(N,{rg:g,zone:"minato.internal",name:"link-vnet-odai206-reg",vnet:V.id,reg:true}));
  azChk(AZOP.dnsrCreate(N,{rg:g,name:"dnspr-odai207",vnet:"vnet-odai206",vnetRg:h})); azChk(AZOP.dnsrInbound(N,{rg:g,resolver:"dnspr-odai207",name:"in-odai207",subnet:"snet-dnsin"}));
  azChk(AZOP.containerCreate(N,{account:AZ_ST207,rg:g,name:"docs"})); azChk(AZOP.blobPut(N,{account:AZ_ST207,rg:g,container:"docs",name:"hello.txt",text:"hello from on-prem\n"}));
  N.dev("admin").cfg.dns="10.206.3.4"; N.recompute(); }

var ODAI_TPL_AZ=[
{id:"odai203",name:"お題 203 Azure の仮想ネットワーク・NSG・VM（配置のみ）",tag:"お題",desc:"お題集のお題 203 の構成です。オンプレの管理端末 ADMIN（Azure CLI、サインイン済み）と R1（公開 IP 198.51.100.2）。Azure はサブスクリプション Minato-Azure（東日本）だけで、リソースはまだありません。上の「Azure」ボタンでポータルを開きます。",
  build:function(B){ azOdaiBase(B); },
  notes:odaiNote(-300,40,["お題 203 仮想ネットワーク・NSG・VM","","① リソース グループ rg-odai203（東日本）","② 仮想ネットワーク vnet-odai203 10.203.0.0/16","   サブネット snet-web 10.203.1.0/24・snet-db 10.203.2.0/24","③ NSG nsg-web（HTTP はインターネットから、SSH は 198.51.100.2 から）","   NSG nsg-db（SSH は snet-web から、snet-web からのほかの通信は拒否）","④ VM vm-web1（パブリック IP pip-vm-web1）・vm-db1（パブリック IP なし）","⑤ Bastion（Developer）で vm-db1 に入る","⑥ vm-web1 に nginx、ADMIN から curl・ssh","⑦ IP フローの確認・次ホップで通信を確かめる","","ポータル：上の「Azure」ボタン（taro@minato.onmicrosoft.com）"])},
{id:"odai204",name:"お題 204 Azure Load Balancer と NAT ゲートウェイ（配置のみ）",tag:"お題",desc:"お題集のお題 204 の構成です。rg-odai204 に仮想ネットワーク vnet-odai204（snet-web 10.204.1.0/24、プライベート サブネット、NSG nsg-web は規則なし）と VM vm-web1・vm-web2（パブリック IP なし、nginx は未インストール）があります。",
  build:function(B){ azOdaiBase(B); azStart204(B.net); B.net.recompute(); },
  notes:odaiNote(-300,40,["お題 204 Load Balancer と NAT ゲートウェイ","","① NAT ゲートウェイ natgw-odai204（pip-natgw）→ snet-web","② 実行コマンドで両方の VM に nginx（index は VM 名）","③ ロード バランサー lb-web（Standard・パブリック、pip-lb）","   フロントエンド fe-web・バックエンド プール bepool-web","   正常性プローブ hp-http（HTTP 80 /）・負荷分散規則 rule-http","   インバウンド NAT 規則 nat-ssh-web1 50001・nat-ssh-web2 50002","④ NSG nsg-web：Allow-HTTP・Allow-SSH-Office","⑤ ADMIN から curl（交互）・ssh -p 50001","⑥ vm-web1 の nginx を止めて、正常性プローブを確かめる"])},
{id:"odai205",name:"お題 205 ハブ＆スポークと Azure Firewall（配置のみ）",tag:"お題",desc:"お題集のお題 205 の構成です。rg-odai205 にハブ vnet-hub（AzureFirewallSubnet 10.205.1.0/26）とスポーク vnet-spoke1（10.215.0.0/16）・vnet-spoke2（10.225.0.0/16）、VM vm-spoke1・vm-spoke2（パブリック IP なし）があります。ピアリングはまだありません。",
  build:function(B){ azOdaiBase(B); azStart205(B.net); B.net.recompute(); },
  notes:odaiNote(-300,40,["お題 205 ハブ＆スポークと Azure Firewall","","① ピアリング vnet-hub ⇔ vnet-spoke1・vnet-spoke2","② ファイアウォール ポリシー fwp-odai205（Standard）","③ ファイアウォール fw-odai205（vnet-hub、pip-fw）","④ 規則：DNAT dnat-ssh（50022 → vm-spoke1:22）","   ネットワーク net-spoke（スポーク間 ICMP・SSH）","   アプリケーション app-web（*.ubuntu.com・ifconfig.me）","⑤ ルート テーブル rt-spoke：0.0.0.0/0 → ファイアウォール","   → 両方のスポークの snet-app に関連付け","⑥ スポーク間 ping・apt・470・ssh -p 50022 を確かめる"])},
{id:"odai206",name:"お題 206 VPN ゲートウェイで社内とつなぐ（配置のみ）",tag:"お題",desc:"お題集のお題 206 の構成です。rg-odai206 に vnet-odai206（snet-app 10.206.1.0/24、vm-app1）と vnet-odai206-spoke（snet-app 10.216.1.0/24、vm-spoke1）があります（ピアリングなし）。社内は R1（198.51.100.2・LAN 192.168.1.0/24）と ADMIN。",
  build:function(B){ azOdaiBase(B); azStart206(B.net); B.net.recompute(); },
  notes:odaiNote(-300,40,["お題 206 VPN ゲートウェイで社内とつなぐ","","① vnet-odai206 に GatewaySubnet 10.206.255.0/27","② 仮想ネットワーク ゲートウェイ vgw-odai206","   （VPN・VpnGw1AZ・pip-vgw・BGP ASN 65515）","③ ローカル ネットワーク ゲートウェイ lng-office","   （198.51.100.2、BGP ASN 65010・ピア 192.168.255.1）","④ 接続 cn-office（IKEv2・共有キー・BGP）","⑤ R1：IKEv2・Tunnel1（192.168.255.1）・BGP 65010","⑥ ピアリング：ハブはゲートウェイ転送、スポークはリモート ゲートウェイ","⑦ ADMIN から vm-app1・vm-spoke1 に ping・ssh"])},
{id:"odai207",name:"お題 207 プライベート DNS とプライベート エンドポイント（配置のみ）",tag:"お題",desc:"お題集のお題 207 の構成です。お題 206 の完成形（VPN・BGP・ピアリングまで）から始まります。ストレージ・プライベート エンドポイント・プライベート DNS ゾーン・DNS Private Resolver はまだありません。ADMIN の DNS は 8.8.8.8。",
  build:function(B){ azOdaiBase(B); azDone206(B.net,B); B.net.recompute(); },
  notes:odaiNote(-300,40,["お題 207 プライベート DNS とプライベート エンドポイント","","① vnet-odai206 に snet-pe 10.206.2.0/24・snet-dnsin 10.206.3.0/28","② ストレージ アカウント "+AZ_ST207+"（パブリック アクセス無効）","③ プライベート エンドポイント pe-"+AZ_ST207+"（blob、snet-pe）","   プライベート DNS ゾーン privatelink.blob.core.windows.net と統合","④ プライベート DNS ゾーン minato.internal（自動登録）","⑤ DNS Private Resolver dnspr-odai207・受信エンドポイント in-odai207","⑥ ADMIN の DNS を受信エンドポイントへ（nmcli）","⑦ ADMIN から nslookup・コンテナー docs・SAS で取得"])}
];
TEMPLATES.push.apply(TEMPLATES,ODAI_TPL_AZ);
