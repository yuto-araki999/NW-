/* =====================================================================
   Phase 49 — 無線 LAN の show コマンド（WLC）、AP のコンソール（AP-COS）、端末の netsh wlan
   ===================================================================== */
function wlR(s){ return s.net.wl||{aps:{},cli:{},wlcs:{}}; }
function wlMyAps(s){ const R=wlR(s); return Object.keys(R.aps).map(function(k){ return R.aps[k]; }).filter(function(A){ return A.joined&&A.wlc===s.id; }).sort(function(a,b){ return a.name<b.name?-1:a.name>b.name?1:0; }); }
function wlMyCli(s){ const R=wlR(s); return Object.keys(R.cli).map(function(k){ return R.cli[k]; }).filter(function(C){ return C.assoc&&C.wlc===s.id; }).sort(function(a,b){ return a.mac<b.mac?-1:1; }); }
function wlDur(ms){ let t=Math.max(0,Math.floor(ms/1000)); const d=Math.floor(t/86400); t%=86400; const h=Math.floor(t/3600); t%=3600; const m=Math.floor(t/60), sec=t%60; return d+" days "+h+" hours "+m+" minutes "+sec+" seconds"; }
function wlDash(n){ return "-".repeat(n); }
const WLS={user:true,types:WLT};
function wlOnly(fn){ return function(s,a){ if(!isWlc(s.dv)) return ["% Invalid input detected at '^' marker."]; return fn(s,a); }; }
/* show wlan */
def("U P","show wlan summary",wlOnly(function(s){ const W=wlC(s.c), ks=Object.keys(W.wlans).sort(function(a,b){ return W.wlans[a].id-W.wlans[b].id; });
  const L=["","Number of WLANs: "+ks.length,"","ID   Profile Name                     SSID                             Status Security                                                                    ",wlDash(133)];
  ks.forEach(function(n){ const w=W.wlans[n]; L.push(padR(w.id,5)+padR(n.slice(0,32),33)+padR(w.ssid.slice(0,32),33)+padR(w.shut?"DOWN":"UP",7)+wlSecText(w)); }); L.push(""); return L; }),WLS);
function wlShowWlan(s,n){ const W=wlC(s.c), w=W.wlans[n]; if(!w) return ["% WLAN "+n+" is not configured"]; const k=wlSecKind(w);
  return ["WLAN Profile Name     : "+n,"================================================","Identifier                                     : "+w.id,"Description                                    : ","Network Name (SSID)                            : "+w.ssid,
    "Status                                         : "+(w.shut?"Disabled":"Enabled"),"Broadcast SSID                                 : "+(w.bcast?"Enabled":"Disabled"),"Universal AP Admin                             : Disabled","Max Associated Clients per WLAN                : 0",
    "Number of Active Clients                       : "+wlMyCli(s).filter(function(C){ return C.wlan===n; }).length,"Exclusionlist Timeout                          : 60","Session Timeout                                : 1800 seconds","Radio Policy                                   :","    802.11a                                    : Enabled","    802.11b/g                                  : Enabled",
    "Security","    802.11 Authentication                      : Open System","    Static WEP Keys                            : Disabled","    Wi-Fi Protected Access (WPA/WPA2/WPA3)     : "+(w.wpa?"Enabled":"Disabled"),
    "        WPA (SSN IE)                           : Disabled","        WPA2 (RSN IE)                          : "+(w.wpa&&w.wpa2?"Enabled":"Disabled"),"            MPSK                               : Disabled","            AES Cipher                         : "+(w.aes&&w.wpa2?"Enabled":"Disabled"),
    "        Auth Key Management","            802.1x                             : "+(w.akmDot1x&&w.wpa?"Enabled":"Disabled"),"            PSK                                : "+(w.akmPsk&&w.wpa?"Enabled":"Disabled"),
    "    802.1x authentication list name            : "+(k==="dot1x"||k==="mixed"?(w.authList||"Disabled"):"Disabled"),"    Webauth On-mac-filter Failure              : Disabled",""]; }
def("U P","show wlan name <word~WLAN_Profile_Name>",wlOnly(function(s,a){ return wlShowWlan(s,a[0]); }),WLS);
def("U P","show wlan id <n:1-4096~WLAN_ID>",wlOnly(function(s,a){ const W=wlC(s.c), n=Object.keys(W.wlans).find(function(k){ return W.wlans[k].id===a[0]; }); return n?wlShowWlan(s,n):["% WLAN "+a[0]+" is not configured"]; }),WLS);
/* show ap */
def("U P","show ap summary",wlOnly(function(s){ const A=wlMyAps(s); const L=["Number of APs: "+A.length,"","CC = Country Code","RD = Regulatory Domain","",
  "AP Name                          Slots AP Model             Ethernet MAC   Radio MAC      CC   RD   IP Address                                State        Location",wlDash(166)];
  A.forEach(function(x){ const dv=s.net.dev(x.id); L.push(padR(x.name.slice(0,32),33)+padR(2,6)+padR(x.model,21)+padR(x.mac,15)+padR(wlRadioMac(x.id),15)+padR(x.cc,5)+padR(x.rd,5)+padR(n2ip(x.ip),42)+padR("Registered",13)+((dv.ap&&dv.ap.loc)||"default location")); });
  L.push(""); return L; }),WLS);
def("U P","show ap tag summary",wlOnly(function(s){ const A=wlMyAps(s); const L=["Number of APs: "+A.length,"","AP Name                           AP Mac           Site Tag Name                     Policy Tag Name                   RF Tag Name                       Misconfigured    Tag Source",wlDash(190)];
  A.forEach(function(x){ L.push(padR(x.name.slice(0,33),34)+padR(x.mac,17)+padR(x.stag,34)+padR(x.ptag,34)+padR(x.rtag,34)+padR(x.misconf?"Yes":"No",17)+x.tagSrc); }); L.push(""); return L; }),WLS);
function wlApNamed(s,n){ return wlMyAps(s).find(function(x){ return x.name===n; }); }
def("U P","show ap name <word~Cisco_AP_name> tag info",wlOnly(function(s,a){ const x=wlApNamed(s,a[0]); if(!x) return wlApNf(a[0]); const W=wlC(s.c);
  const L=["AP Name   : "+x.name,"AP Mac    : "+x.mac,"","Tag Type                       Tag Name","--------------------------------------------------","Policy Tag                     "+x.ptag,"RF Tag                         "+x.rtag,"Site Tag                       "+x.stag,"",
    "Policy tag mapping","------------------","WLAN Profile Name                  Policy Name                        VLAN                       Flex                   Wlan-id     Status",wlDash(150)];
  x.wlans.forEach(function(w){ L.push(padR(w.prof,35)+padR(w.pol,35)+padR(w.vlan==="default"?"1":w.vlan,27)+padR(x.mode==="Flex"&&!w.central?"ENABLED":"DISABLED",23)+padR(w.id,12)+(w.on?"Enabled":"Disabled")); });
  L.push("","Site tag mapping","----------------","Flex Profile                   : "+x.flexProf,"AP Profile                     : default-ap-profile","Local-site                     : "+(x.mode==="Local"?"Yes":"No"),"","RF tag mapping","--------------",
    "5ghz RF Policy                 : Global Config","2.4ghz RF Policy               : Global Config",""); return L; }),WLS);
