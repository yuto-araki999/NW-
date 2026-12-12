/* ===================================================================================================
   IOS XE programmability: RESTCONF (HTTPS 443) and NETCONF (SSH 830) on Catalyst 9000 (isC9k).
   YANG data (Cisco-IOS-XE-native subset, ietf-interfaces) is read from the running-config and written as CLI lines.
   =================================================================================================== */
/* ---------- XML (small parser / serializer) ---------- */
var YX={};
YX.esc=function(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); };
YX.escA=function(s){ return YX.esc(s).replace(/"/g,"&quot;"); };
YX.unesc=function(s){ return String(s).replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,function(m,n){ return String.fromCharCode(+n); }).replace(/&#x([0-9a-f]+);/gi,function(m,n){ return String.fromCharCode(parseInt(n,16)); }).replace(/&amp;/g,"&"); };
YX.parse=function(src){ const s=String(src); let i=0; const root={name:"#doc",attrs:{},kids:[],text:""}; const st=[root];
  const err=function(m){ const e=new Error(m); e.xml=true; throw e; };
  while(i<s.length){ if(s[i]!=="<"){ const j=s.indexOf("<",i); const t=s.slice(i,j<0?s.length:j); st[st.length-1].text+=YX.unesc(t); i=j<0?s.length:j; continue; }
    if(s.startsWith("<?",i)){ const j=s.indexOf("?>",i); if(j<0) err("unclosed declaration"); i=j+2; continue; }
    if(s.startsWith("<!--",i)){ const j=s.indexOf("-->",i); if(j<0) err("unclosed comment"); i=j+3; continue; }
    if(s.startsWith("<![CDATA[",i)){ const j=s.indexOf("]]>",i); st[st.length-1].text+=s.slice(i+9,j); i=j+3; continue; }
    if(s.startsWith("</",i)){ const j=s.indexOf(">",i); const nm=s.slice(i+2,j).trim(); const top=st.pop(); if(!top||top.name!==nm) err("mismatched tag: expected </"+(top&&top.name)+"> got </"+nm+">"); i=j+1; continue; }
    const m=/^<([\w:.\-]+)((?:\s+[\w:.\-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/.exec(s.slice(i)); if(!m) err("not well-formed (invalid token)");
    const el={name:m[1],attrs:{},kids:[],text:""}; const re=/([\w:.\-]+)\s*=\s*("([^"]*)"|'([^']*)')/g; let a; while((a=re.exec(m[2]))) el.attrs[a[1]]=YX.unesc(a[3]!=null?a[3]:a[4]);
    st[st.length-1].kids.push(el); if(!m[3]) st.push(el); i+=m[0].length; }
  if(st.length>1) err("no element found"); return root; };
YX.local=function(n){ return String(n).replace(/^.*:/,""); };
YX.ser=function(el,pretty,ind){ ind=ind||""; const nl=pretty?"\n":"", sub=pretty?ind+pretty:""; const at=Object.keys(el.attrs||{}).map(function(k){ return " "+k+'="'+YX.escA(el.attrs[k])+'"'; }).join("");
  if(!el.kids.length){ const t=(el.text||"").trim()?el.text:""; return ind+(t?"<"+el.name+at+">"+YX.esc(t)+"</"+el.name+">":"<"+el.name+at+"/>"); }
  return ind+"<"+el.name+at+">"+nl+el.kids.map(function(k){ return YX.ser(k,pretty,sub); }).join(nl)+nl+ind+"</"+el.name+">"; };
/* ---------- the YANG model (subset) ---------- */
var YANG_NS={"Cisco-IOS-XE-native":"http://cisco.com/ns/yang/Cisco-IOS-XE-native","ietf-interfaces":"urn:ietf:params:xml:ns:yang:ietf-interfaces","ietf-ip":"urn:ietf:params:xml:ns:yang:ietf-ip","Cisco-IOS-XE-vlan":"http://cisco.com/ns/yang/Cisco-IOS-XE-vlan","Cisco-IOS-XE-ntp":"http://cisco.com/ns/yang/Cisco-IOS-XE-ntp","Cisco-IOS-XE-interfaces-oper":"http://cisco.com/ns/yang/Cisco-IOS-XE-interfaces-oper","iana-if-type":"urn:ietf:params:xml:ns:yang:iana-if-type","Cisco-IOS-XE-switch":"http://cisco.com/ns/yang/Cisco-IOS-XE-switch"};
var YANG_MOD_OF_NS={}; Object.keys(YANG_NS).forEach(function(k){ YANG_MOD_OF_NS[YANG_NS[k]]=k; });
/* list keys */
var YANG_KEYS={GigabitEthernet:["name"],TenGigabitEthernet:["name"],TwentyFiveGigE:["name"],FortyGigabitEthernet:["name"],Loopback:["name"],Vlan:["name"],"Port-channel":["name"],"vlan-list":["id"],"ip-route-interface-forwarding-list":["prefix","mask"],"fwd-list":["fwd"],"server-list":["ip-address"],"ipv4-host-list":["ipv4-host"],username:["name"],interface:["name"],address:["ip"]};
var YANG_IFTYPES=["GigabitEthernet","TenGigabitEthernet","TwentyFiveGigE","FortyGigabitEthernet","Loopback","Vlan","Port-channel"];
function yangXe(dv){ return !!dv&&!dv.lx&&!isHost(dv.type)&&typeof isC9k==="function"&&isC9k(dv); }
function yangSplitIf(n){ const t=YANG_IFTYPES.slice().sort(function(a,b){ return b.length-a.length; }).find(function(x){ return n.indexOf(x)===0; }); return t?{type:t,name:n.slice(t.length)}:null; }
function yangNumOr(s){ return /^\d+$/.test(String(s))?+s:String(s); }
/* running-config → {native:{…}, ietf:{interface:[…]}} */
function yangRead(net,dv){ const c=dv.cfg; const lines=runningConfig(net,dv,c,true).filter(function(l){ return !/^(Building configuration|Current configuration)/.test(l); }); const T=ansCfgTree(lines).kids;
  const N={version:isChassis(dv)?String(C94&&C94.verL||"17.9").replace(/^(\d+\.\d+).*$/,"$1"):"17.6"}; const IETF=[]; const ifs={}; const vl=[], rts=[], ntp=[], logh=[], users=[];
  T.forEach(function(n){ const t=n.txt; let m;
    if((m=/^hostname (\S+)$/.exec(t))) N.hostname=m[1];
    else if((m=/^ip domain[ -]name (\S+)$/.exec(t))) N.ip=Object.assign(N.ip||{},{domain:{name:m[1]}});
    else if((m=/^interface (\S+)$/.exec(t))){ const sp=yangSplitIf(m[1]); const E={name:sp?yangNumOr(sp.name):m[1]}; const I={name:m[1],type:"iana-if-type:"+(/^Vlan/.test(m[1])?"l3ipvlan":/^Loopback/.test(m[1])?"softwareLoopback":/^Port-channel/.test(m[1])?"ieee8023adLag":"ethernetCsmacd"),enabled:true,"ietf-ip:ipv4":{},"ietf-ip:ipv6":{}};
      n.kids.forEach(function(k){ let q; if((q=/^description (.+)$/.exec(k.txt))){ E.description=q[1]; I.description=q[1]; } else if(k.txt==="shutdown"){ E.shutdown=[null]; I.enabled=false; }
        else if((q=/^ip address (\S+) (\S+)$/.exec(k.txt))){ E.ip={address:{primary:{address:q[1],mask:q[2]}}}; I["ietf-ip:ipv4"]={address:[{ip:q[1],netmask:q[2]}]}; }
        else if((q=/^switchport access vlan (\d+)$/.exec(k.txt))){ E["Cisco-IOS-XE-switch:switchport"]=Object.assign(E["Cisco-IOS-XE-switch:switchport"]||{},{access:{vlan:{vlan:+q[1]}}}); }
        else if((q=/^switchport mode (access|trunk)$/.exec(k.txt))){ const S=E["Cisco-IOS-XE-switch:switchport"]=E["Cisco-IOS-XE-switch:switchport"]||{}; S.mode={}; S.mode[q[1]]={}; } });
      const tp=sp?sp.type:"GigabitEthernet"; (ifs[tp]||(ifs[tp]=[])).push(E); I.description===undefined&&delete I.description; Object.keys(I).forEach(function(){}); IETF.push(I); }
    else if((m=/^vlan (\d+)$/.exec(t))){ const V={id:+m[1]}; n.kids.forEach(function(k){ const q=/^name (\S+)$/.exec(k.txt); if(q) V.name=q[1]; }); vl.push(V); }
    else if((m=/^ip route (\S+) (\S+) (\S+)(?: (\d+))?$/.exec(t))){ let R=rts.find(function(x){ return x.prefix===m[1]&&x.mask===m[2]; }); if(!R){ R={prefix:m[1],mask:m[2],"fwd-list":[]}; rts.push(R); } R["fwd-list"].push(m[4]?{fwd:m[3],metric:+m[4]}:{fwd:m[3]}); }
    else if((m=/^ntp server (\S+)$/.exec(t))) ntp.push({"ip-address":m[1]});
    else if((m=/^logging host (\S+)$/.exec(t))) logh.push({"ipv4-host":m[1]});
    else if((m=/^username (\S+)(?: privilege (\d+))?(?: secret (\d) (\S+))?/.exec(t))){ const U={name:m[1]}; if(m[2]) U.privilege=+m[2]; if(m[4]) U.secret={encryption:m[3],secret:m[4]}; users.push(U); }
    else if((m=/^banner motd \^C$/.exec(t))){ }
  });
  if(c.motd) N.banner={motd:{banner:"^C"+c.motd+"^C"}};
  if(users.length) N.username=users;
  Object.keys(dv.vlans||{}).forEach(function(id){ const n=+id; if(n>1&&n<1002&&!vl.some(function(v){ return v.id===n; })){ const x=dv.vlans[id]; const nm=typeof x==="string"?x:(x&&x.name)||("VLAN"+String(n).padStart(4,"0")); vl.push({id:n,name:nm}); } });
  vl.forEach(function(v){ const x=(dv.vlans||{})[v.id]; if(v.name==null&&x) v.name=typeof x==="string"?x:x.name; }); vl.sort(function(a,b){ return a.id-b.id; });
  const vlist=vl.filter(function(v){ return v.id>1&&v.id<1002; }); if(vlist.length) N.vlan={"Cisco-IOS-XE-vlan:vlan-list":vlist};
  N.interface={}; YANG_IFTYPES.forEach(function(tp){ if(ifs[tp]) N.interface[tp]=ifs[tp]; });
  if(rts.length) N.ip=Object.assign(N.ip||{},{route:{"ip-route-interface-forwarding-list":rts}});
  if(logh.length) N.logging={host:{"ipv4-host-list":logh}};
  if(ntp.length) N.ntp={"Cisco-IOS-XE-ntp:server":{"server-list":ntp}};
  return {native:N,ietf:{interface:IETF}}; }
/* operational interface data (Cisco-IOS-XE-interfaces-oper) */
function yangOper(net,dv){ const V=net.view||net.recompute(); const out=[]; const c=dv.cfg;
  Object.keys(c.ifs||{}).sort().forEach(function(n){ const f=c.ifs[n]; const st=(V.ifs[dv.id]||{})[n]||{}; const up=st.st==="up"||st.pr===true; out.push({name:n,"interface-type":/^Vlan/.test(n)?"iana-iftype-l3ipvlan":/^Loopback/.test(n)?"iana-iftype-sw-loopback":"iana-iftype-ethernet-csmacd","admin-status":f.shut?"if-state-down":"if-state-up","oper-status":up&&!f.shut?"if-oper-state-ready":"if-oper-state-no-pass",description:f.desc||"",ipv4:f.ip||"0.0.0.0","ipv4-subnet-mask":f.mask||"0.0.0.0",mtu:f.mtu||1500}); }); return out; }
/* path "Cisco-IOS-XE-native:native/interface/Loopback=10/description" → navigation over {"Cisco-IOS-XE-native:native": …} */
function yangTop(D){ return {"Cisco-IOS-XE-native:native":D.native,"ietf-interfaces:interfaces":{interface:D.ietf.interface}}; }
function yangSegs(path){ return String(path).replace(/^\/+|\/+$/g,"").split("/").filter(Boolean).map(function(seg){ const i=seg.indexOf("="); const nm=decodeURIComponent(i<0?seg:seg.slice(0,i)); const keys=i<0?null:seg.slice(i+1).split(",").map(function(k){ return decodeURIComponent(k).replace(/^"|"$/g,""); }); return {name:nm,keys:keys}; }); }
function yangLocal(k){ return String(k).replace(/^[\w\-]+:/,""); }
function yangFind(obj,name){ if(!obj||typeof obj!=="object"||Array.isArray(obj)) return undefined; if(name in obj) return {k:name,v:obj[name]}; const loc=yangLocal(name); const k=Object.keys(obj).find(function(x){ return yangLocal(x)===loc; }); return k!=null?{k:k,v:obj[k]}:undefined; }
function yangNav(top,segs){ let cur=top, key=null, parentMod=null;
  for(let i=0;i<segs.length;i++){ const s=segs[i]; const f=yangFind(cur,s.name); if(!f) return {missing:true,at:i};
    let v=f.v; key=f.k; if(i===0&&!/:/.test(s.name)) return {bad:true};
    if(s.keys){ if(!Array.isArray(v)) return {missing:true,at:i}; const ks=YANG_KEYS[yangLocal(s.name)]||["name"]; const item=v.find(function(e){ return ks.every(function(k,j){ return String(e[k])===String(s.keys[j]); }); }); if(!item) return {missing:true,at:i}; v=item; }
    cur=v; }
  return {v:cur,key:key}; }
function yangJson(name,v){ const o={}; o[name]=v; return JSON.stringify(o,null,2); }
/* JSON data → XML element tree */
function yangToXml(name,v,parentNs){ const m=/^([\w\-]+):(.+)$/.exec(name); const local=m?m[2]:name; const ns=m?YANG_NS[m[1]]:null; const out=[];
  const mk=function(val){ const el={name:local,attrs:{},kids:[],text:""}; if(ns&&ns!==parentNs) el.attrs.xmlns=ns; const curNs=ns||parentNs;
    if(Array.isArray(val)&&val.length===1&&val[0]===null) return el; if(val===null) return el;
    if(typeof val==="object"&&!Array.isArray(val)) Object.keys(val).forEach(function(k){ yangToXml(k,val[k],curNs).forEach(function(x){ el.kids.push(x); }); }); else el.text=String(val); return el; };
  if(Array.isArray(v)&&!(v.length===1&&v[0]===null)) v.forEach(function(x){ out.push(mk(x)); }); else out.push(mk(v)); return out; }
/* XML element → JSON value (lists by name) */
function yangFromXml(el,parentNs){ const ns=el.attrs.xmlns||parentNs; if(!el.kids.length){ const t=(el.text||"").trim(); if(t==="") return [null]; return /^\d+$/.test(t)&&/^(name|id|vlan|privilege|metric|mtu)$/.test(YX.local(el.name))?+t:t; }
  const o={}; el.kids.forEach(function(k){ const kns=k.attrs.xmlns||ns; const mod=YANG_MOD_OF_NS[kns]; const pmod=YANG_MOD_OF_NS[ns]; const key=(mod&&mod!==pmod?mod+":":"")+YX.local(k.name); const v=yangFromXml(k,kns); v&&typeof v==="object"&&!Array.isArray(v)&&(v.__op=k.attrs["nc:operation"]||k.attrs["xc:operation"]||k.attrs.operation||undefined);
    if(YANG_KEYS[YX.local(k.name)]&&!(/^(address|interface)$/.test(YX.local(k.name))&&kns===YANG_NS["Cisco-IOS-XE-native"])){ (o[key]||(o[key]=[])).push(v); } else o[key]=v; }); return o; }
/* ---------- writing: JSON data → CLI lines ---------- */
function yangIfLines(type,E,op,cur){ const n=type+E.name; const L=["interface "+n]; const del=op==="delete"||op==="remove";
  if(del){ if(/^(Loopback|Vlan|Port-channel)$/.test(type)) return ["no interface "+n]; return ["default interface "+n]; }
  if(op==="replace"&&cur){ if(cur.description&&E.description==null) L.push(" no description"); if(cur.ip&&!E.ip) L.push(" no ip address"); if(cur.shutdown&&!E.shutdown) L.push(" no shutdown"); }
  if(E.description!=null&&typeof E.description==="object"&&E.description.__op==="delete") L.push(" no description"); else if(E.description!=null) L.push(" description "+E.description);
  const ip=E.ip&&E.ip.address&&E.ip.address.primary; if(ip&&ip.address) L.push(" ip address "+ip.address+" "+ip.mask);
  if(E.shutdown!==undefined) L.push(Array.isArray(E.shutdown)&&E.shutdown[0]===null&&!(E.shutdown.__op==="delete")?" shutdown":" no shutdown");
  const sw=E["Cisco-IOS-XE-switch:switchport"]||E.switchport; if(sw){ if(sw.mode&&sw.mode.access!==undefined) L.push(" switchport mode access"); if(sw.mode&&sw.mode.trunk!==undefined) L.push(" switchport mode trunk"); if(sw.access&&sw.access.vlan&&sw.access.vlan.vlan!=null) L.push(" switchport access vlan "+sw.access.vlan.vlan); }
  if(E.__opShut==="no") L.push(" no shutdown"); return L; }
function yangCli(D,segs,body,method){ /* returns {lines, err} */ const L=[]; const cur=yangTop(D);
  const root=segs.length?segs[0].name:null; const isNative=function(n){ return yangLocal(n)==="native"; }, isIetf=function(n){ return yangLocal(n)==="interfaces"; };
  /* merge the body into a full-tree object starting at the root */
  let tree={}, node=tree; const path=segs.slice(); if(!path.length){ return {err:"invalid-value"}; }
  for(let i=0;i<path.length;i++){ const s=path[i]; const last=i===path.length-1; const k=yangLocal(s.name);
    if(last){ if(method==="POST"){ const nk={}; const bk=Object.keys(body||{}); if(s.keys) return {err:"invalid-value"}; node[k]=node[k]||{}; bk.forEach(function(x){ node[k][yangLocal(x)]=body[x]; }); }
      else { const bk=Object.keys(body||{}); const bv=bk.length?body[bk[0]]:undefined; if(method!=="DELETE"&&bk.length&&yangLocal(bk[0])!==k) return {err:"malformed-message",msg:"invalid node name"}; let val=method==="DELETE"?{__del:true}:bv; if(Array.isArray(val)&&s.keys) val=val[0]; if(s.keys){ const ks=YANG_KEYS[k]||["name"]; const it=Object.assign({},val||{}); ks.forEach(function(kk,j){ it[kk]=yangNumOr(s.keys[j]); }); node[k]=[it]; } else node[k]=val; } }
    else { if(s.keys){ const ks=YANG_KEYS[k]||["name"]; const it={}; ks.forEach(function(kk,j){ it[kk]=yangNumOr(s.keys[j]); }); node[k]=[it]; node=it; } else { node[k]={}; node=node[k]; } } }
  const op=method==="DELETE"?"delete":method==="PUT"?"replace":method==="POST"?"create":"merge";
  if(isNative(root)){ const N=tree.native||{}; if(N.__del&&Object.keys(N).length===1) return {err:"access-denied"};
    if(N.hostname!==undefined){ if(N.hostname&&N.hostname.__del) L.push("no hostname"); else L.push("hostname "+N.hostname); }
    if(N.ip&&N.ip.domain&&N.ip.domain.name!=null){ L.push(N.ip.domain.name.__del?"no ip domain name":"ip domain name "+N.ip.domain.name); }
    if(N.interface){ const I=N.interface; YANG_IFTYPES.forEach(function(tp){ const arr=I[tp]; if(!arr) return; (Array.isArray(arr)?arr:[arr]).forEach(function(E){ const curE=(cur["Cisco-IOS-XE-native:native"].interface[tp]||[]).find(function(x){ return String(x.name)===String(E.name); });
      if(E.__del||op==="delete"&&path.length<=3){ if(!curE) L.__missing=true; L.push.apply(L,yangIfLines(tp,E,"delete")); return; }
      if(op==="create"&&curE&&path.length<=3){ L.__exists=true; } if(path.length>3){ const leaf=path[3]&&yangLocal(path[3].name); if(method==="DELETE"){ if(leaf==="description") L.push("interface "+tp+E.name," no description"); else if(leaf==="ip") L.push("interface "+tp+E.name," no ip address"); else if(leaf==="shutdown") L.push("interface "+tp+E.name," no shutdown"); return; } }
      if(!curE&&!/^(Loopback|Vlan|Port-channel)$/.test(tp)){ L.__missing=true; return; } L.push.apply(L,yangIfLines(tp,E,op,curE)); }); }); }
    if(N.vlan){ const vl=N.vlan["vlan-list"]||N.vlan["Cisco-IOS-XE-vlan:vlan-list"]; const curV=((cur["Cisco-IOS-XE-native:native"].vlan||{})["Cisco-IOS-XE-vlan:vlan-list"])||[];
      if(N.vlan.__del) curV.forEach(function(v){ L.push("no vlan "+v.id); });
      if(vl) (Array.isArray(vl)?vl:[vl]).forEach(function(v){ const ex=curV.some(function(x){ return x.id===+v.id; }); if(v.__del||op==="delete"){ if(!ex) L.__missing=true; L.push("no vlan "+v.id); return; } if(op==="create"&&ex&&path.length<=3) L.__exists=true; L.push("vlan "+v.id); if(v.name!=null) L.push(" name "+v.name); });
      if(op==="replace"&&path.length===2&&vl){ curV.forEach(function(x){ if(!vl.some(function(v){ return +v.id===x.id; })) L.push("no vlan "+x.id); }); } }
    if(N.ip&&N.ip.route){ const rl=N.ip.route["ip-route-interface-forwarding-list"]; if(rl) (Array.isArray(rl)?rl:[rl]).forEach(function(r){ const fw=r["fwd-list"]||[]; if(r.__del||op==="delete"){ const curR=(((cur["Cisco-IOS-XE-native:native"].ip||{}).route||{})["ip-route-interface-forwarding-list"]||[]).find(function(x){ return x.prefix===r.prefix&&x.mask===r.mask; }); if(!curR){ L.__missing=true; return; } curR["fwd-list"].forEach(function(f){ L.push("no ip route "+r.prefix+" "+r.mask+" "+f.fwd); }); return; } (Array.isArray(fw)?fw:[fw]).forEach(function(f){ L.push("ip route "+r.prefix+" "+r.mask+" "+f.fwd+(f.metric?" "+f.metric:"")); }); }); }
    if(N.ntp){ const s=(N.ntp["server"]||N.ntp["Cisco-IOS-XE-ntp:server"]||{})["server-list"]; if(s) (Array.isArray(s)?s:[s]).forEach(function(x){ L.push((x.__del||op==="delete"?"no ":"")+"ntp server "+x["ip-address"]); }); }
    if(N.logging&&N.logging.host){ const h=N.logging.host["ipv4-host-list"]; if(h) (Array.isArray(h)?h:[h]).forEach(function(x){ L.push((x.__del||op==="delete"?"no ":"")+"logging host "+x["ipv4-host"]); }); }
    if(N.banner&&N.banner.motd){ const b=N.banner.motd.banner; if(b&&b.__del||op==="delete") L.push("no banner motd"); else if(b!=null) L.push("banner motd ^C"+String(b).replace(/^\^C|\^C$/g,"")+"^C"); }
    if(N.username){ (Array.isArray(N.username)?N.username:[N.username]).forEach(function(u){ if(u.__del||op==="delete") L.push("no username "+u.name); else L.push("username "+u.name+(u.privilege!=null?" privilege "+u.privilege:"")+(u.secret&&u.secret.secret?" secret "+(u.secret.encryption&&u.secret.encryption!=="0"?u.secret.encryption+" ":"")+u.secret.secret:u.password&&u.password.password?" secret "+u.password.password:"")); }); }
    return {lines:L}; }
  if(isIetf(root)){ const I=(tree.interfaces||{}).interface; if(!I) return {lines:L}; (Array.isArray(I)?I:[I]).forEach(function(E){ const curE=cur["ietf-interfaces:interfaces"].interface.find(function(x){ return x.name===E.name; }); const sp=yangSplitIf(E.name);
      if(E.__del||op==="delete"){ if(!curE){ L.__missing=true; return; } if(path.length>2){ const leaf=yangLocal(path[2].name); if(leaf==="description") L.push("interface "+E.name," no description"); else if(leaf==="ipv4") L.push("interface "+E.name," no ip address"); return; } L.push(sp&&/^(Loopback|Vlan|Port-channel)$/.test(sp.type)?"no interface "+E.name:"default interface "+E.name); return; }
      if(!curE&&!(sp&&/^(Loopback|Vlan|Port-channel)$/.test(sp.type))){ L.__missing=true; return; } if(op==="create"&&curE&&path.length<=2) L.__exists=true;
      L.push("interface "+E.name); if(op==="replace"&&curE){ if(curE.description&&E.description==null) L.push(" no description"); }
      if(E.description!=null) L.push(" description "+E.description); if(E.enabled!=null) L.push(E.enabled===true||E.enabled==="true"?" no shutdown":" shutdown");
      const v4=E["ietf-ip:ipv4"]||E.ipv4; if(v4&&v4.address){ const a=(Array.isArray(v4.address)?v4.address:[v4.address])[0]; if(a&&a.ip) L.push(" ip address "+a.ip+" "+(a.netmask||(a["prefix-length"]!=null?n2ip(len2mask(+a["prefix-length"])):"255.255.255.255"))); } }); return {lines:L}; }
  return {err:"unknown"}; }
/* apply CLI lines on the device (as a privileged vty session); returns {ok, bad} */
function yangApply(net,td,lines,user,via){ const s=new Session(net,td.id,{vty:true,parent:null,addr:"0.0.0.0"}); s.silent=true; s.mode="P"; const cap=[]; s.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ cap.push(l); }); };
  s.submit("configure terminal"); const bad=[]; lines.forEach(function(l){ cap.length=0; s.submit(l); if(cap.some(function(x){ return /^%\s*(Invalid input|Incomplete command|Ambiguous command|.*not allowed|.*does not exist|.*cannot|Bad mask|.*overlaps)/i.test(x.trim()); })) bad.push(l); }); s.submit("end");
  if(!bad.length&&lines.length){ const rt=net.r(td.id); rt.yangTx=(rt.yangTx||100)+1; net.log(td.id,"%DMI-5-CONFIG_I: R0/0: dmiauthd: Configured from NETCONF/RESTCONF by "+user+", transaction-id "+rt.yangTx,200); }
  return {ok:!bad.length,bad:bad}; }
/* authentication for RESTCONF / NETCONF: AAA new-model + exec authorization (privilege 15) */
function yangAuth(net,td,user,pw){ const c=td.cfg; if(!user) return {ok:false}; if(!(c.aaa&&c.aaa.on)) return {ok:false,why:"aaa"}; const a=net.aaaAuth(td.id,"vty",user,pw); if(!a.ok) return {ok:false}; const pr=aaaExecPriv(c,a); return pr===15?{ok:true,priv:pr}:{ok:false,why:"priv"}; }
function yangErr(code,tag,msg,path,xml){ const e={"error-type":"application","error-tag":tag}; if(path) e["error-path"]=path; if(msg) e["error-message"]=msg; if(code===401) e["error-type"]="protocol";
  if(xml) return {code:code,ctype:"application/yang-data+xml",body:['<errors xmlns="urn:ietf:params:xml:ns:yang:ietf-restconf">','  <error>','    <error-type>'+e["error-type"]+'</error-type>','    <error-tag>'+tag+'</error-tag>'].concat(path?['    <error-path>'+YX.esc(path)+'</error-path>']:[]).concat(msg?['    <error-message>'+YX.esc(msg)+'</error-message>']:[]).concat(['  </error>','</errors>'])};
  return {code:code,ctype:"application/yang-data+json",body:JSON.stringify({errors:{error:[e]}},null,2).split("\n")}; }
/* self-signed certificate of the HTTPS server */
function yangCert(dv){ const rt=dv.cfg; if(!rt.yangCert){ const n=(h32(dv.id)%4000000000)+100000000; rt.yangCert={id:"xe-"+dv.id+"-"+n,key:"xe-key-"+n,issKey:"xe-key-"+n,sub:{CN:"IOS-Self-Signed-Certificate-"+n},iss:{CN:"IOS-Self-Signed-Certificate-"+n},nb:Date.now()-86400000*30,na:Date.parse("2030-01-01T00:00:00Z"),san:null}; } return rt.yangCert; }
/* ---------- RESTCONF ---------- */
function yangRestconf(net,td,q){ const c=td.cfg; const hd={}; (q.hdrs||[]).forEach(function(h){ const i=h.indexOf(":"); if(i>0) hd[h.slice(0,i).trim().toLowerCase()]=h.slice(i+1).trim(); });
  const base={server:"nginx",cert:yangCert(td)}; const R=function(o){ return Object.assign({},base,o); };
  const path=(q.path||"/").split("?")[0], qs=(q.path||"").split("?")[1]||""; const method=String(q.method||"GET").toUpperCase(); const wantXml=!/json/.test(hd.accept||"")&&!(!hd.accept&&/json/.test(hd["content-type"]||"")); const accept=hd.accept||"";
  if(path==="/.well-known/host-meta") return R({code:200,ctype:"application/xrd+xml",body:["<XRD xmlns='http://docs.oasis-open.org/ns/xri/xrd-1.0'>","    <Link rel='restconf' href='/restconf'/>","</XRD>"]});
  if(!/^\/restconf(\/|$)/.test(path)) return R({code:404,ctype:"text/html",body:["<html>","<head><title>404 Not Found</title></head>","<body>","<center><h1>404 Not Found</h1></center>","<hr><center>nginx</center>","</body>","</html>"]});
  if(!c.restconf) return R({code:404,ctype:"text/html",body:["<html>","<head><title>404 Not Found</title></head>","<body>","<center><h1>404 Not Found</h1></center>","<hr><center>nginx</center>","</body>","</html>"]});
  const up=q.auth?String(q.auth):null; const ua=up?up.split(":"):[]; const au=up?yangAuth(net,td,ua[0],ua.slice(1).join(":")):{ok:false};
  if(!au.ok){ if(up) net.log(td.id,"%DMI-5-AUTH_FAILED: R0/0: dmiauthd: User '"+ua[0]+"' failed authentication request from "+(q.from||"0.0.0.0")+":"+(50000+h32(String(ua[0]))%9000)+" for rest over http.",100); return Object.assign(R(yangErr(401,"access-denied",null,null,wantXml&&!!accept)),{hdr:['WWW-Authenticate: Basic realm="restconf"']}); }
  if(accept&&!/yang-data\+(json|xml)|application\/(json|xml)|\*\/\*/.test(accept)) return R({code:406,ctype:"text/html",body:["Not Acceptable"]});
  if(/^\/restconf\/?$/.test(path)) return R(wantXml?{code:200,ctype:"application/yang-data+xml",body:['<restconf xmlns="urn:ietf:params:xml:ns:yang:ietf-restconf">','  <data/>','  <operations/>','  <yang-library-version>2016-06-21</yang-library-version>','</restconf>']}:{code:200,ctype:"application/yang-data+json",body:yangJson("ietf-restconf:restconf",{data:{},operations:{},"yang-library-version":"2016-06-21"}).split("\n")});
  const m=/^\/restconf\/data\/?(.*)$/.exec(path); if(!m) return R(yangErr(404,"invalid-value","uri keypath not found",null,wantXml));
  const segs=yangSegs(m[1]); const D=yangRead(net,td); const top=yangTop(D); top["Cisco-IOS-XE-interfaces-oper:interfaces"]={interface:yangOper(net,td)};
  if(method==="GET"||method==="HEAD"){ if(!segs.length) return R(yangErr(400,"invalid-value","datastore root is not supported in this simulator",null,wantXml));
    const nv=yangNav(top,segs); if(nv.missing||nv.bad) return R(yangErr(404,"invalid-value","uri keypath not found",null,wantXml));
    let v=nv.v; const last=segs[segs.length-1]; const qn=(/:/.test(last.name)?last.name:(segs[0].name.split(":")[0]+":"+last.name)); if(v===undefined||(v&&typeof v==="object"&&!Array.isArray(v)&&!Object.keys(v).length&&last.name!=="native")) return R({code:204,body:[],ctype:"application/yang-data+json"});
    if(/content=config/.test(qs)||true){ }
    const val=last.keys?[v]:v; if(wantXml){ const els=yangToXml(qn,val,null); return R({code:200,ctype:"application/yang-data+xml",body:els.map(function(e){ return YX.ser(e,"  "); }).join("\n").split("\n")}); }
    return R({code:200,ctype:"application/yang-data+json",body:yangJson(qn,val).split("\n")}); }
  if(method==="PUT"||method==="PATCH"||method==="POST"||method==="DELETE"){ if(segs.length&&/oper/.test(segs[0].name)) return R(yangErr(405,"operation-not-supported","Operation not supported on operational data",null,wantXml));
    const ct=hd["content-type"]||""; let body=null;
    if(method!=="DELETE"){ if(!/yang-data\+(json|xml)|application\/(json|xml)/.test(ct)) return R({code:415,ctype:"text/html",body:["Unsupported Media Type"]}); if(!q.body) return R(yangErr(400,"malformed-message","empty request body",null,wantXml));
      try{ if(/xml/.test(ct)){ const doc=YX.parse(q.body).kids[0]; const ns=doc.attrs.xmlns; const mod=YANG_MOD_OF_NS[ns]; body={}; body[(mod?mod+":":"")+YX.local(doc.name)]=yangFromXml(doc,ns); } else body=JSON.parse(q.body); }catch(e){ return R(yangErr(400,"malformed-message","invalid json or xml body: "+(e.message||e),null,wantXml)); } }
    const nv=yangNav(top,segs); if(method==="DELETE"&&(nv.missing||nv.v===undefined)) return R(yangErr(404,"invalid-value","uri keypath not found",null,wantXml));
    const r=yangCli(D,segs,body,method); if(r.err) return R(yangErr(400,r.err==="unknown"?"invalid-value":r.err,r.err==="unknown"?"unknown element or this simulator does not support this node":r.msg||null,null,wantXml));
    if(r.lines.__missing&&method!=="PUT"&&!(method==="PATCH"&&!nv.missing)) return R(yangErr(404,"invalid-value","uri keypath not found",null,wantXml));
    if(method==="POST"&&r.lines.__exists) return R(yangErr(409,"data-exists","object already exists: "+path.replace(/^\/restconf\/data/,""),null,wantXml));
    if(!r.lines.length) return R({code:204,body:[]});
    const ap=yangApply(net,td,r.lines,ua[0]); if(!ap.ok) return R(yangErr(400,"invalid-value","inconsistent value: Device refused one or more commands",path.replace(/^\/restconf\/data/,""),wantXml));
    return R({code:method==="POST"||(method==="PUT"&&nv.missing)?201:204,body:[]}); }
  return R({code:405,ctype:"text/html",body:["Method Not Allowed"]}); }
/* HTTPS 443 / NETCONF 830 listen on IOS XE */
(function(){ const l0=Net.prototype.listens; Net.prototype.listens=function(d,port,fromIp,hits){ const dv=this.dev(d); if(yangXe(dv)){ const c=dv.cfg;
    if(port===443){ if(!c.https) return "refused"; if(c.httpAcl){ const r=this.aclEval(d,c.httpAcl,{proto:"tcp",src:fromIp,dst:0,dport:443},hits||0); if(!r.permit) return "refused"; } return "ok"; }
    if(port===830){ if(!c.netconf) return "refused"; if(c.ncAcl){ const r=this.aclEval(d,c.ncAcl,{proto:"tcp",src:fromIp,dst:0,dport:830},hits||0); if(!r.permit) return "refused"; } return "ok"; } }
  return l0.apply(this,arguments); }; })();
(function(){ const h0=svHttpReq; svHttpReq=function(net,from,q){ const r=h0.apply(this,arguments); if(r&&r.ok&&r.end&&yangXe(r.end)&&(q.port===443||q.port===80)){ if(q.port===80) return Object.assign({},r,{generic:false,code:404,ctype:"text/html",body:["<html>","<head><title>404 Not Found</title></head>","<body><h1>Not Found</h1></body>","</html>"],server:"nginx"});
    if(!q.tls) return Object.assign({},r,{generic:false,code:400,ctype:"text/html",server:"nginx",body:["<html>","<head><title>400 The plain HTTP request was sent to HTTPS port</title></head>","<body>","<center><h1>400 Bad Request</h1></center>","<center>The plain HTTP request was sent to HTTPS port</center>","<hr><center>nginx</center>","</body>","</html>"]});
    return Object.assign({ok:true,f:r.f,end:r.end,dst:r.dst},yangRestconf(net,r.end,Object.assign({},q,{auth:q.auth!=null?q.auth:YANG_CURL_AUTH,from:q.from||n2ip(lxIp(from)||0)}))); } return r; }; })();
(function(){ const m0=svCurlMine; svCurlMine=function(net,dv,host,port,path,tls){ const dst=dv.lx?lxResolve(net,dv,host):ip2n(String(host)); if(dst!=null&&(port===443||port===80)){ const od=typeof svOwnerOfIp==="function"?svOwnerOfIp(net,dst,dv.id):null; if(od&&yangXe(od)) return true; const v=net.view||net.recompute(); for(const d of net.data.devs){ if(yangXe(d)&&Object.keys(d.cfg.ifs||{}).some(function(n){ const f=d.cfg.ifs[n]; return f.ip&&ip2n(f.ip)===dst; })) return true; } } return m0.apply(this,arguments); }; })();
var YANG_CURL_AUTH=null;
Object.assign(SV_REASON,{201:"Created",204:"No Content",405:"Method Not Allowed",406:"Not Acceptable",409:"Conflict",415:"Unsupported Media Type"});
(function(){ const c0=LX_CMDS.curl; lxCmd("curl",function(sh,a,io){ const b=a.slice(); let up=null; for(let i=0;i<b.length;i++){ if(b[i]==="-u"||b[i]==="--user"){ up=b[i+1]; } else if(/^-u./.test(b[i])) up=b[i].slice(2);
      if((b[i]==="-d"||b[i]==="--data"||b[i]==="--data-raw"||b[i]==="--data-binary")&&b[i+1]!=null&&/^@/.test(b[i+1])&&b[i]!=="--data-raw"){ const t=lxRead(sh.net,sh.dv,sh.path(b[i+1].slice(1))); if(t==null){ io.err("Warning: Couldn't read data from file \""+b[i+1].slice(1)+"\", this makes an empty POST."); b[i+1]=""; } else b[i+1]=String(t).replace(/\n$/,""); if(b[i]!=="-d"&&b[i]!=="--data"){ b[i]="-d"; } } else if(b[i]==="--data-raw"||b[i]==="--data-binary") b[i]="-d"; }
    YANG_CURL_AUTH=up; try{ const r=c0.call(this,sh,b,io); if(r&&typeof r.then==="function") return r.then(function(x){ YANG_CURL_AUTH=null; return x; },function(e){ YANG_CURL_AUTH=null; throw e; }); YANG_CURL_AUTH=null; return r; }catch(e){ YANG_CURL_AUTH=null; throw e; } }); })();
/* ---------- IOS XE commands ---------- */
function yangOnlyXe(s){ return yangXe(s.dv)?null:["                ^","% Invalid input detected at '^' marker.",""]; }
def("G","restconf",function(s,a,neg){ const e=yangOnlyXe(s); if(e) return e; s.c.restconf=!neg; changed(s); if(!neg) s.net.log(s.id,"%DMI-5-INIT_SUCCESS: R0/0: dmiauthd: RESTCONF is enabled",900); },{neg:true,types:["l3switch"]});
def("G","netconf-yang",function(s,a,neg){ const e=yangOnlyXe(s); if(e) return e; s.c.netconf=!neg; changed(s); if(!neg){ s.net.log(s.id,"%DMI-5-SYNC_START: R0/0: syncfd: External change to running configuration detected. The running configuration will be synchronized to the NETCONF running data store.",1500); s.net.log(s.id,"%DMI-5-SYNC_COMPLETE: R0/0: syncfd: The running configuration has been synchronized to the NETCONF running data store.",4000); } },{neg:true,types:["l3switch"]});
def("G","netconf-yang feature candidate-datastore",function(s,a,neg){ const e=yangOnlyXe(s); if(e) return e; s.c.ncCand=!neg; changed(s); },{neg:true,types:["l3switch"]});
def("G","netconf-yang ssh ipv4 access-list name <word~Access_list_name>",function(s,a,neg){ const e=yangOnlyXe(s); if(e) return e; s.c.ncAcl=neg?null:a[0]; changed(s); },{neg:true,types:["l3switch"]});
def("G","ip http access-class ipv4 <word~Access_list_name>",function(s,a,neg){ s.c.httpAcl=neg?null:a[0]; changed(s); },{neg:true,types:["router","l3switch"]});
def("G","ip http access-class <word~Access_list_number>",function(s,a,neg){ s.c.httpAcl=neg?null:a[0]; changed(s); },{neg:true,types:["router","l3switch"]});
(function(){ const f0=cfgEnd; cfgEnd=function(c,L){ f0(c,L); if(c.netconf||c.restconf||c.ncCand||c.ncAcl){ if(c.netconf) L.push("netconf-yang"); if(c.ncCand) L.push("netconf-yang feature candidate-datastore"); if(c.ncAcl) L.push("netconf-yang ssh ipv4 access-list name "+c.ncAcl); if(c.restconf) L.push("restconf"); L.push("!"); } }; })();
(function(){ const f0=cfgPreIf2; cfgPreIf2=function(c,L){ f0(c,L); if(c.httpAcl) L.push("ip http access-class ipv4 "+c.httpAcl,"!"); }; })();
def("P","show platform software yang-management process",function(s){ const e=yangOnlyXe(s); if(e) return e; const on=!!(s.c.netconf||s.c.restconf), r=on?"Running":"Not Running";
  return ["confd            : "+r,"nesd             : "+r,"syncfd           : "+r,"ncsshd           : "+(s.c.netconf?"Running":"Not Running"),"dmiauthd         : "+r,"nginx            : "+(s.c.https?"Running":"Not Running"),"ndbmand          : "+r,"pubd             : "+r,"gnmib            : Not Running"]; },{types:["l3switch"]});
def("P","show netconf-yang status",function(s){ const e=yangOnlyXe(s); if(e) return e; return ["netconf-yang: "+(s.c.netconf?"enabled":"disabled"),"netconf-yang candidate-datastore: "+(s.c.ncCand?"enabled":"disabled"),"netconf-yang side-effect-sync: enabled","netconf-yang ssh port: 830","netconf-yang turbocli: disabled","netconf-yang ssh hostkey algorithms: rsa-sha2-256,rsa-sha2-512,ssh-rsa","netconf-yang ssh encryption algorithms: aes128-ctr,aes192-ctr,aes256-ctr,aes128-cbc,aes256-cbc","netconf-yang ssh MAC algorithms: hmac-sha2-256,hmac-sha2-512,hmac-sha1","netconf-yang ssh KEX algorithms: diffie-hellman-group14-sha1,diffie-hellman-group14-sha256,ecdh-sha2-nistp256,ecdh-sha2-nistp384,ecdh-sha2-nistp521,diffie-hellman-group16-sha512"]; },{types:["l3switch"]});
def("P","show netconf-yang sessions",function(s){ const e=yangOnlyXe(s); if(e) return e; const S=(s.net.r(s.id).ncSess||[]).filter(function(x){ return !x.closed; }); if(!S.length) return ["There are no active sessions"]; return ["R: Global-lock on running datastore","C: Global-lock on candidate datastore","S: Global-lock on startup datastore","","Number of sessions : "+S.length,"","session-id  transport     username             source-host           global-lock","-------------------------------------------------------------------------------"].concat(S.map(function(x){ return padR(String(x.id),12)+padR("netconf-ssh",14)+padR(x.user,21)+padR(x.from,22)+"None"; })); },{types:["l3switch"]});
/* ---------- NETCONF (server side, used by Python's ncclient) ---------- */
var YANG_CAPS=["urn:ietf:params:netconf:base:1.0","urn:ietf:params:netconf:base:1.1","urn:ietf:params:netconf:capability:writable-running:1.0","urn:ietf:params:netconf:capability:xpath:1.0","urn:ietf:params:netconf:capability:validate:1.0","urn:ietf:params:netconf:capability:validate:1.1","urn:ietf:params:netconf:capability:rollback-on-error:1.0","urn:ietf:params:netconf:capability:notification:1.0","urn:ietf:params:netconf:capability:interleave:1.0","urn:ietf:params:netconf:capability:with-defaults:1.0?basic-mode=explicit&also-supported=report-all-tagged,report-all","urn:ietf:params:netconf:capability:yang-library:1.0?revision=2016-06-21&module-set-id=6ce0b7a2c8e2a3c6a3c2d38e37e8d1f0","urn:ietf:params:netconf:capability:yang-library:1.1?revision=2019-01-04&content-id=6ce0b7a2c8e2a3c6a3c2d38e37e8d1f0",
  "http://cisco.com/ns/yang/Cisco-IOS-XE-native?module=Cisco-IOS-XE-native&revision=2022-11-01","http://cisco.com/ns/yang/Cisco-IOS-XE-interfaces-oper?module=Cisco-IOS-XE-interfaces-oper&revision=2022-11-01","http://cisco.com/ns/yang/Cisco-IOS-XE-vlan?module=Cisco-IOS-XE-vlan&revision=2022-11-01","http://cisco.com/ns/yang/Cisco-IOS-XE-ntp?module=Cisco-IOS-XE-ntp&revision=2022-11-01","http://cisco.com/ns/yang/Cisco-IOS-XE-switch?module=Cisco-IOS-XE-switch&revision=2022-11-01","urn:ietf:params:xml:ns:yang:ietf-interfaces?module=ietf-interfaces&revision=2014-05-08&features=pre-provisioning,if-mib,arbitrary-names","urn:ietf:params:xml:ns:yang:ietf-ip?module=ietf-ip&revision=2014-06-16","urn:ietf:params:xml:ns:yang:iana-if-type?module=iana-if-type&revision=2014-05-08","urn:ietf:params:xml:ns:yang:ietf-netconf-monitoring?module=ietf-netconf-monitoring&revision=2010-10-04"];
function yangNcConnect(net,from,ip,port,user,pw){ net.recompute(); const f=net.flow(from.id,ip,port,false); if(!f.ok) return {err:f.why==="refused"?"refused":f.why==="acl"?"unreach":"timeout"};
  const td=net.dev(f.end); if(!yangXe(td)) return {err:"refused"}; const a=yangAuth(net,td,user,pw); if(!a.ok){ net.log(td.id,"%DMI-5-AUTH_FAILED: R0/0: dmiauthd: User '"+user+"' failed authentication request from "+n2ip(lxIp(from)||0)+":"+(51000+h32(user)%9000)+" for netconf over ssh.",100); return {err:"auth",td:td}; }
  const rt=net.r(td.id); rt.ncId=(rt.ncId||20)+1; const S={id:rt.ncId,td:td,user:user,from:n2ip(lxIp(from)||0),closed:false,cand:null}; (rt.ncSess||(rt.ncSess=[])).push(S); return {sess:S}; }
function yangDataXml(net,td,filterEl,oper){ const D=yangRead(net,td); const tops=[["Cisco-IOS-XE-native:native",D.native],["ietf-interfaces:interfaces",{interface:D.ietf.interface}]]; if(oper) tops.push(["Cisco-IOS-XE-interfaces-oper:interfaces",{interface:yangOper(net,td)}]);
  let els=[]; tops.forEach(function(t){ yangToXml(t[0],t[1],null).forEach(function(e){ els.push(e); }); });
  if(filterEl){ const sel=filterEl.kids; els=els.map(function(e){ const fs=sel.filter(function(f){ return YX.local(f.name)===e.name&&(f.attrs.xmlns||"")===(e.attrs.xmlns||""); }); if(!fs.length) return null; return yangSubtree(e,fs[0]); }).filter(Boolean); }
  return els; }
function yangSubtree(el,f){ if(!f.kids.length&&!(f.text||"").trim()) return el; /* select all */ const out={name:el.name,attrs:el.attrs,kids:[],text:el.text};
  const matchLeaves=f.kids.filter(function(k){ return !k.kids.length&&(k.text||"").trim(); }); for(const ml of matchLeaves){ const v=el.kids.find(function(k){ return k.name===YX.local(ml.name); }); if(!v||(v.text||"").trim()!==ml.text.trim()) return null; }
  if(matchLeaves.length&&matchLeaves.length===f.kids.length) return el;
  const groups={}; el.kids.forEach(function(k){ (groups[k.name]||(groups[k.name]=[])).push(k); });
  f.kids.forEach(function(fk){ const nm=YX.local(fk.name); (groups[nm]||[]).forEach(function(k){ if(!fk.kids.length) out.kids.push(k); else { const s=yangSubtree(k,fk); if(s) out.kids.push(s); } }); });
  matchLeaves.forEach(function(ml){ if(!out.kids.some(function(k){ return k.name===YX.local(ml.name); })){ const v=el.kids.find(function(k){ return k.name===YX.local(ml.name); }); if(v) out.kids.unshift(v); } });
  if(!out.kids.length&&f.kids.length) return null; return out; }
function yangNcEdit(net,S,cfgXml,target,defop){ let doc; try{ doc=YX.parse(cfgXml); }catch(e){ return {err:{tag:"malformed-message",msg:"Invalid XML: "+e.message}}; }
  let cfg=doc.kids[0]; if(cfg&&YX.local(cfg.name)!=="config") return {err:{tag:"malformed-message",msg:"edit-config: missing <config> element"}}; const td=S.td; const D=yangRead(net,td); let lines=[];
  for(const top of (cfg?cfg.kids:[])){ const ns=top.attrs.xmlns; const mod=YANG_MOD_OF_NS[ns]; if(!mod) return {err:{tag:"unknown-namespace",msg:"An unexpected namespace is present: "+ns}};
    const tname=mod+":"+YX.local(top.name); const body=yangFromXml(top,ns); const op0=top.attrs["nc:operation"]||top.attrs["xc:operation"]||top.attrs.operation||defop||"merge";
    const r=yangNcWalk(D,tname,body,op0); if(r.err) return {err:r.err}; lines=lines.concat(r.lines); }
  if(target==="candidate"){ S.cand=(S.cand||[]).concat(lines); return {ok:true}; }
  if(!lines.length) return {ok:true}; const ap=yangApply(net,td,lines,S.user); if(!ap.ok) return {err:{tag:"invalid-value",msg:"inconsistent value: Device refused one or more commands",path:"/native"}}; return {ok:true}; }
/* walk an edit-config body: each list entry / container may carry an operation attribute */
function yangNcWalk(D,tname,body,op0){ const lines=[]; let err=null;
  const one=function(segs,val,op){ const method=op==="delete"||op==="remove"?"DELETE":op==="replace"?"PUT":op==="create"?"POST":"PATCH"; const leafName=segs[segs.length-1].name; let b={}; b[leafName]=val;
    if(method==="POST"){ const parent=segs.slice(0,-1); const r=yangCli(D,parent.length?parent:segs,b,"POST"); if(r.err){ err={tag:"invalid-value",msg:"unknown element"}; return; } if(r.lines.__exists){ err={tag:"data-exists",msg:"object already exists"}; return; } r.lines.forEach(function(l){ lines.push(l); }); return; }
    const r=yangCli(D,segs,method==="DELETE"?null:b,method); if(r.err){ err={tag:"invalid-value",msg:"unknown element or this simulator does not support this node"}; return; } if(method==="DELETE"&&r.lines.__missing&&op==="delete"){ err={tag:"data-missing",msg:"Request could not be completed because the relevant data model content does not exist"}; return; } r.lines.forEach(function(l){ lines.push(l); }); };
  const rec=function(segs,val){ if(err) return; if(val&&typeof val==="object"&&!Array.isArray(val)){ const op=val.__op; if(op){ delete val.__op; one(segs,val,op); return; }
      const ks=Object.keys(val); const leaves={}; let hasLeaf=false; ks.forEach(function(k){ const v=val[k]; if(Array.isArray(v)&&!(v.length===1&&v[0]===null)){ const lk=YANG_KEYS[yangLocal(k)]||["name"]; v.forEach(function(it){ if(it&&typeof it==="object"){ const op2=it.__op; delete it.__op; const kv=lk.map(function(x){ return String(it[x]); }); const s2=segs.concat([{name:k,keys:kv}]); if(op2) one(s2,it,op2); else one(s2,it,"merge"); } }); } else if(v&&typeof v==="object"&&!Array.isArray(v)) rec(segs.concat([{name:k}]),v); else { leaves[k]=v; hasLeaf=true; } });
      if(hasLeaf){ ks.forEach(function(k){ if(k in leaves) one(segs.concat([{name:k}]),leaves[k],"merge"); }); } return; } };
  const segs=[{name:tname}]; if(op0&&op0!=="merge"){ one(segs,body,op0); } else rec(segs,body); return err?{err:err}:{lines:lines}; }
