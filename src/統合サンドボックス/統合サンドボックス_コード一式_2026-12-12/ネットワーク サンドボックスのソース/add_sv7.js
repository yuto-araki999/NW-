/* =====================================================================
   Phase 46: Linux を Active Directory に参加させる — realmd（realm discover / join / permit / list）、
   SSSD（sssd.conf・id・getent・ssh・su・sudo で AD のユーザーとグループ）、oddjob-mkhomedir、
   Kerberos（kinit・klist）。ユーザーとパスワードは DC（Windows Server の AD DS）のものをそのまま使う。
   ===================================================================== */
Object.assign(LX_PKG,{
  realmd:{v:"0.17.1-2.el9",r:"baseos",sum:"Kerberos realm enrollment service"},
  sssd:{v:"2.9.4-6.el9_4",r:"baseos",deps:["sssd-ad","sssd-common","sssd-client","sssd-common-pac","sssd-ipa","sssd-krb5","sssd-krb5-common","sssd-ldap","sssd-proxy","libsss_idmap","libsss_certmap","c-ares","python3-sssdconfig"],sum:"System Security Services Daemon"},
  "sssd-ad":{v:"2.9.4-6.el9_4",r:"baseos",sum:"The AD back end of the SSSD"},"sssd-common":{v:"2.9.4-6.el9_4",r:"baseos",sum:"Common files for the SSSD"},"sssd-client":{v:"2.9.4-6.el9_4",r:"baseos",sum:"SSSD Client libraries for NSS and PAM"},
  "sssd-common-pac":{v:"2.9.4-6.el9_4",r:"baseos",sum:"Common files needed for supporting PAC processing"},"sssd-ipa":{v:"2.9.4-6.el9_4",r:"baseos",sum:"The IPA back end of the SSSD"},"sssd-krb5":{v:"2.9.4-6.el9_4",r:"baseos",sum:"The Kerberos authentication back end for the SSSD"},
  "sssd-krb5-common":{v:"2.9.4-6.el9_4",r:"baseos",sum:"SSSD helpers needed for Kerberos and GSSAPI authentication"},"sssd-ldap":{v:"2.9.4-6.el9_4",r:"baseos",sum:"The LDAP back end of the SSSD"},"sssd-proxy":{v:"2.9.4-6.el9_4",r:"baseos",sum:"The proxy back end of the SSSD"},
  libsss_idmap:{v:"2.9.4-6.el9_4",r:"baseos",sum:"FreeIPA Idmap library"},libsss_certmap:{v:"2.9.4-6.el9_4",r:"baseos",sum:"SSSD Certificate Mapping Library"},"c-ares":{v:"1.19.1-1.el9",r:"baseos",sum:"A library that performs asynchronous DNS operations"},"python3-sssdconfig":{v:"2.9.4-6.el9_4",r:"baseos",sum:"SSSD and IPA configuration file manipulation classes and functions"},
  oddjob:{v:"0.34.7-7.el9",r:"appstream",sum:"A D-Bus service which runs odd jobs on behalf of client applications"},
  "oddjob-mkhomedir":{v:"0.34.7-7.el9",r:"appstream",deps:["oddjob"],sum:"An oddjob helper which creates and populates home directories"},
  adcli:{v:"0.9.2-1.el9",r:"appstream",sum:"Active Directory enrollment"},
  "krb5-workstation":{v:"1.21.1-2.el9_4",r:"baseos",deps:["libkadm5"],sum:"Kerberos 5 programs for use on workstations"},libkadm5:{v:"1.21.1-2.el9_4",r:"baseos",sum:"Kerberos 5 Administrative libraries"}
});
Object.assign(LX_SVC,{
  sssd:{pkg:"sssd-common",desc:"System Security Services Daemon",exe:"/usr/sbin/sssd -i ${DEBUG_LOGGER}",conf:["/etc/sssd/sssd.conf","/etc/sssd/conf.d/"],docs:["man:sssd(8)"]},
  oddjobd:{pkg:"oddjob",desc:"privileged operations for unprivileged applications",exe:"/usr/sbin/oddjobd -n -p /run/oddjobd.pid -t 300",docs:["man:oddjobd(8)","man:oddjobd.conf(5)"]},
  realmd:{pkg:"realmd",desc:"Realm and Domain Configuration",exe:"/usr/libexec/realmd",docs:["man:realm(8)"]}
});
LX_PKGDIRS["sssd-common"]=["/etc/sssd","/etc/sssd/conf.d","/var/lib/sss","/var/log/sssd"]; LX_PKGDIRS.sssd=["/etc/sssd","/etc/sssd/conf.d","/var/lib/sss","/var/log/sssd"];
LX_PKGDIRS.realmd=["/etc/realmd"];
SV_FCDEF.push([/^\/etc\/sssd(\/|$)/,"sssd_conf_t"],[/^\/var\/lib\/sss(\/|$)/,"sssd_var_lib_t"],[/^\/var\/log\/sssd(\/|$)/,"sssd_var_log_t"],[/^\/etc\/krb5\.keytab$/,"krb5_keytab_t"]);
SV_PKGUSERS["sssd-common"]=["sssd",992,990,"User for sssd","/run/sssd","/sbin/nologin"];
LX_SVCMSG.sssd=function(){ return [["sssd","Starting up"],["sssd_be","Starting up"],["sssd_nss","Starting up"],["sssd_pam","Starting up"]]; };