def("U P","show ap name <word~Cisco_AP_name> config general",wlOnly(function(s,a){ const x=wlApNamed(s,a[0]); if(!x) return wlApNf(a[0]); const dv=s.net.dev(x.id), c=dv.cfg, m=(s.net.wlMem||{})[x.id]||{}, now=Date.now();
  return ["Cisco AP Name   : "+x.name,"=================================================","","Cisco AP Identifier                             : "+wlRadioMac(x.id),"Country Code                                    : "+x.cc,"Regulatory Domain Allowed by Country            : 802.11bg:"+x.rd+"   802.11a:"+x.rd,
    "AP Country Code                                 : "+x.cc+"  - "+WL.countries[x.cc],"Slot 0 Country Code                             : "+x.cc,"Slot 1 Country Code                             : "+x.cc,"MAC Address                                     : "+x.mac,
    "IP Address Configuration                        : "+(c.dhcp&&c.dhcp.on?"DHCP":"Static IP assigned"),"IP Address                                      : "+n2ip(x.ip),"IP Netmask                                      : "+(c.mask||"0.0.0.0"),"Gateway IP Address                              : "+(c.gw||"0.0.0.0"),
    "CAPWAP Path MTU                                 : 1485","Telnet State                                    : Disabled","SSH State                                       : Disabled","Cisco AP Location                               : "+((dv.ap&&dv.ap.loc)||"default location"),
    "Site Tag Name                                   : "+x.stag,"RF Tag Name                                     : "+x.rtag,"Policy Tag Name                                 : "+x.ptag,"AP Join Profile                                 : default-ap-profile","Flex Profile                                    : "+x.flexProf,
    "Primary Cisco Controller Name                   : "+((dv.ap.prim&&dv.ap.prim.name)||""),"Primary Cisco Controller IP Address             : "+((dv.ap.prim&&dv.ap.prim.ip)||"0.0.0.0"),"Administrative State                            : Enabled","Operation State                                 : Registered",
    "AP Certificate type                             : Manufacturer Installed Certificate","AP Mode                                         : "+(x.mode==="Flex"?"FlexConnect":"Local"),"AP VLAN tagging state                           : Disabled","AP Submode                                      : Not Configured",
    "Software Version                                : "+WL.apModels[x.model].ver,"Boot Version                                    : 1.1.2.4","AP Model                                        : "+x.model,"AP Image                                        : AP1G7-K9W8-M","AP Serial Number                                : "+serialOf(x.id,"ap").replace("JAE","FJC"),
    "AP Up Time                                      : "+wlDur(now-(m.boot||s.net.r(x.id).boot||now)),"AP CAPWAP Up Time                               : "+wlDur(now-(m.joinAt||now)),"Join Date and Time                              : "+new Date(m.joinAt||now).toLocaleString("en-US",{hour12:false}),"",""]; }),WLS);
def("U P","show ap cdp neighbors",wlOnly(function(s){ const A=wlMyAps(s); const L=["Number of neighbors: "+A.length,"","AP Name                          AP IP                                     Neighbor Name      Neighbor Port",wlDash(108)];
  A.forEach(function(x){ const p=s.net.peerOf(x.id,"Ethernet0"), pd=p?s.net.dev(p.d):null; if(!pd||isHost(pd.type)) return; L.push(padR(x.name.slice(0,32),33)+padR(n2ip(x.ip),42)+padR(pd.cfg.host.slice(0,18),19)+p.i); }); L.push(""); return L; }),WLS);
function wlTx(b,X){ const d=wlDbm(b,X.lvl); return (X.pwGlobal?"*":"")+X.lvl+"/8 ("+d+" dBm)"; }
["5ghz","24ghz"].forEach(function(bn){ const b=bn==="5ghz"?"5":"24";
  def("U P","show ap dot11 "+bn+" summary",wlOnly(function(s){ const A=wlMyAps(s); const L=["AP Name                           Mac Address     Slot    Admin State    Oper State    Width  Txpwr           Channel                                   Mode",wlDash(165)];
    A.forEach(function(x){ const X=x.radios[b]; if(!X) return; L.push(padR(x.name.slice(0,33),34)+padR(wlRadioMac(x.id),16)+padR(X.slot,8)+padR(X.admin?"Enabled":"Disabled",15)+padR(X.up?"Up":"Down",14)+padR(20,7)+padR(wlTx(b,X),16)+padR("("+X.ch+")"+(X.global?"*":""),42)+(x.mode==="Flex"?"Flex":"Local")); }); L.push(""); return L; }),WLS);
  def("U P","show ap auto-rf dot11 "+bn,wlOnly(function(s){ const A=wlMyAps(s), R=wlR(s); const L=["Number of dot11 "+bn+" Cisco APs : "+A.length,""];
    A.forEach(function(x){ const X=x.radios[b]; if(!X) return; const cli=Object.keys(R.cli).map(function(k){ return R.cli[k]; }).filter(function(C){ return C.assoc&&C.ap===x.id&&C.band===b; });
      L.push("AP Name                         : "+x.name,"  MAC Address                   : "+wlRadioMac(x.id),"  Slot ID                       : "+X.slot,"  Radio Type                    : "+(b==="5"?"802.11ax - 5 GHz":"802.11ax - 2.4 GHz"),"  Subband Type                  : All",
        "  Noise Information","    Noise Profile               : Passed","    Channel "+padR(X.ch,20)+": "+WL.noise+" dBm","  Interference Information","    Interference Profile        : Passed",
        "  Load Information","    Load Profile                : "+(X.util>=50?"Failed":"Passed"),"    Receive Utilization         : "+Math.round(X.util*0.45)+"%","    Transmit Utilization        : "+Math.round(X.util*0.25)+"%","    Channel Utilization         : "+X.util+"%","    Attached Clients            : "+cli.length+" clients",
        "  Coverage Information","    Coverage Profile            : Passed","    Failed Clients              : 0 clients","  Client Signal Strengths");
      [-100,-92,-84,-76,-68,-60,-52].forEach(function(t,i,arr){ const hi=i+1<arr.length?arr[i+1]:0; L.push("    RSSI "+t+" dBm"+" ".repeat(Math.max(1,15-String(t).length))+": "+padL(cli.filter(function(C){ return C.rssi>=t&&C.rssi<hi; }).length,3)+" clients"); });
      L.push("  Nearby APs"); X.nbrs.slice().sort(function(p,q){ return q.rssi-p.rssi; }).forEach(function(n){ const O=R.aps[n.id]; L.push("    AP "+wlRadioMac(n.id)+" slot "+X.slot+"  : "+padL(n.rssi,4)+" dBm on "+padL(n.ch,3)+" ("+(O.ip!=null?n2ip(O.ip):"0.0.0.0")+")"); });
      L.push("  Radar Information","  Channel Assignment Information","    Current Channel Average Energy : 0 dBm","    Previous Channel Average Energy : 0 dBm","    Channel Change Count        : 0","    Last Channel Change Time    : Never",
        "    Recommended Best Channel    : "+wlBestCh(s.net,x,b),"  RF Parameter Recommendations","    Power Level                 : "+X.lvl,"    RTS/CTS Threshold           : 2347","    Fragmentation Threshold     : 2346","  Persistent Interference Devices",""); }); return L; }),WLS); });
