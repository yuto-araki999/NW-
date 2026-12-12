/* =====================================================================
   Phase 49 — 無線 LAN：Catalyst 9800 ワイヤレス コントローラー（WLC）、Catalyst 9100 AP（CAPWAP・ローカル／FlexConnect）、
   無線の端末（ノート PC）、電波（チャネル・出力・RSSI・同一チャネル干渉）とローミング
   - WLC は L3 スイッチの変種（dv.wlc、ポートは TenGigabitEthernet0/0/0〜3、管理は SVI）。設定は cfg.wl
   - AP は PC の変種（dv.ap）：DHCP（option 43）か固定の WLC 指定で WLC を見つけ、UDP 5246/5247 が通れば登録（Registered）
   - 端末は PC の変種（dv.wifi）：AP の電波が届く範囲で SSID につなぐ。ローカルモードは WLC の VLAN、FlexConnect のローカル
     スイッチングは AP の先のスイッチの VLAN に入る（computeView の L2 に足す）
   ===================================================================== */
const WL={model:"C9800-40-K9",ver:"17.12.4",verL:"17.12.4",img:"C9800_IOSXE-K9",
  ports:["TenGigabitEthernet0/0/0","TenGigabitEthernet0/0/1","TenGigabitEthernet0/0/2","TenGigabitEthernet0/0/3"],
  apModels:{"C9120AXI-Q":{cc:"JP",rd:"-Q",ver:"17.12.4.0"},"C9130AXI-Q":{cc:"JP",rd:"-Q",ver:"17.12.4.0"},"C9120AXI-B":{cc:"US",rd:"-B",ver:"17.12.4.0"}},
  ch5:[36,40,44,48,52,56,60,64,100,104,108,112,116,120,124,128,132,136,140],ch24:[1,6,11],
  pw5:[20,17,14,11,8,5,2,-1],pw24:[17,14,11,8,5,2,-1,-4],
  pxPerM:5,good:-72,min:-80,roam:-70,cca:-82,noise:-95,
  countries:{JP:"Japan",US:"United States",GB:"United Kingdom",DE:"Germany",CN:"China",KR:"Korea Republic"}};
var WL_MACP={};
function isWlc(dv){ return !!dv&&!!dv.wlc; }
function isAp(dv){ return !!dv&&!!dv.ap; }
function isWifi(dv){ return !!dv&&!!dv.wifi; }
function wlMacKey(m){ const x=String(m||"").toLowerCase().replace(/[^0-9a-f]/g,""); return x.length===12?x:null; }
function wlMacDot(k){ return k.slice(0,4)+"."+k.slice(4,8)+"."+k.slice(8,12); }
function wlApMac(id){ return macOf(id,"Ethernet0"); }
/* the radio MAC (base BSSID) of an AP: the Ethernet MAC + 0x10 in the last byte, low nibble 0 */
function wlRadioMac(id){ const k=wlMacKey(wlApMac(id)); const n=(parseInt(k.slice(6),16)+0x1000)&0xffff00; return wlMacDot(k.slice(0,6)+hex(n,6)); }
function wlBssid(id,slot,wid){ const k=wlMacKey(wlRadioMac(id)); const n=(parseInt(k.slice(6),16)+(slot===1?0x10:0)+((wid||1)-1)%16)&0xffffff; return wlMacDot(k.slice(0,6)+hex(n,6)); }
function wlApDefName(id){ return "AP"+wlApMac(id).toUpperCase(); }
function wlApName(dv){ return (dv.ap&&dv.ap.name)||wlApDefName(dv.id); }
(function(){ const m0=macOf; macOf=function(d,i){ const p=WL_MACP[d]; if(!p) return m0.apply(this,arguments); const x=h32(d+"|wlmac"); return p+hex(x>>>16&255,2)+"."+hex(x&0xffff,4); }; })();
function wlReg(dv){ if(dv.ap) WL_MACP[dv.id]="00a2.ee"; else if(dv.wifi) WL_MACP[dv.id]="8c8d.28"; }

/* ---------- WLC の設定（cfg.wl） ---------- */
function wlDefault(){ return {mgmt:null,country:["JP"],wlans:{},
  pols:{"default-policy-profile":{vlan:"default",shut:false,central:true,cdhcp:true,cassoc:true,cauth:true,aaa:false,desc:"default policy profile",dflt:true}},
  ptags:{"default-policy-tag":{wl:[],desc:"default policy-tag",dflt:true}},
  stags:{"default-site-tag":{local:true,flex:null,apj:null,desc:"default site tag",dflt:true}},
  rtags:{"default-rf-tag":{desc:"default RF tag",dflt:true}},
  flex:{"default-flex-profile":{nat:1,vlans:{},desc:"default flex profile",dflt:true}},
  aps:{},dot1xL:{}}; }