/* ---------- sssd.conf ---------- */
function ssdParse(text){ const C={sec:{},order:[],err:null}; let cur=null; String(text||"").split("\n").forEach(function(raw,i){ const l=raw.replace(/^\s*[#;].*$/,"").trim(); if(!l||C.err) return;
    const m=/^\[([^\]]+)\]$/.exec(l); if(m){ cur=m[1].trim(); if(!C.sec[cur]){ C.sec[cur]={}; C.order.push(cur); } return; } const e=l.indexOf("="); if(e<0||!cur){ C.err="[sssd] [confdb_init] (0x0010): Parse error reading configuration file [/etc/sssd/sssd.conf] line "+(i+1); return; }
    C.sec[cur][l.slice(0,e).trim().toLowerCase()]=l.slice(e+1).trim(); });
  if(!C.err&&!C.sec.sssd) C.err="[sssd] [confdb_get_domains] (0x0010): No domains configured, fatal error!";
  C.doms=C.err?[]:String((C.sec.sssd||{}).domains||"").split(",").map(function(x){ return x.trim(); }).filter(Boolean);
  if(!C.err&&!C.doms.length) C.err="[sssd] [confdb_get_domains] (0x0010): No domains configured, fatal error!";
  if(!C.err) C.doms.forEach(function(d){ if(!C.sec["domain/"+d]&&!C.err) C.err="[sssd] [confdb_get_domain_internal] (0x0010): Unknown domain ["+d+"]"; });
  return C; }
function ssdBool(v,def){ if(v==null) return def; return /^(true|yes|1)$/i.test(String(v)); }
(function(){ const c0=lxCheckConf; lxCheckConf=function(dv,svc,files){ if(svc!=="sssd") return c0.apply(this,arguments); const L=lxOf(dv), t=files["/etc/sssd/sssd.conf"];
    if(t==null) return "[sssd] [confdb_init] (0x0010): Unable to open config file [/etc/sssd/sssd.conf]: No such file or directory"; const M=svMeta(L,"/etc/sssd/sssd.conf",false);
    if(!/^(root|sssd)$/.test(M.o)||(parseInt(M.m,8)&0o137)) return "[sssd] [confdb_init] (0x0020): File ownership and permissions check failed. Expected root:root and 0600."; const C=ssdParse(t); return C.err||null; }; })();
/* the joined domain as SSSD runs it: realm, the DC, name format, access rules */
function ssdRun(dv){ if(!lxUp(dv,"sssd")) return null; const L=lxOf(dv), R=L.run.sssd; if(!R.cfg) R.cfg=ssdParse((R.conf||{})["/etc/sssd/sssd.conf"]!=null?R.conf["/etc/sssd/sssd.conf"]:L.fs["/etc/sssd/sssd.conf"]); if(R.cfg.err) return null;
  const d=R.cfg.doms[0], S=R.cfg.sec["domain/"+d]; return {dom:d,S:S,fqn:ssdBool(S.use_fully_qualified_names,false),home:S.fallback_homedir||S.override_homedir||"/home/%u@%d",shell:S.default_shell||S.override_shell||"/bin/bash",access:S.access_provider||S.id_provider||"permit",
    allowG:String(S.simple_allow_groups||"").split(",").map(function(x){ return x.trim().toLowerCase(); }).filter(Boolean),allowU:String(S.simple_allow_users||"").split(",").map(function(x){ return x.trim().toLowerCase(); }).filter(Boolean),
    allowDef:/[^\s]/.test(String(S.simple_allow_users||"")+String(S.simple_allow_groups||"")),denyG:String(S.simple_deny_groups||"").split(",").map(function(x){ return x.trim().toLowerCase(); }).filter(Boolean),denyU:String(S.simple_deny_users||"").split(",").map(function(x){ return x.trim().toLowerCase(); }).filter(Boolean),cache:ssdBool(S.cache_credentials,false),idp:S.id_provider}; }
/* the DC of the domain this server uses (DNS SRV records through /etc/resolv.conf, then LDAP 389) */
function lxNameservers(dv){ const c=dv.cfg; const t=lxOf(dv).fs["/etc/resolv.conf"]; if(t!=null){ const ns=String(t).split("\n").map(function(l){ const m=/^\s*nameserver\s+(\S+)/.exec(l); return m?m[1]:null; }).filter(Boolean); if(ns.length) return ns; } return c.dns?(Array.isArray(c.dns)?c.dns:[c.dns]):[]; }
function lxLocateDc(net,dv,dom){ const ns=lxNameservers(dv); let why="dns";
  for(let i=0;i<ns.length;i++){ const sip=ip2n(ns[i]); if(sip==null) continue; const r=svDnsQuery(net,dv,sip,"_ldap._tcp.dc._msdcs."+dom+".","SRV",0); if(r.status!=="ok"||!r.resp||!r.resp.ans) continue;
    const tg=r.resp.ans.filter(function(x){ return x.type==="SRV"; }).map(function(x){ return String(x.data).split(/\s+/)[3].replace(/\.$/,""); });
    for(let k=0;k<tg.length;k++){ const a=svDnsQuery(net,dv,sip,tg[k]+".","A",0); const A=a.status==="ok"&&a.resp?a.resp.ans.filter(function(x){ return x.type==="A"; })[0]:null; if(!A) continue; const ip=ip2n(A.data); net.recompute(); const f=net.flow(dv.id,ip,389,true);
      if(f.ok){ const d=net.dev(f.end); if(d&&d.win&&winOf(d).dc&&winOf(d).ad&&(typeof winSvcUp!=="function"||winSvcUp(d,"NTDS"))) return {dv:d,ip:ip,host:tg[k],A:winOf(d).ad}; } why="conn"; } }
  return {why:why}; }
function ssdIdBase(A){ return (h32(A.sid)%8000+1000)*200000; }
/* look a name up the way SSSD does (tanaka / tanaka@minato.local / MINATO\tanaka) */
function ssdUser(net,dv,name){ const R=ssdRun(dv); if(!R||!name) return null; const L=lxOf(dv); let n=String(name), qual=false; const m=/^([^@\\]+)@(.+)$/.exec(n)||null, m2=/^([^\\]+)\\(.+)$/.exec(n);
  if(m){ if(m[2].toLowerCase()!==R.dom.toLowerCase()) return null; n=m[1]; qual=true; } else if(m2){ n=m2[2]; qual=true; } else if(R.fqn) return null;
  const C=L.ssdCache=L.ssdCache||{users:{},groups:{},pw:{}}; let D=lxLocateDcCached(net,dv,R.dom), A=D&&D.A, u=A?A.users[n.toLowerCase()]:null;
  if(!A){ const c=C.users[(R.fqn?n+"@"+R.dom:n).toLowerCase()]; if(!c) return null; return Object.assign({},c,{offline:true}); }
  if(!u) return null; const base=ssdIdBase(A), fq=function(x){ return R.fqn?x+"@"+R.dom:x; };
  const gs=(typeof winGroupsOf==="function"?winGroupsOf(A,{t:"user",k:u.sam.toLowerCase()}):[]).map(function(g){ return {n:fq(g.sam.toLowerCase()),gid:base+g.rid}; });
  if(!gs.some(function(g){ return g.gid===base+513; })) gs.unshift({n:fq("domain users"),gid:base+513});
  const U={name:fq(u.sam.toLowerCase()),sam:u.sam,uid:base+u.rid,gid:base+513,home:R.home.replace(/%u/g,u.sam.toLowerCase()).replace(/%d/g,R.dom).replace(/%f/g,u.sam.toLowerCase()+"@"+R.dom),shell:R.shell,groups:gs.map(function(g){ return g.n; }),gl:gs,comment:u.name||u.sam,ad:true,en:u.en!==false,pw:u.pw,dc:D};
  C.users[U.name.toLowerCase()]=Object.assign({},U,{pw:undefined}); gs.forEach(function(g){ C.groups[g.n.toLowerCase()]=g.gid; }); return U; }
var SSD_DC={};
function lxLocateDcCached(net,dv,dom){ const k=dv.id+"|"+dom, now=Date.now(), c=SSD_DC[k]; if(c&&now-c.t<500&&c.net===net) return c.r; const r=lxLocateDc(net,dv,dom); SSD_DC[k]={t:now,net:net,r:r.dv?r:null}; return r.dv?r:null; }
/* can this AD user log in here (realm permit / access_provider) */
function ssdAccess(dv,U){ const R=ssdRun(dv); if(!R||!U) return false; const gl=U.groups.map(function(g){ return g.toLowerCase().replace(/@.*$/,""); }), nm=U.name.toLowerCase().replace(/@.*$/,"");
  if(R.access==="deny") return false; if(R.access==="permit"||R.access==="ad"||R.access==="ldap") return U.en;
  if(R.access==="simple"){ if(R.denyU.some(function(x){ return x.replace(/@.*$/,"")===nm; })||R.denyG.some(function(x){ return gl.indexOf(x.replace(/@.*$/,""))>=0; })) return false;
    if(!R.allowDef) return true; return R.allowU.some(function(x){ return x.replace(/@.*$/,"")===nm; })||R.allowG.some(function(x){ return gl.indexOf(x.replace(/@.*$/,""))>=0; }); }
  return U.en; }
/* NSS: AD users and groups next to the local ones */
(function(){ const U0=svUser; svUser=function(L,u){ const r=U0.apply(this,arguments); if(r||!u||u==="root") return r; const net=SV_NET, dv=net&&nfsDvOfL(net,L); if(!dv||!lxUp(dv,"sssd")) return r; const A=ssdUser(net,dv,u); if(!A) return r;
    const pg=A.gl.filter(function(g){ return g.gid===A.gid; })[0];
    return {uid:A.uid,gid:A.gid,home:A.home,shell:A.shell,groups:A.groups.filter(function(g){ return !pg||g!==pg.n; }),sys:false,comment:A.comment,ad:true,lock:!A.en,adName:A.name}; };
  const P0=svPwOf; svPwOf=function(L,u){ const r=P0.apply(this,arguments); if(r!=null) return r; const net=SV_NET, dv=net&&nfsDvOfL(net,L); if(!dv||!lxUp(dv,"sssd")) return r; const A=ssdUser(net,dv,u); if(!A) return r;
    if(A.offline){ const R=ssdRun(dv); return R&&R.cache?(L.ssdCache.pw[A.name.toLowerCase()]||null):null; } return A.pw; };
  const G0=svGroupOf; svGroupOf=function(L,n){ const r=G0.apply(this,arguments); if(r||!n) return r; const C=L.ssdCache; if(!C) return r; const g=C.groups[String(n).toLowerCase()]; return g!=null?{n:n,gid:g}:r; };
  const GN0=svGidName; svGidName=function(L,gid){ const r=GN0.apply(this,arguments); if(r!==String(gid)) return r; const C=L.ssdCache; if(!C) return r; const k=Object.keys(C.groups).filter(function(x){ return C.groups[x]===gid; })[0]; return k||r; };
  /* account check (pam_sss) and pam_oddjob_mkhomedir on ssh / su */
  const O0=svSshOpen; svSshOpen=function(sh,td,user,host,how,key){ const TL=lxOf(td), U=svUser(TL,user); if(U&&U.ad){ const A=ssdUser(sh.net,td,user), ip=n2ip(lxIp(sh.dv)||0), port=40000+h32(String(Date.now())+user)%20000;
      if(!ssdAccess(td,A)){ svSecure(sh.net,td.id,"sshd","pam_sss(sshd:account): Access denied for user "+user+": 6 (Permission denied)",5); svSecure(sh.net,td.id,"sshd","Failed "+how+" for "+user+" from "+ip+" port "+port+" ssh2",5);
        svSecure(sh.net,td.id,"sshd","fatal: Access denied for user "+user+" by PAM account configuration [preauth]",3); sh.print("Connection closed by "+n2ip(lxIp(td))+" port 22"); sh.emit(); return; }
      if(ssdMkHome(sh.net,td,user,U)) sh.print("Creating home directory for "+user+"."); if(how==="password"){ const A=ssdUser(sh.net,td,user); if(A&&!A.offline) TL.ssdCache.pw[A.name.toLowerCase()]=A.pw; svSecure(sh.net,td.id,"sshd","pam_sss(sshd:auth): authentication success; logname= uid=0 euid=0 tty=ssh ruser= rhost="+n2ip(lxIp(sh.dv)||0)+" user="+user); } } return O0.apply(this,arguments); };
})();
function ssdMkHome(net,td,user,U){ const TL=lxOf(td); if(lxIsDir(net,td,U.home)) return false; const af=TL.fs["/etc/authselect/authselect.conf"]||""; if(!/with-mkhomedir/.test(af)||!lxUp(td,"oddjobd")) return false;
  TL.dirs=TL.dirs||[]; let q=U.home; const add=[]; while(q&&q!=="/"&&!lxIsDir(net,td,q)){ add.unshift(q); q=lxParent(q); } add.forEach(function(d){ TL.dirs.push(d); });
  const own=U.adName||user; svSetMeta(TL,U.home,{o:own,g:svGidName(TL,U.gid),m:"700"}); [".bash_logout",".bash_profile",".bashrc"].forEach(function(f){ const t=TL.fs["/etc/skel/"+f]; TL.fs[U.home+"/"+f]=t!=null?t:"# "+f+"\n"; svSetMeta(TL,U.home+"/"+f,{o:own,g:svGidName(TL,U.gid),m:"644"}); });
  net.lxLog(td.id,"oddjob-mkhomedir","Creating home directory "+U.home+".",{unit:"oddjobd"}); return true; }
(function(){ const s0=LX_CMDS.su; lxCmd("su",function(sh,a,io){ const u=a.filter(function(x){ return !/^-/.test(x); })[0]; const U=u?svUser(sh.L,u):null; if(U&&U.ad){ const dv=sh.dv, A=ssdUser(sh.net,dv,u); if(!svRoot(sh)&&!ssdAccess(dv,A)){ sh.print("su: Permission denied"); svSecure(sh.net,sh.id,"su","pam_sss(su-l:account): Access denied for user "+u+": 6 (Permission denied)",5); return 1; } if(ssdMkHome(sh.net,dv,u,U)) sh.print("Creating home directory for "+u+"."); } return s0.apply(this,arguments); });
  const g0=LX_CMDS.getent; lxCmd("getent",function(sh,a,io){ const db=a[0], key=a[1]; if(key&&(db==="passwd"||db==="group")){ const buf=[]; const r=g0(sh,a,{out:function(x){ buf.push.apply(buf,[].concat(x)); },err:io.err}); if(r===0){ io.out(buf); return 0; }
      if(db==="passwd"){ const U=ssdUser(sh.net,sh.dv,key); if(U){ io.out(U.name+":*:"+U.uid+":"+U.gid+":"+U.comment+":"+U.home+":"+U.shell); return 0; } }
      if(db==="group"){ const R=ssdRun(sh.dv), D=R&&lxLocateDcCached(sh.net,sh.dv,R.dom); if(D&&(!R.fqn||key.indexOf("@")>0)){ const n=key.replace(/@.*$/,"").toLowerCase(), G=D.A.groups[n]; if(G){ const base=ssdIdBase(D.A), mem=(G.members||[]).filter(function(m){ return m.t==="user"; }).map(function(m){ return R.fqn?m.k+"@"+R.dom:m.k; }); io.out((R.fqn?n+"@"+R.dom:n)+":*:"+(base+G.rid)+":"+mem.join(",")); return 0; } } }
      return 2; } return g0.apply(this,arguments); }); })();

/* ---------- realm ---------- */
function realmFiles(dom){ const R=dom.toUpperCase(); return {
  sssd:"\n[sssd]\ndomains = "+dom+"\nconfig_file_version = 2\nservices = nss, pam\n\n[domain/"+dom+"]\ndefault_shell = /bin/bash\nkrb5_store_password_if_offline = True\ncache_credentials = True\nkrb5_realm = "+R+"\nrealmd_tags = manages-system joined-with-adcli \nid_provider = ad\nfallback_homedir = /home/%u@%d\nad_domain = "+dom+"\nuse_fully_qualified_names = True\nldap_id_mapping = True\naccess_provider = ad\n",
  krb5:"# To opt out of the system crypto-policies configuration of krb5, remove the\n# symlink at /etc/krb5.conf.d/crypto-policies which will not be recreated.\nincludedir /etc/krb5.conf.d/\n\n[logging]\n    default = FILE:/var/log/krb5libs.log\n    kdc = FILE:/var/log/krb5kdc.log\n    admin_server = FILE:/var/log/kadmind.log\n\n[libdefaults]\n    dns_lookup_realm = false\n    ticket_lifetime = 24h\n    renew_lifetime = 7d\n    forwardable = true\n    rdns = false\n    pkinit_anchors = FILE:/etc/pki/tls/certs/ca-bundle.crt\n    spake_preauth_groups = edwards25519\n    dns_canonicalize_hostname = fallback\n    qualify_shortname = \"\"\n    default_realm = "+R+"\n    default_ccache_name = KEYRING:persistent:%{uid}\n\n[realms]\n "+R+" = {\n }\n\n[domain_realm]\n ."+dom+" = "+R+"\n "+dom+" = "+R+"\n"}; }
function realmJoined(L){ const C=ssdParse(L.fs["/etc/sssd/sssd.conf"]); return !C.err&&C.doms.length?C.doms[0]:null; }
function realmEdit(L,fn){ const t=L.fs["/etc/sssd/sssd.conf"]; if(t==null) return; const dom=realmJoined(L); if(!dom) return; const lines=t.split("\n"), hd="[domain/"+dom+"]"; let s=lines.indexOf(hd); if(s<0) return; let e=s+1; while(e<lines.length&&!/^\s*\[/.test(lines[e])) e++;
  const sec={}; lines.slice(s+1,e).forEach(function(l){ const k=l.indexOf("="); if(k>0) sec[l.slice(0,k).trim()]=l.slice(k+1).trim(); }); fn(sec); const body=Object.keys(sec).map(function(k){ return k+" = "+sec[k]; });
  L.fs["/etc/sssd/sssd.conf"]=lines.slice(0,s+1).concat(body).concat(e<lines.length?[""]:[]).concat(lines.slice(e)).join("\n").replace(/\n{3,}/g,"\n\n").replace(/\n?$/,"\n"); }
function realmList(v){ return String(v||"").split(",").map(function(x){ return x.trim(); }).filter(Boolean); }
function realmPolicy(sec){ const a=sec.access_provider||"ad"; if(a==="simple"){ if(realmList(sec.simple_allow_users).length||realmList(sec.simple_allow_groups).length) return "allow-permitted-logins"; return "deny-any-login"; } if(a==="deny") return "deny-any-login"; return "allow-realm-logins"; }
lxCmd("realm",function(sh,a,io){ if(!sh.need("realmd","realm",io)) return 127; const o=lxOpts(a,["U","user","computer-ou","g"]), sub=o._[0]||"list", net=sh.net, dv=sh.dv, L=sh.L;
  const need=["oddjob","oddjob-mkhomedir","sssd","adcli","samba-common-tools"].filter(function(p){ return !lxHas(L,p); });
  const desc=function(dom,joined,D){ const sec=joined?ssdParse(L.fs["/etc/sssd/sssd.conf"]).sec["domain/"+dom]||{}:{}; const fqn=ssdBool(sec.use_fully_qualified_names,false);
    const out=[dom,"  type: kerberos","  realm-name: "+dom.toUpperCase(),"  domain-name: "+dom,"  configured: "+(joined?"kerberos-member":"no"),"  server-software: active-directory","  client-software: sssd"];
    if(!joined) ["oddjob","oddjob-mkhomedir","sssd","adcli","samba-common-tools"].forEach(function(p){ out.push("  required-package: "+p); });
    else { out.push("  required-package: oddjob","  required-package: oddjob-mkhomedir","  required-package: sssd","  required-package: adcli","  required-package: samba-common-tools","  login-formats: "+(fqn?"%U@"+dom:"%U"),"  login-policy: "+realmPolicy(sec));
      if(realmList(sec.simple_allow_users).length) out.push("  permitted-logins: "+realmList(sec.simple_allow_users).join(", ")); if(realmList(sec.simple_allow_groups).length) out.push("  permitted-groups: "+realmList(sec.simple_allow_groups).join(", ")); }
    return out; };
  if(sub==="list"){ const dom=realmJoined(L); if(!dom) return 0; io.out(desc(dom,true)); return 0; }
  if(sub==="discover"){ const dom=(o._[1]||(lxOf(dv).host.indexOf(".")>0?lxOf(dv).host.slice(lxOf(dv).host.indexOf(".")+1):"")).toLowerCase(); if(!dom){ io.err("realm: No default realm discovered"); return 1; }
    return lxSleep(sh,400).then(function(){ const D=lxLocateDc(net,dv,dom); if(!D.dv){ io.err("realm: No such realm found: "+dom); return 1; } io.out(desc(dom,realmJoined(L)===dom,D)); return 0; }); }
  if(sub==="join"){ const dom=(o._[1]||"").toLowerCase(); if(!dom){ io.err("realm: Specify one realm to join"); return 2; } if(realmJoined(L)){ io.err("realm: Already joined to this domain"); return 1; }
    if(svEff(sh)!=="root"){ io.err("realm: Not authorized to perform this action"); return 1; }
    const D=lxLocateDc(net,dv,dom); if(!D.dv){ io.err("realm: No such realm found: "+dom); return 1; }
    if(need.length){ io.err("realm: Couldn't join realm: Necessary packages are not installed: "+need.join(", ")); return 1; }
    const user=o.U&&o.U!==true?o.U:(o.user&&o.user!==true?o.user:"Administrator");
    return new Promise(function(res){ sh.ask("Password for "+user+": ",function(pw){ const A=D.A, au=winAuth(A,{__cred:true,user:user,pw:pw});
      if(!au.ok){ sh.print("realm: Couldn't join realm: Couldn't authenticate as: "+user+"@"+dom.toUpperCase()+": Preauthentication failed"); res(1); return; }
      const adm=(typeof winGroupsOf==="function"?winGroupsOf(A,{t:"user",k:au.u.sam.toLowerCase()}):[]).some(function(g){ return /^(domain admins|enterprise admins|administrators)$/i.test(g.sam); })||au.u.sam.toLowerCase()==="administrator";
      if(!adm){ sh.print("realm: Couldn't join realm: Insufficient permissions to join the domain"); res(1); return; }
      const host=L.host.split(".")[0], name=host.toUpperCase().slice(0,15), k=host.toLowerCase(), ou=o["computer-ou"]&&o["computer-ou"]!==true?o["computer-ou"]:null;
      if(ou&&!winAdDnExists(A,ou)){ sh.print("realm: Couldn't join realm: Failed to join the domain"); sh.print(" ! The computer organizational unit is invalid: "+ou); res(1); return; }
      A.computers[k]=Object.assign(A.computers[k]||{created:Date.now()},{name:name,path:ou?ou.replace(/\s*,\s*/g,","):"CN=Computers,"+A.base,dns:k+"."+dom,os:"Rocky Linux",osv:"9.4",en:true,ip:n2ip(lxIp(dv)),linux:true});
      const gdc=A.groups["domain computers"]; if(gdc&&!gdc.members.some(function(m){ return m.k===k; })) gdc.members.push({t:"computer",k:k}); const F=realmFiles(dom); L.fs["/etc/sssd/sssd.conf"]=F.sssd; svSetMeta(L,"/etc/sssd/sssd.conf",{o:"root",g:"root",m:"600"}); L.fs["/etc/krb5.conf"]=F.krb5;
      L.fs["/etc/krb5.keytab"]="（keytab：host/"+k+"."+dom+"@"+dom.toUpperCase()+"、"+name+"$@"+dom.toUpperCase()+" ほか）\n"; svSetMeta(L,"/etc/krb5.keytab",{o:"root",g:"root",m:"600"});
      L.fs["/etc/authselect/authselect.conf"]="sssd\nwith-mkhomedir\n"; L.en.oddjobd=true; net.lxStart(sh.id,"oddjobd",true); L.en.sssd=true; L.run.sssd=null; delete L.run.sssd; const r=net.lxStart(sh.id,"sssd",true); L.ssdCache={users:{},groups:{},pw:{}};
      ssdDynDns(net,dv,D,dom); winAdSync(net,A.dom,D.dv); net.lxLog(sh.id,"realmd","Joined "+dom+" domain",{unit:"realmd"}); if(o.v) sh.print([" * Resolving: _ldap._tcp."+dom," * Performing LDAP DSE lookup on: "+n2ip(D.ip)," * Successfully discovered: "+dom," * Required files: /usr/sbin/oddjobd, /usr/libexec/oddjob/mkhomedir, /usr/sbin/sssd, /usr/sbin/adcli"," * LANG=C /usr/sbin/adcli join --verbose --domain "+dom+" --domain-realm "+dom.toUpperCase()+" --domain-controller "+n2ip(D.ip)+" --login-type user --login-user "+user+" --stdin-password"," * Successfully enrolled machine in realm"]);
      net.recompute(); res(r&&r.err?1:0); },true); }); }
  if(sub==="leave"){ const dom=realmJoined(L); if(!dom){ io.err("realm: Couldn't find a configured realm"); return 1; } delete L.fs["/etc/sssd/sssd.conf"]; delete L.fs["/etc/krb5.keytab"]; net.lxStop(sh.id,"sssd",true); delete L.en.sssd; L.ssdCache=null; return 0; }
  if(sub==="permit"||sub==="deny"){ const dom=realmJoined(L); if(!dom){ io.err("realm: Couldn't find a configured realm"); return 1; } const names=o._.slice(1), grp=o.g===true||o.groups||(o.g&&o.g!==true);
    const list=(o.g&&o.g!==true?[o.g]:[]).concat(names);
    if(!(o.all||o.a)&&!list.length){ io.err("realm: Specify specific users to add or remove from the permitted list"); return 2; }
    /* deny --all: an allow list that is set but matches no one (simple_allow_users = ,) */
    realmEdit(L,function(sec){ const tidy=function(k){ const v=realmList(sec[k]); if(v.length) sec[k]=v.join(", "); else delete sec[k]; };
      if(o.all||o.a){ delete sec.simple_allow_users; delete sec.simple_allow_groups; if(sub==="permit") sec.access_provider="ad"; else { sec.access_provider="simple"; sec.simple_allow_users=","; } return; }
      const rm=o.x||sub==="deny", k=grp?"simple_allow_groups":"simple_allow_users", cur=realmList(sec[k]);
      if(!rm){ sec.access_provider="simple"; list.forEach(function(x){ if(cur.indexOf(x)<0) cur.push(x); }); sec[k]=cur.join(", "); tidy(grp?"simple_allow_users":"simple_allow_groups"); }
      else { sec[k]=cur.filter(function(x){ return list.indexOf(x)<0; }).join(", "); tidy(k); if(sec.access_provider==="simple"&&!realmList(sec.simple_allow_users).length&&!realmList(sec.simple_allow_groups).length) sec.simple_allow_users=","; } });
    if(lxUp(dv,"sssd")){ net.lxStop(sh.id,"sssd",true); net.lxStart(sh.id,"sssd",true); } return 0; }
  io.err("realm: Unknown command: "+sub); return 2; });
/* SSSD's dynamic DNS update: the host's A record in the AD zone */
function ssdDynDns(net,dv,D,dom){ try{ const Z=winZoneFor(D.dv,dom+"."); if(!Z||Z.fwd||Z.dyn==="None") return; const h=lxOf(dv).host.split(".")[0].toLowerCase(), ip=n2ip(lxIp(dv));
  Z.recs=(Z.recs||[]).filter(function(r){ return !(r.dyn&&r.type==="A"&&r.name.toLowerCase()===h); }); Z.recs.push({name:h,type:"A",data:ip,ttl:3600,dyn:true,ts:Date.now()}); Z.serial=(Z.serial||1)+1;
  const rz=winZoneFor(D.dv,ip.split(".").reverse().join(".")+".in-addr.arpa."); if(rz&&!rz.fwd&&rz.dyn!=="None"){ const rel=winRel(ip.split(".").reverse().join(".")+".in-addr.arpa",rz.name); rz.recs=(rz.recs||[]).filter(function(r){ return !(r.type==="PTR"&&r.name===rel); }); rz.recs.push({name:rel,type:"PTR",data:h+"."+dom+".",ttl:3600,dyn:true,ts:Date.now()}); } }catch(e){} }
(function(){ const s0=Net.prototype.lxStart; Net.prototype.lxStart=function(d,svc,quiet){ const r=s0.apply(this,arguments); try{ if(svc==="sssd"&&r&&r.ok&&!r.already){ const dv=this.dev(d), L=lxOf(dv); L.run.sssd.cfg=null; SSD_DC={}; L.ssdCache=L.ssdCache||{users:{},groups:{},pw:{}}; } }catch(e){} return r; }; })();

/* ---------- small tools ---------- */
lxCmd("sss_cache",function(sh,a,io){ if(!sh.need("sssd-common","sss_cache",io)) return 127; const L=sh.L; if(L.ssdCache){ L.ssdCache.users={}; L.ssdCache.groups={}; } SSD_DC={}; return 0; });
lxCmd("sssctl",function(sh,a,io){ if(!sh.need("sssd-common","sssctl",io)) return 127; const sub=a[0], R=ssdRun(sh.dv);
  if(sub==="domain-list"){ if(!R){ io.err("Unable to connect to the InfoPipe"); return 1; } io.out(R.dom); return 0; }
  if(sub==="domain-status"){ if(!R){ io.err("Unable to connect to the InfoPipe"); return 1; } const D=lxLocateDcCached(sh.net,sh.dv,R.dom); io.out(["Online status: "+(D?"Online":"Offline"),"","Active servers:","AD Global Catalog: "+(D?D.host:"not connected"),"AD Domain Controller: "+(D?D.host:"not connected"),"","Discovered AD Global Catalog servers:",D?"- "+D.host:"None so far.","Discovered AD Domain Controller servers:",D?"- "+D.host:"None so far."]); return 0; }
  if(sub==="user-checks"){ const u=a[1]; const U=ssdUser(sh.net,sh.dv,u); if(!U){ io.out(["user: "+u,"action: acct","service: system-auth","","SSSD nss user lookup result:"," - user name: "+u," - user id: 0","pam_acct_mgmt: User not known to the underlying authentication module"]); return 1; }
    io.out(["user: "+u,"action: acct","service: system-auth","","SSSD nss user lookup result:"," - user name: "+U.name," - user id: "+U.uid," - group id: "+U.gid," - gecos: "+U.comment," - home directory: "+U.home," - shell: "+U.shell,"","testing pam_acct_mgmt","","pam_acct_mgmt: "+(ssdAccess(sh.dv,U)?"Success":"Permission denied")]); return 0; }
  if(sub==="config-check"){ const C=ssdParse(sh.L.fs["/etc/sssd/sssd.conf"]); io.out(C.err?["Issues identified by validators: 1",C.err]:["Issues identified by validators: 0","","Messages generated during configuration merging: 0","","Used configuration snippet files: 0"]); return C.err?1:0; }
  io.err("（シミュレーター：sssctl domain-list / domain-status / user-checks ユーザー / config-check）"); return 1; });
lxCmd("adcli",function(sh,a,io){ if(!sh.need("adcli","adcli",io)) return 127; const sub=a[0], o=lxOpts(a.slice(1),["D","domain"]), dom=(o.D&&o.D!==true?o.D:o.domain)||o._[0]||realmJoined(sh.L);
  if(sub==="info"){ const D=dom?lxLocateDc(sh.net,sh.dv,dom):{}; if(!D.dv){ io.err("adcli: couldn't connect to "+(dom||"")+" domain: Couldn't find usable domain controller"); return 1; } io.out(["[domain]","domain-name = "+dom,"domain-short = "+D.A.nb,"domain-forest = "+dom,"domain-controller = "+D.host,"domain-controller-site = Default-First-Site-Name","domain-controller-flags = pdc gc ldap ds kdc timeserv closest writable good-timeserv full-secret ads-web","domain-controller-usable = yes","domain-controllers = "+D.host,"[computer]","computer-site = Default-First-Site-Name"]); return 0; }
  if(sub==="testjoin"){ const d=realmJoined(sh.L); if(!d){ io.err("adcli: testjoin failed: Couldn't find realm configuration"); return 1; } const D=lxLocateDc(sh.net,sh.dv,d), h=sh.L.host.split(".")[0].toLowerCase(); if(!D.dv||!D.A.computers[h]){ io.err("adcli: testjoin failed: Couldn't authenticate with keytab: Client not found in Kerberos database"); return 1; } io.out("Sucessfully validated join to domain "+d); return 0; }
  io.err("（シミュレーター：adcli info ドメイン / adcli testjoin）"); return 1; });
lxCmd("kinit",function(sh,a,io){ if(!sh.need("krb5-workstation","kinit",io)) return 127; const o=lxOpts(a,["k","t"]), dom=realmJoined(sh.L); let p=o._[0]||svEff(sh); if(p.indexOf("@")<0&&dom) p=p+"@"+dom.toUpperCase();
  const m=/^([^@]+)@(.+)$/.exec(p); if(!m){ io.err("kinit: Cannot determine realm for host (principal host/"+sh.L.host+"@)"); return 1; } const D=lxLocateDc(sh.net,sh.dv,m[2].toLowerCase()); if(!D.dv){ io.err("kinit: Cannot find KDC for realm \""+m[2]+"\" while getting initial credentials"); return 1; }
  return new Promise(function(res){ sh.ask("Password for "+p+": ",function(pw){ const au=winAuth(D.A,{__cred:true,user:m[1],pw:pw}); if(!au.ok){ sh.print("kinit: "+(au.why==="disabled"?"Client's credentials have been revoked":"Password incorrect")+" while getting initial credentials"); res(1); return; }
    sh.L.krb=sh.L.krb||{}; sh.L.krb[svEff(sh)]={p:au.u.sam+"@"+m[2].toUpperCase(),t:Date.now()}; res(0); },true); }); });
lxCmd("klist",function(sh,a,io){ if(!sh.need("krb5-workstation","klist",io)) return 127; const o=lxOpts(a);
  if(o.k){ const t=lxRead(sh.net,sh.dv,"/etc/krb5.keytab"); if(t==null){ io.err("klist: Key table file '/etc/krb5.keytab' not found while starting keytab scan"); return 1; } const d=realmJoined(sh.L), h=sh.L.host.split(".")[0];
    io.out(["Keytab name: FILE:/etc/krb5.keytab","KVNO Principal","---- --------------------------------------------------------------------------"].concat(["   2 "+h.toUpperCase()+"$@"+String(d).toUpperCase(),"   2 host/"+h.toUpperCase()+"@"+String(d).toUpperCase(),"   2 host/"+h+"."+d+"@"+String(d).toUpperCase(),"   2 RestrictedKrbHost/"+h.toUpperCase()+"@"+String(d).toUpperCase()])); return 0; }
  const K=(sh.L.krb||{})[svEff(sh)]; const U=svUser(sh.L,svEff(sh))||{uid:0}; if(!K){ io.err("klist: Credentials cache 'KCM:"+U.uid+"' not found"); return 1; } const L=sh.L, t=K.t, e=t+10*3600000;
  const f=function(x){ const d=lxDate(L,x); return p2(d.getUTCMonth()+1)+"/"+p2(d.getUTCDate())+"/"+String(d.getUTCFullYear()).slice(2)+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds()); };
  io.out(["Ticket cache: KCM:"+U.uid,"Default principal: "+K.p,"","Valid starting       Expires              Service principal",f(t)+"  "+f(e)+"  krbtgt/"+K.p.split("@")[1]+"@"+K.p.split("@")[1],"\trenew until "+f(t+7*86400000)]); return 0; });
lxCmd("kdestroy",function(sh,a,io){ if(!sh.need("krb5-workstation","kdestroy",io)) return 127; if(sh.L.krb) delete sh.L.krb[svEff(sh)]; return 0; });
lxCmd("authselect",function(sh,a,io){ const L=sh.L, sub=a[0]; const cur=(L.fs["/etc/authselect/authselect.conf"]||"sssd\n").trim().split("\n");
  if(sub==="current"){ io.out(["Profile ID: "+cur[0],"Enabled features:"].concat(cur.slice(1).length?cur.slice(1).map(function(x){ return "- "+x; }):["None"])); return 0; }
  if(sub==="list"){ io.out(["- local\t Local users only","- minimal\t Local users only for minimal installations","- nis\t Enable NIS for system authentication","- sssd\t Enable SSSD for system authentication (also for local users only)","- winbind\t Enable winbind for system authentication"]); return 0; }
  if(sub==="select"){ const p=a[1]; if(!/^(sssd|local|minimal|nis|winbind)$/.test(p||"")){ io.err("[error] Unable to find profile ["+(p||"")+"]"); return 1; } L.fs["/etc/authselect/authselect.conf"]=[p].concat(a.slice(2).filter(function(x){ return !/^-/.test(x); })).join("\n")+"\n"; io.out("Profile \""+p+"\" was selected."); return 0; }
  if(sub==="enable-feature"){ if(cur.indexOf(a[1])<0) cur.push(a[1]); L.fs["/etc/authselect/authselect.conf"]=cur.join("\n")+"\n"; return 0; }
  if(sub==="disable-feature"){ L.fs["/etc/authselect/authselect.conf"]=cur.filter(function(x){ return x!==a[1]; }).join("\n")+"\n"; return 0; }
  io.err("Usage: authselect COMMAND COMMAND-ARGS"); return 1; });