function wlBestCh(net,x,b){ const chs=b==="5"?WL.ch5:WL.ch24, X=x.radios[b]; let best=X.ch, bs=1e9; chs.forEach(function(ch){ let sc=0; X.nbrs.forEach(function(n){ if(n.ch===ch&&n.rssi>=-85) sc+=n.rssi+100; }); if(sc<bs){ bs=sc; best=ch; } }); return best; }
def("U P","show wireless stats ap join summary",wlOnly(function(s){ const J=s.net.r(s.id).wlJoin||{}, ks=Object.keys(J).filter(function(k){ return s.net.dev(k); });
  const L=["Number of APs: "+ks.length,"","Base MAC        Ethernet MAC    AP Name                           IP Address        Status        Last Failure Phase   Last Disconnect Reason",wlDash(150)];
  ks.forEach(function(k){ const j=J[k]; L.push(padR(wlRadioMac(k),16)+padR(wlApMac(k),16)+padR(String(j.name).slice(0,33),34)+padR(j.ip!=null?n2ip(j.ip):"",18)+padR(j.ok?"Joined":"Not Joined",14)+padR(j.ok?"Run":j.phase,21)+(j.ok?"":j.why==="regdom"?"Regulatory domain check failed":j.why==="data"?"Data DTLS establishment failed":"Join failed")); });
  L.push(""); return L; }),WLS);
/* show wireless client */
def("U P","show wireless client summary",wlOnly(function(s){ const C=wlMyCli(s); const L=["Number of Clients: "+C.length,"","MAC Address    AP Name                                        Type ID   State             Protocol Method     Role",wlDash(121)];
  C.forEach(function(x){ L.push(padR(x.mac,15)+padR(x.apName.slice(0,46),47)+padR("WLAN",5)+padR(x.wid,5)+padR(x.st,18)+padR(x.proto,9)+padR(x.method,11)+"Local"); });
  L.push("","Number of Excluded Clients: 0",""); return L; }),WLS);
def("U P","show wireless client mac-address <word~MAC_address> detail",wlOnly(function(s,a){ const k=wlMacKey(a[0]), C=wlMyCli(s).find(function(x){ return wlMacKey(x.mac)===k; }); if(!C) return ["% Client "+a[0]+" not found"];
  const dv=s.net.dev(C.id), c=dv.cfg, m=(s.net.wlMem||{})[C.id]||{}, now=Date.now(), up=Math.floor((now-(m.assocAt||now))/1000), x=wlR(s).aps[C.ap];
  const L=["Client MAC Address : "+C.mac,"Client MAC Type : Universally Administered Address","Client DUID: NA","Client IPv4 Address : "+(C.st==="Run"&&c.ip?c.ip:"0.0.0.0"),"Client IPv6 Addresses : "];
  if(C.user) L.push("Client Username : "+C.user);
  L.push("AP MAC Address : "+wlRadioMac(C.ap),"AP Name: "+C.apName,"AP slot : "+(C.band==="5"?1:0),"Client State : Associated","Policy Profile : "+C.pol,"Flex Profile : "+(C.flexProf||"N/A"),"Wireless LAN Id: "+C.wid,"WLAN Profile Name: "+C.wlan,
    "Wireless LAN Network Name (SSID): "+C.ssid,"BSSID : "+C.bssid,"Connected For : "+up+" seconds","Protocol : 802.11ax - "+(C.band==="5"?"5 GHz":"2.4 GHz"),"Channel : "+C.ch,"Client IIF-ID : 0xa0000"+String(1+h32(C.id)%899).padStart(3,"0"),
    "Association Id : "+(1+h32(C.id)%200),"Authentication Algorithm : Open System","Status Code : 0","Session Timeout : 1800 sec (Remaining time: "+Math.max(0,1800-up)+" sec)","Input Policy Name  : ","Input Policy State : ","Input Policy Source : ",
    "Output Policy Name  : ","Output Policy State : ","Output Policy Source : ","WMM Support : Enabled","U-APSD Support : Disabled","Fastlane Support : Disabled","Client Active State : Active",
    "Power Save : OFF","Current Rate : m11 ss2","Supported Rates : 6.0,9.0,12.0,18.0,24.0,36.0,48.0,54.0","AAA QoS Rate Limit Parameters:","  QoS Average Data Rate Upstream             : 0 (kbps)","Mobility:","  Move Count                  : "+(m.roams||0),
    "  Mobility Role               : Local","  Mobility Roam Type          : "+(m.roams?"L2":"None"),"  Mobility Complete Timestamp : "+new Date(m.roamHist&&m.roamHist[0]?m.roamHist[0].t:(m.assocAt||now)).toLocaleString("en-US",{hour12:false}),
    "Client Join Time:","  Join Time Of Client : "+new Date(m.assocAt||now).toLocaleString("en-US",{hour12:false}),"Client State Servers : None","Client ACLs : None","Policy Manager State: "+C.st,"Last Policy Manager State : "+(C.st==="Run"?"IP Learn Complete":"L2 Authentication Complete"),
    "Client Entry Create Time : "+up+" seconds","Policy Type : "+(C.sec==="open"?"N/A":"WPA2"),"Encryption Cipher : "+(C.sec==="open"?"None":"CCMP (AES)"),"Authentication Key Management : "+C.akm,"User Defined (Private) Network : Disabled",
    "Encrypted Traffic Analytics : No","Protected Management Frame - 802.11w : No","EAP Type : "+(C.method==="Dot1x"?"PEAP":"Not Applicable"),"VLAN Override after Webauth : No","VLAN : "+(C.vname||C.vid),"Multicast VLAN : 0","WiFi Direct Capabilities:","  WiFi Direct Capable           : No",
    "Central NAT : DISABLED","Session Manager:","  Point of Attachment : capwap_"+(0x90000000+(h32(C.ap)%4096)).toString(16),"  IIF ID             : 0x9000"+hex(h32(C.ap)%4096,4),"  Authorized         : TRUE","  Session timeout    : 1800",
    "  Common Session ID: "+hex(h32(C.id+"as"),8).toUpperCase()+"0000"+hex(h32(C.id+"as2"),8).toUpperCase(),"  Acct Session ID  : 0x00000000","  Last Tried Aaa Server Details:");
  if(C.method==="Dot1x"){ const g=(wlMethods(s.c,"default")||[]); L.push("        Server IP : "+(function(){ const A=s.c.aaa||{}, ks=Object.keys(A.radius||{}); return ks.length?A.radius[ks[0]].addr:"0.0.0.0"; })()); }
  L.push("  Auth Method Status List","        Method : "+(C.method==="Dot1x"?"Dot1x":"None"),"  Local Policies:","        Service Template : wlan_svc_"+C.pol+" (priority 254)","                VLAN             : "+(/^\d+$/.test(C.vname||"")?C.vname:(C.vid!=null?C.vid:"")),"                Absolute-Timer   : 1800",
    "  Server Policies:");
  if(C.vOver!=null) L.push("                VLAN             : "+C.vOver);
  L.push("  Resultant Policies:","                VLAN Name        : "+(C.vname||("VLAN"+String(C.vid).padStart(4,"0"))),"                VLAN             : "+C.vid,"                Absolute-Timer   : 1800",
    "Client Capabilities","  CF Pollable : Not implemented","  CF Poll Request : Not implemented","  Short Preamble : Not implemented","  PBCC : Not implemented","  Channel Agility : Not implemented","  Listen Interval : 0",
    "Fast BSS Transition Details :","  Reassociation Timeout : 0","11v BSS Transition : Not implemented","11v DMS Capable : No","QoS Map Capable : No","FlexConnect Data Switching : "+(C.central?"Central":"Local"),"FlexConnect Dhcp Status : "+(C.central?"Central":"Local"),
    "FlexConnect Authentication : Central","Client Statistics:","  Number of Bytes Received from Client : "+(10000+h32(C.id+"rx")%900000),"  Number of Bytes Sent to Client : "+(10000+h32(C.id+"tx")%900000),
    "  Most Recent RSSI : "+C.rssi+" dBm","  Most Recent SNR : "+C.snr+" dB","Fabric status : Disabled","Radio Signal Strength Indicator : "+C.rssi+" dBm","Signal to Noise Ratio : "+C.snr+" dB","");
  return L; }),WLS);