function wlC(c){ if(!c.wl) c.wl=wlDefault(); return c.wl; }
function wlNewWlan(id,ssid){ return {id:id,ssid:ssid,shut:true,wpa:true,wpa2:true,aes:true,akmDot1x:true,akmPsk:false,psk:null,pskType:0,authList:null,bcast:true}; }
function wlNewPol(){ return {vlan:"default",shut:true,central:true,cdhcp:true,cassoc:true,cauth:true,aaa:false,desc:null}; }
/* WLAN のセキュリティの種類：open・psk・dot1x・mixed・none（AKM がない） */
function wlSecKind(w){ if(!w.wpa||!w.wpa2){ return "open"; } if(w.akmPsk&&w.akmDot1x) return "mixed"; if(w.akmPsk) return "psk"; if(w.akmDot1x) return "dot1x"; return "none"; }
function wlSecText(w){ const k=wlSecKind(w); return k==="open"?"[open]":k==="psk"?"[WPA2][PSK][AES]":k==="dot1x"?"[WPA2][802.1x][AES]":k==="mixed"?"[WPA2][802.1x + PSK][AES]":"[WPA2][AES]"; }
function wlSecWin(w){ const k=wlSecKind(w); return k==="open"?"Open":k==="dot1x"?"WPA2-Enterprise":"WPA2-Personal"; }

/* ---------- 機器 ---------- */
Net.prototype.makeWlc=function(id){ const dv=this.dev(id); if(!dv||dv.type!=="l3switch") return null; delete dv.sup; delete dv.legacy; delete dv.stack;
  dv.wlc={model:WL.model}; dv.ports=WL.ports.slice();
  dv.cfg=newCfgDev(dv,dv.cfg.host); const c=dv.cfg; c.routing=true; wlC(c);
  Object.keys(c.ifs).forEach(function(n){ const f=c.ifs[n]; if(f.sw) f.sw.enc="dot1q"; });
  return dv; };
Net.prototype.makeAp=function(id,model){ const dv=this.dev(id); if(!dv||dv.type!=="pc") return null; dv.ap={model:WL.apModels[model]?model:"C9120AXI-Q",name:null,prim:null,radio:{"24":{ch:null,pw:null,shut:false},"5":{ch:null,pw:null,shut:false}},loc:null}; wlReg(dv);
  const c=dv.cfg; c.ip=null; c.mask=null; c.gw=null; c.dhcp={on:true,srv:null}; c.host=wlApDefName(id); return dv; };
Net.prototype.makeWifi=function(id){ const dv=this.dev(id); if(!dv||dv.type!=="pc") return null; dv.wifi={on:true,profs:{},conn:null}; wlReg(dv);
  const c=dv.cfg; c.ip=null; c.mask=null; c.gw=null; c.dhcp={on:true,srv:null}; return dv; };
(function(){ const n0=newCfgDev; newCfgDev=function(dv,host){ const c=n0.apply(this,arguments); if(isWlc(dv)){ c.wl=wlDefault(); c.routing=true; Object.keys(c.ifs).forEach(function(n){ if(c.ifs[n].sw) c.ifs[n].sw.enc="dot1q"; }); } return c; }; })();
/* 読み込み時の移行（L3 スイッチを C9400 にする処理）から WLC を外す */
(function(){ const m0=Net.prototype.migrate; Net.prototype.migrate=function(){ const D=this.data.devs; if(!D.some(isWlc)) return m0.apply(this,arguments);
  this.data.devs=D.filter(function(d){ return !isWlc(d); }); try{ return m0.apply(this,arguments); } finally{ this.data.devs=D; } }; })();
(function(){ const m0=devModel; devModel=function(d){ if(isWlc(d)) return d.wlc.model; if(isAp(d)) return d.ap.model; if(isWifi(d)) return "Wi-Fi 6 AX201"; return m0(d); }; })();