/* show wireless tag / profile */
function wlSumTbl(title,col,map,descOf,stat){ const ks=Object.keys(map).sort(); const L=["Number of "+title+": "+ks.length,"",padR(col,34)+"Description"+(stat?"                       Status":""),wlDash(stat?81:72)];
  ks.forEach(function(k){ const d=descOf(map[k])||""; L.push(padR(k,34)+(stat?padR(d,34)+stat(map[k]):d)); }); L.push(""); return L; }
def("U P","show wireless tag policy summary",wlOnly(function(s){ return wlSumTbl("Policy Tags","Policy Tag Name",wlC(s.c).ptags,function(x){ return x.desc; }); }),WLS);
def("U P","show wireless tag site summary",wlOnly(function(s){ return wlSumTbl("Site Tags","Site Tag Name",wlC(s.c).stags,function(x){ return x.desc; }); }),WLS);
def("U P","show wireless tag rf summary",wlOnly(function(s){ return wlSumTbl("RF Tags","RF Tag Name",wlC(s.c).rtags,function(x){ return x.desc; }); }),WLS);
def("U P","show wireless profile policy summary",wlOnly(function(s){ return wlSumTbl("Policy Profiles","Policy Profile Name",wlC(s.c).pols,function(x){ return x.desc; },function(x){ return x.shut?"DISABLED":"ENABLED"; }); }),WLS);
def("U P","show wireless profile flex summary",wlOnly(function(s){ return wlSumTbl("Flex Profiles","Flex Profile Name",wlC(s.c).flex,function(x){ return x.desc; }); }),WLS);
def("U P","show wireless tag policy detailed <word~Policy_tag_name>",wlOnly(function(s,a){ const T=wlC(s.c).ptags[a[0]]; if(!T) return ["% Policy Tag "+a[0]+" does not exist"]; const W=wlC(s.c);
  const maps=T.dflt?Object.keys(W.wlans).filter(function(n){ return W.wlans[n].id<=16; }).map(function(n){ return {wlan:n,pol:"default-policy-profile"}; }):T.wl;
  const L=["Policy Tag Name : "+a[0],"Description     : "+(T.desc||""),"","Number of WLAN-POLICY maps: "+maps.length,"WLAN Profile Name                 Policy Name",wlDash(72)];
  maps.forEach(function(m){ L.push(padR(m.wlan,34)+m.pol); }); L.push(""); return L; }),WLS);
def("U P","show wireless tag site detailed <word~Site_tag_name>",wlOnly(function(s,a){ const T=wlC(s.c).stags[a[0]]; if(!T) return ["% Site Tag "+a[0]+" does not exist"];
  return ["Site Tag Name        : "+a[0],"Description          : "+(T.desc||""),"----------------------------------------","AP Profile           : "+(T.apj||"default-ap-profile"),"Local-site           : "+(T.local!==false?"Yes":"No"),"Image Download Profile: default-me-image-download-profile","Fabric Control Plane Name  : ","Flex Profile         : "+(T.flex||"default-flex-profile"),""]; }),WLS);
def("U P","show wireless profile policy detailed <word~Policy_profile_name>",wlOnly(function(s,a){ const P=wlC(s.c).pols[a[0]]; if(!P) return ["% Policy Profile "+a[0]+" does not exist"];
  const v=P.vlan==null?"default":String(P.vlan);
  return ["Policy Profile Name                 : "+a[0],"Description                         : "+(P.desc||""),"Status                              : "+(P.shut?"DISABLED":"ENABLED"),"VLAN                                : "+(v==="default"?"1":v),"Multicast VLAN                      : 0",
    "OSEN client VLAN                    : ","Multicast Filter                    : DISABLED","QBSS Load                           : ENABLED","Passive Client                      : DISABLED","ET-Analytics                        : DISABLED",
    "StaticIP Mobility                   : DISABLED","WLAN Switching Policy","  Flex Central Switching            : "+(P.central!==false?"ENABLED":"DISABLED"),"  Flex Central Authentication       : "+(P.cauth!==false?"ENABLED":"DISABLED"),
    "  Flex Central DHCP                 : "+(P.cdhcp!==false?"ENABLED":"DISABLED"),"  Flex NAT PAT                      : DISABLED","  Flex Central Assoc                : "+(P.cassoc!==false?"ENABLED":"DISABLED"),"WLAN Flex Policy","  VLAN based Central Switching      : DISABLED",
    "WLAN ACL","  IPv4 ACL                          : Not Configured","  IPv6 ACL                          : Not Configured","Session-Timeout                     : 1800","Idle-Timeout                        : 300",
    "AAA Policy Params","  AAA Override                      : "+(P.aaa?"ENABLED":"DISABLED"),"  NAC                               : DISABLED","  AAA Policy name                   : default-aaa-policy",""]; }),WLS);