/* ---------- running-config ---------- */
function wlCfgLines(c,L){ const W=c.wl; if(!W) return;
  Object.keys(W.aps).sort().forEach(function(k){ const A=W.aps[k]; L.push("ap "+wlMacDot(k)); if(A.ptag) L.push(" policy-tag "+A.ptag); if(A.rtag) L.push(" rf-tag "+A.rtag); if(A.stag) L.push(" site-tag "+A.stag); L.push("!"); });
  if(W.mgmt) L.push("wireless management interface "+W.mgmt);
  Object.keys(W.flex).sort().forEach(function(n){ const F=W.flex[n]; L.push("wireless profile flex "+n); if(F.desc) L.push(" description "+(F.dflt?'"'+F.desc+'"':F.desc)); if(F.nat!==1) L.push(" native-vlan-id "+F.nat);
    Object.keys(F.vlans).sort().forEach(function(v){ L.push(" vlan-name "+v," vlan-id "+F.vlans[v]); }); });
  Object.keys(W.pols).sort().forEach(function(n){ const P=W.pols[n]; L.push("wireless profile policy "+n); if(P.aaa) L.push(" aaa-override");
    if(P.cassoc===false) L.push(" no central association"); if(P.cdhcp===false) L.push(" no central dhcp"); if(P.central===false) L.push(" no central switching"); if(P.cauth===false) L.push(" no central authentication");
    if(P.desc) L.push(" description "+P.desc); if(P.vlan!=null) L.push(" vlan "+P.vlan); L.push(P.shut?" shutdown":" no shutdown"); });
  Object.keys(W.stags).sort().forEach(function(n){ const S=W.stags[n]; L.push("wireless tag site "+n); if(S.desc) L.push(" description "+(S.dflt?'"'+S.desc+'"':S.desc)); if(S.apj) L.push(" ap-profile "+S.apj); if(S.flex) L.push(" flex-profile "+S.flex); if(!S.local) L.push(" no local-site"); });
  Object.keys(W.ptags).sort().forEach(function(n){ const T=W.ptags[n]; L.push("wireless tag policy "+n); if(T.desc) L.push(" description "+(T.dflt?'"'+T.desc+'"':T.desc)); T.wl.forEach(function(m){ L.push(" wlan "+m.wlan+" policy "+m.pol); }); });
  Object.keys(W.rtags).sort().forEach(function(n){ const T=W.rtags[n]; L.push("wireless tag rf "+n); if(T.desc) L.push(" description "+(T.dflt?'"'+T.desc+'"':T.desc)); if(T.p24) L.push(" 24ghz-rf-policy "+T.p24); if(T.p5) L.push(" 5ghz-rf-policy "+T.p5); });
  (W.country||[]).forEach(function(k){ L.push("wireless country "+k); });
  Object.keys(W.wlans).sort(function(a,b){ return W.wlans[a].id-W.wlans[b].id; }).forEach(function(n){ const w=W.wlans[n]; L.push("wlan "+n+" "+w.id+" "+w.ssid);
    if(!w.bcast) L.push(" no broadcast-ssid");
    if(!w.akmDot1x) L.push(" no security wpa akm dot1x"); if(w.akmPsk) L.push(" security wpa akm psk");
    if(w.psk!=null) L.push(" security wpa psk set-key ascii "+(w.pskType||0)+" "+w.psk);
    if(!w.aes) L.push(" no security wpa wpa2 ciphers aes"); if(!w.wpa2) L.push(" no security wpa wpa2"); if(!w.wpa) L.push(" no security wpa");
    if(w.authList) L.push(" security dot1x authentication-list "+w.authList);
    L.push(w.shut?" shutdown":" no shutdown"); });
  L.push("!"); }
(function(){ const e0=cfgEnd; cfgEnd=function(c,L){ e0.apply(this,arguments); if(c&&c.wl){ L.push("!"); wlCfgLines(c,L); } }; })();
(function(){ const rc=runningConfig; runningConfig=function(net,dv,c,header){ const L=rc.apply(this,arguments); if(!isWlc(dv)||!Array.isArray(L)) return L;
  return L.filter(function(l){ return l!==" switchport trunk encapsulation dot1q"&&l!==" negotiation auto"; }).map(function(l){ return l==="version 15.2"?"version 17.12":l; }); }; })();
/* 名前付きの dot1x 認証リスト（WLAN の security dot1x authentication-list で使う） */
def("G","aaa authentication dot1x <word~Named_authentication_list> <line~group_radius_|_group_NAME>",function(s,a,neg){ const A=aaaOf(s.c); if(!A.on) return ["% AAA must be enabled first (aaa new-model)"];
  A.dot1xL=A.dot1xL||{}; if(neg){ delete A.dot1xL[a[0]]; changed(s); return; } const w=a[1].trim().split(/\s+/), L=[]; for(let i=0;i<w.length;i++){ if(w[i]==="group"&&w[i+1]){ L.push("group "+w[i+1]); i++; } else if(w[i]==="local"||w[i]==="none") L.push(w[i]); else return s.caretAt(Math.min(s._toks.length-1,4+i)); }
  A.dot1xL[a[0]]=L; changed(s); },{neg:true,types:["l3switch","switch"]});
def("G","aaa authentication dot1x <word~Named_authentication_list>",function(s,a){ const A=aaaOf(s.c); if(A.dot1xL) delete A.dot1xL[a[0]]; changed(s); },{neg:"only",types:["l3switch","switch"]});
(function(){ const f0=cfgPreIf2; cfgPreIf2=function(c,L){ f0(c,L); const A=c.aaa; if(!A||!A.on||!A.dot1xL) return; const ks=Object.keys(A.dot1xL).sort(); if(!ks.length) return;
  ks.forEach(function(k){ L.push("aaa authentication dot1x "+k+" "+A.dot1xL[k].join(" ")); }); L.push("!"); }; })();
function wlMethods(c,list){ const A=c.aaa||{}; if(!A.on) return null; if(!list||list==="default") return A.dot1x||null; return (A.dot1xL||{})[list]||null; }

/* ---------- CLI：設定モード ---------- */
Object.assign(XMODES,{
  WLAN:{prompt:"(config-wlan)#",exit:"Exit from WLAN configuration mode"},
  WPP:{prompt:"(config-wireless-policy)#",exit:"Exit sub-mode"},
  WTP:{prompt:"(config-policy-tag)#",exit:"Exit sub-mode"},
  WTS:{prompt:"(config-site-tag)#",exit:"Exit sub-mode"},
  WTR:{prompt:"(config-rf-tag)#",exit:"Exit sub-mode"},
  WPF:{prompt:"(config-wireless-flex-profile)#",exit:"Exit sub-mode"},
  WPFV:{prompt:"(config-wireless-flex-profile-vlan)#",exit:"Exit sub-mode",chain:["WPF","G"]},
  APT:{prompt:"(config-ap-tag)#",exit:"Exit sub-mode"}});
Object.assign(KW,{wlan:"Configure WLAN",wireless:"Configure wireless commands",management:"Wireless management interface",country:"Configure country code",
  "set-key":"Configure Pre-Shared Key",akm:"Configure Authentication Key Management",psk:"Configure PSK",wpa:"Configure WPA settings",wpa2:"Configure WPA2 settings",ciphers:"Configure the cipher type",
  aes:"Enable AES",ascii:"Pre Shared Key in ascii","authentication-list":"Configure the authentication list for the WLAN","broadcast-ssid":"Broadcast SSID",
  "aaa-override":"Enable aaa override","central":"Configure central settings",switching:"Enable central switching",dhcp:"Enable central dhcp",association:"Enable central association",
  "local-site":"Local site tag","flex-profile":"Configure flex profile","native-vlan-id":"Configure native vlan for the profile","vlan-name":"Configure vlan name","vlan-id":"VLAN ID",
  "policy-tag":"Configure policy tag","site-tag":"Configure site tag","rf-tag":"Configure rf tag","ap-profile":"Configure AP join profile",tag:"Configure tag",flex:"Configure flex profile",
  dot11:"802.11 parameters",txpower:"Configure transmit power",deauthenticate:"Deauthenticate the client",global:"Use global (RRM) settings","24ghz":"802.11b network","5ghz":"802.11a network"});
Object.assign(KWP,{"wireless profile":"Configure wireless profile","wireless profile policy":"Configure policy profile","wireless tag":"Configure tag","wireless tag policy":"Configure policy tag",
  "wireless tag site":"Configure site tag","wireless tag rf":"Configure RF tag","wireless management interface":"Wireless management interface","show wlan":"WLAN","show ap":"Show AP information",
  "show wireless":"Wireless information","show wireless client":"Client information","show wlan summary":"Summary of WLANs","show ap summary":"Summary of all connected APs"});
const WLT=["l3switch"];
function wlS(s){ return isWlc(s.dv)?wlC(s.c):null; }
function wlNo(s){ return ["% This command is supported only on the wireless controller (Catalyst 9800)."]; }
function wlCh(s){ s.cfgChanged(); s.net.recompute(); if(s.net.onChange) s.net.onChange(s.id); }
function wlEnd(s){ s.mode="P"; s.wlCur=null; s.net.log(s.id,"%SYS-5-CONFIG_I: Configured from console by console",200); }
const WLMODES="WLAN WPP WTP WTS WTR WPF WPFV APT";
def(WLMODES,"end",function(s){ wlEnd(s); });
def("WLAN WPP WTP WTS WTR WPF APT","exit",function(s){ s.mode="G"; s.wlCur=null; });
def("WPFV","exit",function(s){ s.mode="WPF"; s.wlCur2=null; });
/* グローバル */
def("G","wireless management interface <if>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s); if(neg){ W.mgmt=null; wlCh(s); return; }
  if(ifKind(a[0].full)!=="svi"&&ifKind(a[0].full)!=="lo") return ["% Interface "+a[0].full+" can not be used as wireless management interface"];
  W.mgmt=a[0].full; wlCh(s); },{neg:true,types:WLT});