def("U P","show wireless profile flex detailed <word~Flex_profile_name>",wlOnly(function(s,a){ const F=wlC(s.c).flex[a[0]]; if(!F) return ["% Flex Profile "+a[0]+" does not exist"];
  const L=["Flex Profile Name                : "+a[0],"Description                      : "+(F.desc||""),"Local Auth:","  RADIUS                         : Disabled","  Local Accounting               : Disabled","  User List                      : ","  EAP fast                       : Disabled",
    "Fallback Radio shut             : Disabled","ARP caching                     : Enabled","Efficient Image Upgrade         : Enabled","OfficeExtend AP                 : Disabled","Join min latency                : Disabled","Policy ACL                      :","  ACL Name                      CWA URL Redirect",
    "VLAN Name - VLAN ID mapping     :"];
  const ks=Object.keys(F.vlans).sort(); if(!ks.length) L.push("  Not Configured"); ks.forEach(function(k){ L.push("  "+padR(k,30)+F.vlans[k]); });
  L.push("Native VLAN ID                  : "+F.nat,"HTTP-Proxy IP Address           : 0.0.0.0","HTTP-Proxy Port                 : 0",""); return L; }),WLS);
def("U P","show wireless country configured",wlOnly(function(s){ const W=wlC(s.c), L=["Configured Country.............................: "+(W.country[0]?W.country[0]+"  - "+WL.countries[W.country[0]]:""),"Configured Country Codes "];
  W.country.forEach(function(k){ L.push("          "+padR(k+"  - "+WL.countries[k],30)+"802.11a Indoor/ 802.11b / 802.11g"); }); L.push(""); return L; }),WLS);
def("U P","show wireless interface summary",wlOnly(function(s){ const W=wlC(s.c), L=["","Wireless Interface Summary","","Interface Name  Interface Type VLAN ID IP Address      IP Netmask      NAT-IP Address  MAC Address",wlDash(98)];
  if(W.mgmt){ const f=s.c.ifs[W.mgmt]||{}; L.push(padR(W.mgmt,16)+padR("Management",15)+padR(/^Vlan(\d+)/.test(W.mgmt)?W.mgmt.slice(4):"0",8)+padR(f.ip||"0.0.0.0",16)+padR(f.mask||"0.0.0.0",16)+padR("0.0.0.0",16)+macOf(s.id,W.mgmt)); }
  L.push(""); return L; }),WLS);
def("U P","show wireless management trustpoint",wlOnly(function(s){ return ["Trustpoint Name  : "+s.c.host+"_WLC_TP","Certificate Info : Available","Certificate Type : MIC","Certificate Hash : "+hex(h32(s.id+"mic"),8)+hex(h32(s.id+"mic2"),8)+hex(h32(s.id+"mic3"),8),"Private key Info : Available","FIPS suitability : Not Applicable",""]; }),WLS);
/* show version / boot banner of the 9800 */
(function(){ const b0=bootLines; bootLines=function(d){ if(isWlc(d)) return ["","Cisco IOS XE Software, Version "+WL.ver,"Cisco IOS Software [Dublin], C9800 Software ("+WL.img+"), Version "+WL.verL+", RELEASE SOFTWARE (fc3)","Technical Support: http://www.cisco.com/techsupport","Copyright (c) 1986-2024 by Cisco Systems, Inc."];
  if(isAp(d)) return ["","Cisco AP Software, (ap1g7), C9120, "+WL.apModels[d.ap.model].ver,"Technical Support: http://www.cisco.com/techsupport"]; return b0(d); }; })();
(function(){ const v0=shVer; shVer=function(s){ if(!isWlc(s.dv)) return v0.apply(this,arguments); const d=s.dv, rt=s.net.r(s.id), up=uptimeStr(Date.now()-(rt.boot||Date.now()));
  return bootLines(d).slice(1).concat(["Compiled Mon 05-Aug-24 12:00 by mcpre","","","Cisco IOS-XE software, Copyright (c) 2005-2024 by cisco Systems, Inc.","All rights reserved.  Certain components of Cisco IOS-XE software are","licensed under the GNU General Public License (\"GPL\") Version 2.0.","",
    "ROM: 16.12(3r)","",d.cfg.host+" uptime is "+up,"Uptime for this control processor is "+up,"System returned to ROM by reload","System image file is \"bootflash:packages.conf\"","Last reload reason: reload","",
    "This product contains cryptographic features and is subject to United","States and local country laws governing import, export, transfer and","use. (以下略)","","Technology Package License Information:","",
    "------------------------------------------------------------------------------","Technology-package                                     Technology-package","Current                        Type                       Next reboot","------------------------------------------------------------------------------",
    "air-network-advantage          Smart License              air-network-advantage","air-dna-advantage              Subscription Smart License air-dna-advantage","","AIR License Level: AIR DNA Advantage","Next reload AIR license Level: AIR DNA Advantage","",
    "Smart Licensing Status: Smart Licensing Using Policy","","cisco "+WL.model+" (KATAR) processor (revision KATAR) with 3651094K/6147K bytes of memory.","Processor board ID "+serialOf(s.id,"wlc").replace("JAE","TTM"),"Router operating mode: Autonomous",
    "4 Ten Gigabit Ethernet interfaces","32768K bytes of non-volatile configuration memory.","32603532K bytes of physical memory.","26975223K bytes of Bootflash at bootflash:.","","Configuration register is 0x2102",""]); }; })();
/* CDP：スイッチから AP が見える */
(function(){ const c0=cdpNbrs; cdpNbrs=function(s){ const out=c0.apply(this,arguments); if(!out) return out; const net=s.net, V=V_(s), me=s.dv;
  Object.keys(me.cfg.ifs).forEach(function(n){ if(ifKind(n)!=="phys"||!me.cfg.ifs[n].cdp) return; const st=V.ifs[s.id][n]; if(!st||st.st!=="up") return; const p=net.peerOf(s.id,n); if(!p) return; const pd=net.dev(p.d); if(!isAp(pd)||pd.off) return;
    out.push({id:wlApName(pd),local:n,port:"GigabitEthernet0",cap:"R T",plat:pd.ap.model,addr:pd.cfg.ip&&!/^169\.254\./.test(pd.cfg.ip)?pd.cfg.ip:null,d:pd}); });
  return out; }; })();