def("G","wireless management interface",function(s){ const W=wlS(s); if(!W) return wlNo(s); W.mgmt=null; wlCh(s); },{neg:"only",types:WLT});
def("G","wireless country <word~Country_code_(e.g._JP)>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s); const k=a[0].toUpperCase();
  if(!WL.countries[k]) return ["% Invalid country code "+a[0]];
  if(neg){ W.country=W.country.filter(function(x){ return x!==k; }); } else if(W.country.indexOf(k)<0) W.country.push(k); wlCh(s); },{neg:true,types:WLT});
def("G","wlan <word~Profile_Name> <n:1-4096~WLAN_ID> <word~SSID>",function(s,a){ const W=wlS(s); if(!W) return wlNo(s);
  const ex=W.wlans[a[0]], dup=Object.keys(W.wlans).find(function(n){ return n!==a[0]&&W.wlans[n].id===a[1]; });
  if(dup) return ["% WLAN ID "+a[1]+" is already used by WLAN profile "+dup];
  if(ex&&ex.id!==a[1]) return ["% WLAN profile "+a[0]+" already exists with WLAN ID "+ex.id];
  if(!ex) W.wlans[a[0]]=wlNewWlan(a[1],a[2]); else ex.ssid=a[2];
  s.mode="WLAN"; s.wlCur=a[0]; wlCh(s); },{types:WLT});
def("G","wlan <word~Profile_Name>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s); if(neg){ delete W.wlans[a[0]]; wlCh(s); return; }
  if(!W.wlans[a[0]]) return ["% WLAN profile "+a[0]+" does not exist. Use: wlan <profile-name> <wlan-id> <SSID>"]; s.mode="WLAN"; s.wlCur=a[0]; },{neg:true,types:WLT});
def("G","wireless profile policy <word~Profile_Name>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s);
  if(neg){ if(a[0]==="default-policy-profile") return ["% default-policy-profile cannot be deleted"]; delete W.pols[a[0]]; wlCh(s); return; }
  if(!W.pols[a[0]]) W.pols[a[0]]=wlNewPol(); s.mode="WPP"; s.wlCur=a[0]; wlCh(s); },{neg:true,types:WLT});
def("G","wireless tag policy <word~Policy_tag_name>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s);
  if(neg){ if(W.ptags[a[0]]&&W.ptags[a[0]].dflt) return ["% default-policy-tag cannot be deleted"]; delete W.ptags[a[0]]; wlCh(s); return; }
  if(!W.ptags[a[0]]) W.ptags[a[0]]={wl:[],desc:null}; s.mode="WTP"; s.wlCur=a[0]; wlCh(s); },{neg:true,types:WLT});
def("G","wireless tag site <word~Site_tag_name>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s);
  if(neg){ if(W.stags[a[0]]&&W.stags[a[0]].dflt) return ["% default-site-tag cannot be deleted"]; delete W.stags[a[0]]; wlCh(s); return; }
  if(!W.stags[a[0]]) W.stags[a[0]]={local:true,flex:null,apj:null,desc:null}; s.mode="WTS"; s.wlCur=a[0]; wlCh(s); },{neg:true,types:WLT});
def("G","wireless tag rf <word~RF_tag_name>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s);
  if(neg){ if(W.rtags[a[0]]&&W.rtags[a[0]].dflt) return ["% default-rf-tag cannot be deleted"]; delete W.rtags[a[0]]; wlCh(s); return; }
  if(!W.rtags[a[0]]) W.rtags[a[0]]={desc:null}; s.mode="WTR"; s.wlCur=a[0]; wlCh(s); },{neg:true,types:WLT});
def("G","wireless profile flex <word~Flex_profile_name>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s);
  if(neg){ if(W.flex[a[0]]&&W.flex[a[0]].dflt) return ["% default-flex-profile cannot be deleted"]; delete W.flex[a[0]]; wlCh(s); return; }
  if(!W.flex[a[0]]) W.flex[a[0]]={nat:1,vlans:{},desc:null}; s.mode="WPF"; s.wlCur=a[0]; wlCh(s); },{neg:true,types:WLT});
def("G","ap <word~Ethernet_MAC_address_(H.H.H)>",function(s,a,neg){ const W=wlS(s); if(!W) return wlNo(s); const k=wlMacKey(a[0]); if(!k||!/\./.test(a[0])&&!/[:-]/.test(a[0])) return ["% Invalid MAC address "+a[0]+" (use H.H.H)"];
  if(neg){ delete W.aps[k]; wlCh(s); return; } if(!W.aps[k]) W.aps[k]={ptag:null,stag:null,rtag:null}; s.mode="APT"; s.wlCur=k; wlCh(s); },{neg:true,types:WLT});
/* WLAN */
function wlW(s){ return wlS(s).wlans[s.wlCur]; }
def("WLAN","shutdown",function(s,a,neg){ const w=wlW(s); if(!neg&&w.shut) return; if(neg){ const k=wlSecKind(w); if(k==="none") return ["% AKM is not configured. Configure security wpa akm psk or dot1x before enabling the WLAN"]; if((k==="psk"||k==="mixed")&&w.psk==null) return ["% PSK key is not configured. Configure security wpa psk set-key before enabling the WLAN"]; }
  w.shut=!neg; wlCh(s); },{neg:true});
def("WLAN","security wpa psk set-key ascii <n:0-8~0_=_unencrypted,_8_=_encrypted> <word~Pre-shared_key>",function(s,a,neg){ const w=wlW(s); if(neg){ w.psk=null; wlCh(s); return; }
  if(a[0]!==0&&a[0]!==8) return s.caretAt(5); if(a[1].length<8||a[1].length>63) return ["% PSK should be between 8 and 63 ASCII characters"]; w.psk=a[1]; w.pskType=a[0]; wlCh(s); },{neg:true});
def("WLAN","security wpa psk set-key",function(s){ wlW(s).psk=null; wlCh(s); },{neg:"only"});
def("WLAN","security wpa akm psk",function(s,a,neg){ wlW(s).akmPsk=!neg; wlCh(s); },{neg:true});
def("WLAN","security wpa akm dot1x",function(s,a,neg){ wlW(s).akmDot1x=!neg; wlCh(s); },{neg:true});
def("WLAN","security wpa",function(s,a,neg){ wlW(s).wpa=!neg; wlCh(s); },{neg:true});
def("WLAN","security wpa wpa2",function(s,a,neg){ wlW(s).wpa2=!neg; wlCh(s); },{neg:true});
def("WLAN","security wpa wpa2 ciphers aes",function(s,a,neg){ wlW(s).aes=!neg; wlCh(s); },{neg:true});
def("WLAN","security dot1x authentication-list <word~List_Name>",function(s,a,neg){ wlW(s).authList=neg?null:a[0]; wlCh(s); },{neg:true});
def("WLAN","security dot1x authentication-list",function(s){ wlW(s).authList=null; wlCh(s); },{neg:"only"});
def("WLAN","broadcast-ssid",function(s,a,neg){ wlW(s).bcast=!neg; wlCh(s); },{neg:true});
/* ポリシープロファイル */
function wlP(s){ return wlS(s).pols[s.wlCur]; }
def("WPP","vlan <word~VLAN_ID_or_VLAN_name>",function(s,a,neg){ const P=wlP(s); if(neg){ P.vlan="default"; wlCh(s); return; } if(/^\d+$/.test(a[0])&&(+a[0]<1||+a[0]>4094)) return ["% Invalid VLAN ID "+a[0]]; P.vlan=a[0]; wlCh(s); },{neg:true});
def("WPP","vlan",function(s){ wlP(s).vlan="default"; wlCh(s); },{neg:"only"});
def("WPP","shutdown",function(s,a,neg){ wlP(s).shut=!neg; wlCh(s); },{neg:true});
def("WPP","central switching",function(s,a,neg){ wlP(s).central=!neg; wlCh(s); },{neg:true});
def("WPP","central dhcp",function(s,a,neg){ wlP(s).cdhcp=!neg; wlCh(s); },{neg:true});
def("WPP","central association",function(s,a,neg){ wlP(s).cassoc=!neg; wlCh(s); },{neg:true});
def("WPP","central authentication",function(s,a,neg){ wlP(s).cauth=!neg; wlCh(s); },{neg:true});
def("WPP","aaa-override",function(s,a,neg){ wlP(s).aaa=!neg; wlCh(s); },{neg:true});
def("WPP","description <line~Description>",function(s,a,neg){ wlP(s).desc=neg?null:a[0].trim(); wlCh(s); },{neg:true});
def("WPP","description",function(s){ wlP(s).desc=null; wlCh(s); },{neg:"only"});
def("WPP","session-timeout <n:0-86400~seconds>",function(s,a,neg){ wlP(s).stmo=neg?null:a[0]; s.cfgChanged(); },{neg:true});
def("WPP","idle-timeout <n:15-100000~seconds>",function(s,a,neg){ wlP(s).itmo=neg?null:a[0]; s.cfgChanged(); },{neg:true});
/* ポリシータグ */
function wlT(s){ return wlS(s).ptags[s.wlCur]; }
def("WTP","wlan <word~WLAN_Profile_Name> policy <word~Policy_Profile_Name>",function(s,a,neg){ const T=wlT(s); if(T.dflt) return ["% default-policy-tag cannot be modified"];
  T.wl=T.wl.filter(function(m){ return m.wlan!==a[0]; }); if(!neg) T.wl.push({wlan:a[0],pol:a[1]}); wlCh(s); },{neg:true});