(function(){ const s0=shCdp; shCdp=function(s,detail){ const L=s0.apply(this,arguments); return Array.isArray(L)?L.map(function(l){ return String(l).replace(/Router undefined/,"Router Trans-Bridge"); }):L; }; })();

/* =====================================================================
   AP のコンソール（AP-COS）：Cisco / Cisco でログイン、enable のパスワードも Cisco
   ===================================================================== */
function ApShell(net,id){ this.net=net; this.id=id; this.buf=[]; this.hist=[]; this.busy=false; this.abort=false; this.onUpdate=null; this.pend=null; this.queue=[]; this.mode="login"; this.priv=false;
  this.print(["","User Access Verification",""]); this.apLogin(); }
ApShell.prototype=Object.create(PcShell.prototype);
ApShell.prototype.apLogin=function(){ const self=this; this.ask("Username: ",function(u){ self.ask("Password: ",function(p){ if(u==="Cisco"&&p==="Cisco"){ self.mode="ap"; self.priv=false; self.print(""); } else { self.print(["% Authentication failed",""]); self.apLogin(); } },true); }); };
ApShell.prototype.prompt=function(){ if(this.pend) return this.pend.prompt; if(this.mode==="login") return ""; return wlApName(this.net.dev(this.id))+(this.priv?"#":">"); };
ApShell.prototype.help=function(input){ this.print(this.prompt()+input+"?"); this.print(["  capwap     CAPWAP commands"+(this.priv?"":" (privileged)"),"  clear      Reset functions","  disable    Turn off privileged commands","  enable     Turn on privileged commands","  exit       Exit from the EXEC","  logout     Exit from the EXEC","  ping       Send echo messages","  reload     Halt and perform a cold restart","  show       Show running system information","  terminal   Set terminal line parameters",""]); return input; };
ApShell.prototype.complete=function(input){ const w=["show","capwap","enable","disable","exit","logout","ping","reload","clear","terminal"].filter(function(x){ return x.indexOf(input.toLowerCase())===0; }); return w.length===1?w[0]+" ":input; };
ApShell.prototype.submit=function(raw){
  if(this.busy) return;
  if(this.pend){ const p=this.pend; this.pend=null; this.print(p.prompt+(p.hide?"":raw)); p.fn(raw); this.emit(); return; }
  if(this.mode==="login"){ this.apLogin(); this.emit(); return; }
  this.print(this.prompt()+raw); const line=raw.trim(); if(!line){ this.emit(); return; }
  if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw);
  const out=apCmd(this,line); if(out) this.print(out); this.emit(); };