def("WTP","wlan <word~WLAN_Profile_Name>",function(s,a){ const T=wlT(s); T.wl=T.wl.filter(function(m){ return m.wlan!==a[0]; }); wlCh(s); },{neg:"only"});
def("WTP","description <line~Description>",function(s,a,neg){ wlT(s).desc=neg?null:a[0].trim(); s.cfgChanged(); },{neg:true});
/* サイトタグ */
function wlSt(s){ return wlS(s).stags[s.wlCur]; }
def("WTS","local-site",function(s,a,neg){ wlSt(s).local=!neg; wlCh(s); },{neg:true});
def("WTS","flex-profile <word~Flex_profile_name>",function(s,a,neg){ wlSt(s).flex=neg?null:a[0]; wlCh(s); },{neg:true});
def("WTS","flex-profile",function(s){ wlSt(s).flex=null; wlCh(s); },{neg:"only"});
def("WTS","ap-profile <word~AP_join_profile_name>",function(s,a,neg){ wlSt(s).apj=neg?null:a[0]; s.cfgChanged(); },{neg:true});
def("WTS","description <line~Description>",function(s,a,neg){ wlSt(s).desc=neg?null:a[0].trim(); s.cfgChanged(); },{neg:true});
/* RF タグ */
def("WTR","24ghz-rf-policy <word~RF_profile_name>",function(s,a,neg){ wlS(s).rtags[s.wlCur].p24=neg?null:a[0]; s.cfgChanged(); },{neg:true});
def("WTR","5ghz-rf-policy <word~RF_profile_name>",function(s,a,neg){ wlS(s).rtags[s.wlCur].p5=neg?null:a[0]; s.cfgChanged(); },{neg:true});
def("WTR","description <line~Description>",function(s,a,neg){ wlS(s).rtags[s.wlCur].desc=neg?null:a[0].trim(); s.cfgChanged(); },{neg:true});
/* Flex プロファイル */
function wlF(s){ return wlS(s).flex[s.wlCur]; }
def("WPF","native-vlan-id <n:1-4094~VLAN_ID>",function(s,a,neg){ wlF(s).nat=neg?1:a[0]; wlCh(s); },{neg:true});
def("WPF","native-vlan-id",function(s){ wlF(s).nat=1; wlCh(s); },{neg:"only"});
def("WPF","vlan-name <word~VLAN_name>",function(s,a,neg){ const F=wlF(s); if(neg){ delete F.vlans[a[0]]; wlCh(s); return; } if(F.vlans[a[0]]==null) F.vlans[a[0]]=1; s.mode="WPFV"; s.wlCur2=a[0]; wlCh(s); },{neg:true});
def("WPF","description <line~Description>",function(s,a,neg){ wlF(s).desc=neg?null:a[0].trim(); s.cfgChanged(); },{neg:true});
def("WPFV","vlan-id <n:1-4094~VLAN_ID>",function(s,a,neg){ wlF(s).vlans[s.wlCur2]=neg?1:a[0]; wlCh(s); },{neg:true});
/* AP のタグ */
function wlAt(s){ return wlS(s).aps[s.wlCur]; }
def("APT","policy-tag <word~Policy_tag_name>",function(s,a,neg){ wlAt(s).ptag=neg?null:a[0]; wlCh(s); },{neg:true});
def("APT","site-tag <word~Site_tag_name>",function(s,a,neg){ wlAt(s).stag=neg?null:a[0]; wlCh(s); },{neg:true});
def("APT","rf-tag <word~RF_tag_name>",function(s,a,neg){ wlAt(s).rtag=neg?null:a[0]; wlCh(s); },{neg:true});
def("APT","policy-tag",function(s){ wlAt(s).ptag=null; wlCh(s); },{neg:"only"});
def("APT","site-tag",function(s){ wlAt(s).stag=null; wlCh(s); },{neg:"only"});
def("APT","rf-tag",function(s){ wlAt(s).rtag=null; wlCh(s); },{neg:"only"});

/* ---------- WLC から AP を操作する exec コマンド ---------- */
function wlApByName(s,name){ const R=s.net.wl; if(!R) return null; const k=Object.keys(R.aps).find(function(id){ const A=R.aps[id]; return A.wlc===s.id&&A.joined&&A.name===name; }); return k?s.net.dev(k):null; }
function wlApNf(name){ return ["% AP "+name+" is not joined to this controller"]; }
def("P","ap name <word~Cisco_AP_name> name <word~New_AP_name>",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]);
  if(!/^[\x21-\x7e]{1,32}$/.test(a[1])) return ["% Invalid AP name"]; wlRename(ap,a[1]); s.net.recompute(); if(typeof renderCanvas==="function"&&typeof App!=="undefined"&&App.net===s.net) renderCanvas(); if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT});
def("P","ap name <word~Cisco_AP_name> location <line~Location>",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]); ap.ap.loc=a[1].trim().replace(/^"|"$/g,"")||null; if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT});
["24ghz","5ghz"].forEach(function(b){ const k=b==="5ghz"?"5":"24", chs=b==="5ghz"?WL.ch5:WL.ch24;
  def("P","ap name <word~Cisco_AP_name> dot11 "+b+" channel <n:1-196~Channel_number>",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]);
    if(chs.indexOf(a[1])<0) return ["% Channel "+a[1]+" is not supported in the configured country"]; ap.ap.radio[k].ch=a[1]; s.net.recompute(); if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT});
  def("P","ap name <word~Cisco_AP_name> dot11 "+b+" channel global",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]); ap.ap.radio[k].ch=null; s.net.recompute(); if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT});
  def("P","ap name <word~Cisco_AP_name> dot11 "+b+" txpower <n:1-8~Power_level>",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]); ap.ap.radio[k].pw=a[1]; s.net.recompute(); if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT});
  def("P","ap name <word~Cisco_AP_name> dot11 "+b+" txpower auto",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]); ap.ap.radio[k].pw=null; s.net.recompute(); if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT});
  def("P","ap name <word~Cisco_AP_name> dot11 "+b+" shutdown",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]); ap.ap.radio[k].shut=true; s.net.recompute(); if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT});
  def("P","ap name <word~Cisco_AP_name> no dot11 "+b+" shutdown",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]); ap.ap.radio[k].shut=false; s.net.recompute(); if(s.net.onChange) s.net.onChange(ap.id); },{types:WLT}); });
def("P","ap name <word~Cisco_AP_name> reset",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const ap=wlApByName(s,a[0]); if(!ap) return wlApNf(a[0]); wlApReload(s.net,ap.id); },{types:WLT});
def("P","wireless client mac-address <word~MAC_address> deauthenticate",function(s,a){ if(!isWlc(s.dv)) return wlNo(s); const k=wlMacKey(a[0]), R=s.net.wl;
  const id=R&&Object.keys(R.cli).find(function(c){ const C=R.cli[c]; return C.wlc===s.id&&C.assoc&&wlMacKey(C.mac)===k; }); if(!id) return ["% Client "+a[0]+" not found"];
  wlDeauth(s.net,id); },{types:WLT});
/* AP の再起動（電源を入れ直したのと同じ：登録をやり直す。端末はつなぎ直し） */
function wlApReload(net,id){ const M=net.wlMem||(net.wlMem={}); const m=M[id]||(M[id]={}); m.boot=Date.now(); m.flexSnap=null; m.down=Date.now()+4000; net.recompute(); if(net.onChange) net.onChange(id);
  setTimeout(function(){ if(m.down&&m.down<=Date.now()+50){ m.down=null; net.recompute(); if(net.onChange) net.onChange(id); } },4100); }
function wlDeauth(net,id){ const M=net.wlMem||(net.wlMem={}); const m=M[id]||(M[id]={}); m.deauth=Date.now()+1500; m.needDhcp=true; m.auth=null; m.ap=null; net.recompute(); if(net.onChange) net.onChange(id);
  setTimeout(function(){ if(m.deauth&&m.deauth<=Date.now()+50){ m.deauth=null; net.recompute(); if(net.onChange) net.onChange(id); } },1600); }

/* aaa group server radius のプロンプトは (config-sg-radius)# */
(function(){ const p0=Session.prototype.prompt; Session.prototype.prompt=function(){ const r=p0.apply(this,arguments); if(this.remote||this.pend||this.mode!=="AGS") return r;
  const g=this.c&&this.c.aaa&&this.c.aaa.groups&&this.c.aaa.groups[this.srvName]; return g&&g.type==="radius"?String(r).replace("(config-sg-tacacs+)#","(config-sg-radius)#"):r; }; })();
/* AP の名前を変えたら、キャンバスの名前も合わせる（今の名前か「AP+数字」のときだけ） */
function wlRename(dv,name){ const old=wlApName(dv); if(dv.label===old||/^AP\d+$/.test(dv.label||"")||/^AP[0-9A-F]{4}\./.test(dv.label||"")) dv.label=name; dv.ap.name=name; dv.cfg.host=name; }
/* WLC の設定を変えたら（AAA の鍵など、それだけでは再計算しないものも）、コマンドのあとで再計算する（端末がつなぎ直す） */
(function(){ const c0=Session.prototype.cfgChanged; Session.prototype.cfgChanged=function(){ c0.apply(this,arguments); const net=this.net, id=this.id; if(!net||!isWlc(this.dv)||net._wlRcQ) return;
  net._wlRcQ=true; Promise.resolve().then(function(){ net._wlRcQ=false; try{ net.recompute(); if(net.onChange) net.onChange(id); }catch(e){} }); }; })();