function apAbbr(w,full,min){ w=String(w||"").toLowerCase(); return w.length>=(min||1)&&full.indexOf(w)===0; }
function apCmd(sh,line){ const net=sh.net, dv=net.dev(sh.id), c=dv.cfg, t=line.split(/\s+/), R=net.wl||{aps:{}}, A=R.aps[sh.id]||{}, self=sh;
  const w0=(t[0]||"").toLowerCase();
  if(apAbbr(w0,"enable",2)){ if(sh.priv) return null; sh.ask("Password: ",function(p){ if(p==="Cisco"){ sh.priv=true; } else sh.print(["% Bad secrets",""]); },true); return null; }
  if(apAbbr(w0,"disable",4)){ sh.priv=false; return null; }
  if(apAbbr(w0,"exit",2)||apAbbr(w0,"logout",2)){ sh.mode="login"; sh.priv=false; sh.print(["",""]); sh.print(["User Access Verification",""]); sh.apLogin(); return null; }
  if(apAbbr(w0,"terminal",3)) return null;
  if(apAbbr(w0,"show",2)){ const a=(t[1]||"").toLowerCase(), b=(t[2]||"").toLowerCase(), d=(t[3]||"").toLowerCase();
    if(apAbbr(a,"version",2)){ const m=WL.apModels[dv.ap.model];
      return ["","cisco "+dv.ap.model+" ARMv8 Processor rev 4 (v8l) with 1028296/586060K bytes of memory.","Processor board ID "+serialOf(sh.id,"ap").replace("JAE","FJC"),"AP Running Image     : "+m.ver,"Primary Boot Image   : "+m.ver,"Backup Boot Image    : 17.9.5.47",
        "Primary Boot Image Hash: "+hex(h32(sh.id+"img"),8)+hex(h32(sh.id+"img2"),8),"1 Multigigabit Ethernet interfaces","2 802.11 Radios","Radio Driver version : 9.0.5.5-W8964","Radio FW version : 9.1.8.1","NSS FW version : 2.4.26","",
        "Base ethernet MAC Address            : "+wlApMac(sh.id).toUpperCase().replace(/\./g,"").replace(/(..)(?!$)/g,"$1:"),"Part Number                          : 74-124810-04","PCA Assembly Number                  : 002-101400-01","Top Assembly Part Number             : 068-101100-01",
        "Product/Model Number                 : "+dv.ap.model,"Top Revision Number                  : A0","Product Name                         : Catalyst 9120",""]; }
    if(apAbbr(a,"ip",2)&&apAbbr(b,"interface",3)){ const ok=!!(net.view&&net.view.epBy[sh.id]&&net.view.epBy[sh.id].Ethernet0&&net.view.epBy[sh.id].Ethernet0.up);
      return ["Interface                  IP-Address      Method  Status                Protocol","wired0                     "+padR(c.ip||"unassigned",16)+padR(c.dhcp&&c.dhcp.on?"DHCP":"manual",8)+padR(ok?"up":"down",22)+(ok?"up":"down"),
        "wired1                     unassigned      unset   administratively down down",""]; }
    if(apAbbr(a,"capwap",2)&&apAbbr(b,"client",2)&&apAbbr(d,"rcb",2)){ const wd=A.joined?net.dev(A.wlc):null;
      return ["AdminState                  : ADMIN_ENABLED","SwVer                       : "+WL.apModels[dv.ap.model].ver,"NumFilledSlots              : 2","Name                        : "+wlApName(dv),"Location                    : "+(dv.ap.loc||"default location"),
        "MwarName                    : "+(wd?wd.cfg.host:""),"MwarApMgrIp                 : "+(A.joined?n2ip(A.wlcIp):"0.0.0.0"),"MwarHwVer                   : 0.0.0.0","ApMode                      : "+(A.mode==="Flex"?"FlexConnect":"Local"),"ApSubMode                   : Not Configured",
        "Link-Encryption             : Disabled","OperationState              : "+(A.joined?"UP":A.standalone?"STANDALONE":"DOWN"),"CAPWAP Path MTU             : 1485","LinkAuditing                : disabled","ApRole                      : NONE","ApMeshRole                  : NONE",""]; }
    if(apAbbr(a,"capwap",2)&&apAbbr(b,"ip",2)){ const pr=dv.ap.prim;
      return ["IP Address        : "+(c.ip||"0.0.0.0"),"IP netmask        : "+(c.mask||"0.0.0.0"),"Default Gateway   : "+(c.gw||"0.0.0.0"),"Static IP         : "+(c.dhcp&&c.dhcp.on?"Disabled":"Enabled"),
        "Primary Controller: "+(pr?pr.name+" "+pr.ip:"Not Configured"),"Discovered by DHCP option 43 : "+((c.dhcp&&c.dhcp.opt43&&c.dhcp.opt43.join(", "))||"none"),""]; }
    if(apAbbr(a,"dhcp",2)&&apAbbr(b,"lease",2)){ if(!c.dhcp||!c.dhcp.on) return ["% DHCP is not enabled (static IP)"]; if(!c.dhcp.srv) return ["No lease information"];
      return ["Lease Information","  interface   : wired0","  fixed-address : "+c.ip,"  subnet-mask : "+c.mask,"  routers     : "+(c.gw||""),"  dhcp-server-identifier : "+(c.dhcp.gi||""),"  vendor-encapsulated-options (43) : "+(c.dhcp.opt43hex||"none"),""]; }
    if(apAbbr(a,"logging",3)){ const L=(net.r(sh.id).wlLog||[]).slice(-40); return L.length?L.concat([""]):["No logs",""]; }
    if(apAbbr(a,"controllers",3)&&/^dot11radio/i.test(t[2]||"")){ const sl=/1$/.test(t[2]||t[3]||"")||t[3]==="1"?"5":"24", X=A.radios&&A.radios[sl]; const r=dv.ap.radio[sl];
      return ["Radio Info Summary:","Radio: "+(sl==="5"?"5.0GHz":"2.4GHz")+" ("+(X&&X.up?"UP":"DOWN")+")","Channel: "+(X?X.ch:"-")+(r.ch?" (static)":" (DCA)"),"Tx Power: level "+(X?X.lvl:"-")+(X?" ("+wlDbm(sl,X.lvl)+" dBm)":""),"Clients: "+(X?X.clients:0),"Channel Utilization: "+(X?X.util:0)+"%",""]; }
    if(apAbbr(a,"running-config",3)||apAbbr(a,"run",3)) return ["AP Name           : "+wlApName(dv),"AP IP address     : "+(c.ip||"0.0.0.0"),"AP Mode           : "+(A.mode==="Flex"?"FlexConnect":"Local"),""];
    if(apAbbr(a,"clock",2)) return [new Date().toTimeString().slice(0,8)+".000 JST "+new Date().toDateString(),""];
    return ["% Invalid input detected at '^' marker.",""]; }
  if(apAbbr(w0,"capwap",3)){ if(!sh.priv) return ["% Invalid input detected at '^' marker."," (privileged mode is needed: enable)",""]; const a=(t[1]||"").toLowerCase(), b=(t[2]||"").toLowerCase();
    if(a==="ap"&&b==="primary-base"){ if(!t[3]||ip2n(t[4]||"")==null) return ["% Incomplete command. (capwap ap primary-base <controller-name> <controller-ip>)",""]; dv.ap.prim={name:t[3],ip:t[4]}; net.recompute(); if(net.onChange) net.onChange(sh.id); return null; }
    if(a==="ap"&&b==="hostname"){ if(!t[3]) return ["% Incomplete command.",""]; wlRename(dv,t[3]); net.recompute(); if(net.onChange) net.onChange(sh.id); return null; }
    if(a==="ap"&&b==="ip"){ if(t[3]==="dhcp"){ c.dhcp={on:true,srv:null}; c.ip=null; c.mask=null; c.gw=null; net.recompute(); if(net.onChange) net.onChange(sh.id); return null; }
      const ip=ip2n(t[3]||""), mk=ip2n(t[4]||""), gw=ip2n(t[5]||""); if(ip==null||mk==null||maskLen(mk)<0||gw==null) return ["% Incomplete command. (capwap ap ip <address> <netmask> <gateway>)",""];
      c.ip=t[3]; c.mask=t[4]; c.gw=t[5]; c.dhcp=null; net.recompute(); if(net.onChange) net.onChange(sh.id); return null; }
    return ["% Invalid input detected at '^' marker.",""]; }
  if(apAbbr(w0,"clear",2)){ if(!sh.priv) return ["% Invalid input detected at '^' marker.",""]; if(/^capwap$/i.test(t[1]||"")&&/^ap$/i.test(t[2]||"")&&/^private-config$/i.test(t[3]||"")){ dv.ap.prim=null; dv.ap.name=null; c.host=wlApDefName(sh.id); c.dhcp={on:true,srv:null}; c.ip=null; c.mask=null; c.gw=null; wlApReload(net,sh.id); return ["Private config cleared. The AP restarts.",""]; } return ["% Invalid input detected at '^' marker.",""]; }
  if(apAbbr(w0,"reload",3)){ if(!sh.priv) return ["% Invalid input detected at '^' marker.",""]; wlApReload(net,sh.id); return ["Proceed with reload command (cold)? [confirm]","","Writing reload reason: Reload command"," ...the AP restarts and joins the controller again",""]; }
  if(apAbbr(w0,"ping",2)){ const ip=ip2n(t[1]||""); if(ip==null) return ["% Unrecognized host or address",""]; net.recompute(); const r=net.ping(sh.id,ip,null,true,5); if(net.onPing) net.onPing(sh.id,r);
    let ok=0; const marks=[0,1,2,3,4].map(function(i){ const g=r.ok&&!(r.lost&&r.lost[i]); if(g) ok++; return g?"!":"."; }).join("");
    return ["Sending 5, 100-byte ICMP Echos to "+t[1]+", timeout is 2 seconds",marks,"Success rate is "+(ok*20)+" percent ("+ok+"/5)"+(ok?", round-trip min/avg/max = 1/2/4 ms":""),""]; }
  return ["% Invalid input detected at '^' marker.",""]; }

/* =====================================================================
   端末（Wi-Fi のノート PC）：netsh wlan と ipconfig の表示
   ===================================================================== */
function wlPct(r){ return Math.max(0,Math.min(100,2*(r+100))); }
function wlMacColon(m){ return m.replace(/\./g,"").replace(/(..)(?!$)/g,"$1:"); }
function wlCliState(net,id){ return net.wl&&net.wl.cli[id]||{nets:[]}; }
function wifiConnect(net,id,ssid,prof){ const dv=net.dev(id); if(!isWifi(dv)) return false; const W=dv.wifi; W.profs=W.profs||{}; if(prof) W.profs[ssid]=Object.assign({},W.profs[ssid]||{},prof); W.conn=ssid; W.on=true;
  const M=net.wlMem||(net.wlMem={}); (M[id]||(M[id]={})).needDhcp=true; net.recompute(); if(net.onChange) net.onChange(id); return true; }
function wifiDisconnect(net,id){ const dv=net.dev(id); if(!isWifi(dv)) return; dv.wifi.conn=null; net.recompute(); if(net.onChange) net.onChange(id); }
function wlNetsh(sh,t){ const net=sh.net, dv=net.dev(sh.id), W=dv.wifi, C=wlCliState(net,sh.id), a=t.slice(1).map(function(x){ return x.toLowerCase(); });
  const kv={}; t.slice(1).forEach(function(x){ const m=/^([^=]+)=(.*)$/.exec(x); if(m) kv[m[1].toLowerCase()]=m[2].replace(/^"|"$/g,""); });
  if(a[0]!=="wlan") return ["The following command was not found: "+t.slice(1).join(" ")+".",""];
  if(a[1]==="show"&&a[2]==="interfaces"){ const on=!!C.assoc, st=on?"connected":W.conn&&(C.why==="psk"||C.why==="reject"||C.why==="radius")?"disconnected":W.conn&&C.why!=="notfound"&&C.why!=="idle"?"authenticating":"disconnected";
    const L=["","There is 1 interface on the system: ","","    Name                   : Wi-Fi","    Description            : Intel(R) Wi-Fi 6 AX201 160MHz","    GUID                   : "+hex(h32(sh.id+"g1"),8)+"-"+hex(h32(sh.id+"g2"),4)+"-"+hex(h32(sh.id+"g3"),4)+"-"+hex(h32(sh.id+"g4"),4)+"-"+hex(h32(sh.id+"g5"),8)+hex(h32(sh.id+"g6"),4),
      "    Physical address       : "+wlMacColon(C.mac||macOf(sh.id,"Ethernet0")),"    Interface type         : Primary","    State                  : "+(on?"connected":st)];
    if(on) L.push("    SSID                   : "+C.ssid,"    AP BSSID               : "+wlMacColon(C.bssid),"    Band                   : "+(C.band==="5"?"5 GHz":"2.4 GHz"),"    Channel                : "+C.ch,"    Network type           : Infrastructure","    Radio type             : 802.11ax",
      "    Authentication         : "+(C.sec==="open"?"Open":C.sec==="dot1x"||C.akm==="802.1x"?"WPA2-Enterprise":"WPA2-Personal"),"    Cipher                 : "+(C.sec==="open"?"None":"CCMP"),"    Connection mode        : Profile","    Receive rate (Mbps)    : "+C.rate,"    Transmit rate (Mbps)   : "+C.rate,
      "    Signal                 : "+wlPct(C.rssi)+"% ","    Profile                : "+C.ssid);
    L.push("","    Hosted network status  : Not available",""); return L; }
  if(a[1]==="show"&&a[2]==="networks"){ const N=C.nets||[], bss=kv.mode==="bssid"; const L=["","Interface name : Wi-Fi ","There are "+N.length+" networks currently visible. ",""];
    N.forEach(function(n,i){ L.push("SSID "+(i+1)+" : "+n.ssid,"    Network type            : Infrastructure","    Authentication          : "+(n.sec==="open"?"Open":n.sec==="dot1x"?"WPA2-Enterprise":"WPA2-Personal"),"    Encryption              : "+(n.sec==="open"?"None":"CCMP"));
      if(bss) L.push("    BSSID 1                 : "+wlMacColon(n.bssid),"         Signal             : "+wlPct(n.rssi)+"%  ","         Radio type         : 802.11ax","         Band               : "+(n.band==="5"?"5 GHz":"2.4 GHz"),"         Channel            : "+n.ch);
      L.push(""); }); return L; }
  if(a[1]==="show"&&a[2]==="profiles"){ const P=Object.keys(W.profs||{}); return ["","Profiles on interface Wi-Fi:","","Group policy profiles (read only)","---------------------------------","    <None>","","User profiles","-------------"].concat(P.length?P.map(function(p){ return "    All User Profile     : "+p; }):["    <None>"]).concat([""]); }
  if(a[1]==="connect"){ const n=kv.name||kv.ssid; if(!n) return ["The syntax of the command is:","connect [name=]<string> [[ssid=]<string>] [[interface=]<string>]",""]; if(!(W.profs||{})[n]) return ['There is no profile "'+n+'" assigned to the specified interface.',""];
    wifiConnect(net,sh.id,n,null); return ["Connection request was completed successfully.",""]; }
  if(a[1]==="disconnect"){ wifiDisconnect(net,sh.id); return ['Disconnection request was completed successfully for interface "Wi-Fi".',""]; }
  if(a[1]==="delete"&&a[2]==="profile"){ const n=kv.name; if(!n||!(W.profs||{})[n]) return ['Profile "'+(n||"")+'" is not found on any interface.',""]; delete W.profs[n]; if(W.conn===n) wifiDisconnect(net,sh.id); return ['Profile "'+n+'" is deleted from interface "Wi-Fi".',""]; }
  if(a[1]==="set"&&a[2]==="profileparameter"){ const n=kv.name; if(!n||!(W.profs||{})[n]) return ['Profile "'+(n||"")+'" is not found on any interface.',""]; if(kv.keymaterial!=null) W.profs[n].key=kv.keymaterial; net.recompute(); if(net.onChange) net.onChange(sh.id); return ['Profile "'+n+'" on interface "Wi-Fi" updated successfully.',""]; }
  return ["The following command was not found: "+t.slice(1).join(" ")+".",""]; }
(function(){ const s0=PcShell.prototype.submit; PcShell.prototype.submit=function(raw){ const dv=this.net&&this.net.dev(this.id); if(!dv||!isWifi(dv)||this.remote||this.busy||this.pend) return s0.apply(this,arguments);
  const t=String(raw||"").trim().split(/\s+/), cmd=(t[0]||"").toLowerCase();
  if(cmd==="netsh"){ this.print(this.prompt()+raw); if(this.hist[this.hist.length-1]!==raw) this.hist.push(raw); this.print(wlNetsh(this,t)); this.emit(); return; }
  if(cmd==="ipconfig"){ const p0=this.print; this.print=function(x){ const f=function(l){ return typeof l==="string"?l.replace("FastEthernet0 Connection:(default port)","Wireless0 Connection:(default port)"):l; }; return p0.call(this,Array.isArray(x)?x.map(f):f(x)); };
    try{ return s0.apply(this,arguments); } finally{ this.print=p0; } }
  return s0.apply(this,arguments); }; })();
