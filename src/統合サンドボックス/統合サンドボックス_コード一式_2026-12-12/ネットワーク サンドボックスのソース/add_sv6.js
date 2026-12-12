/* =====================================================================
   Phase 46: ファイル共有 — NFS（nfs-utils：/etc/exports・exportfs・showmount・mount -t nfs）と
   Samba（smb.conf・testparm・smbpasswd・pdbedit・smbstatus・smbclient、Windows からの net use）
   NFS のマウント先は、クライアントのパスをサーバーのパスに読み替えて、サーバーのファイルをそのまま使う。
   ===================================================================== */
Object.assign(LX_PKG,{
  "nfs-utils":{v:"1:2.5.4-26.el9_4",r:"baseos",deps:["rpcbind","libnfsidmap","gssproxy","keyutils","quota","quota-nls","sssd-nfs-idmap"],sum:"NFS utilities and supporting clients and daemons for the kernel NFS server"},
  rpcbind:{v:"1.2.6-7.el9",r:"baseos",sum:"Universal Addresses to RPC Program Number Mapper"},
  libnfsidmap:{v:"1:2.5.4-26.el9_4",r:"baseos",sum:"NFSv4 User and Group ID Mapping Library"},
  gssproxy:{v:"0.8.4-6.el9",r:"baseos",sum:"GSSAPI Proxy"},
  keyutils:{v:"1.6.3-1.el9",r:"baseos",sum:"Linux Key Management Utilities"},
  quota:{v:"1:4.06-6.el9",r:"baseos",sum:"System administration tools for monitoring users' disk usage"},
  "quota-nls":{v:"1:4.06-6.el9",r:"baseos",sum:"Gettext catalogs for disk quota tools"},
  "sssd-nfs-idmap":{v:"2.9.4-6.el9_4",r:"baseos",sum:"SSSD plug-in for NFSv4 rpc.idmapd"},
  samba:{v:"4.19.4-105.el9_4",r:"baseos",deps:["samba-common","samba-common-libs","samba-common-tools","samba-libs","samba-client-libs","libwbclient","samba-dcerpc","samba-ldb-ldap-modules","libldb","libtdb","libtevent","libtalloc"],sum:"Server and Client software to interoperate with Windows machines"},
  "samba-common":{v:"4.19.4-105.el9_4",r:"baseos",sum:"Files used by both Samba servers and clients"},
  "samba-common-libs":{v:"4.19.4-105.el9_4",r:"baseos",sum:"Libraries used by both Samba servers and clients"},
  "samba-common-tools":{v:"4.19.4-105.el9_4",r:"baseos",sum:"Tools for Samba servers and clients"},
  "samba-libs":{v:"4.19.4-105.el9_4",r:"baseos",sum:"Samba libraries"},
  "samba-client-libs":{v:"4.19.4-105.el9_4",r:"baseos",sum:"Samba client libraries"},
  libwbclient:{v:"4.19.4-105.el9_4",r:"baseos",sum:"The winbind client library"},
  "samba-dcerpc":{v:"4.19.4-105.el9_4",r:"baseos",sum:"DCE RPC binaries"},
  "samba-ldb-ldap-modules":{v:"4.19.4-105.el9_4",r:"baseos",sum:"Samba ldap modules for ldb"},
  libldb:{v:"2.8.0-1.el9",r:"baseos",sum:"A schema-less, ldap like, API and database"},
  libtdb:{v:"1.4.9-1.el9",r:"baseos",sum:"The tdb library"},
  libtevent:{v:"0.15.0-1.el9",r:"baseos",sum:"The tevent library"},
  libtalloc:{v:"2.4.1-1.el9",r:"baseos",sum:"The talloc library"},
  "samba-client":{v:"4.19.4-105.el9_4",r:"baseos",deps:["samba-client-libs","samba-common","samba-common-libs"],sum:"Samba client programs"},
  "cifs-utils":{v:"7.0-1.el9",r:"baseos",deps:["keyutils"],sum:"Utilities for mounting and managing CIFS mounts"}
});
Object.assign(LX_SVC,{
  "nfs-server":{pkg:"nfs-utils",desc:"NFS server and services",exe:"/usr/sbin/rpc.nfsd",conf:["/etc/exports","/etc/exports.d/","/etc/nfs.conf"],docs:["man:rpc.nfsd(8)","man:exportfs(8)"]},
  rpcbind:{pkg:"rpcbind",desc:"RPC Bind",exe:"/usr/bin/rpcbind -w -f",docs:["man:rpcbind(8)"]},
  smb:{pkg:"samba",desc:"Samba SMB Daemon",exe:"/usr/sbin/smbd --foreground --no-process-group",conf:["/etc/samba/smb.conf"],docs:["man:smbd(8)","man:samba(7)","man:smb.conf(5)"]},
  nmb:{pkg:"samba",desc:"Samba NMB Daemon",exe:"/usr/sbin/nmbd --foreground --no-process-group",conf:["/etc/samba/smb.conf"],docs:["man:nmbd(8)","man:samba(7)","man:smb.conf(5)"]}
});
Object.assign(LX_FWSVC,{nfs:["2049/tcp"],nfs3:["2049/tcp","2049/udp"],mountd:["20048/tcp","20048/udp"],"rpc-bind":["111/tcp","111/udp"],samba:["137/udp","138/udp","139/tcp","445/tcp"],"samba-client":["137/udp","138/udp"],"samba-dc":["53/tcp","53/udp","88/tcp","88/udp","135/tcp","137/udp","138/udp","139/tcp","389/tcp","389/udp","445/tcp","464/tcp","464/udp","636/tcp","3268/tcp","3269/tcp","49152-65535/tcp"]});
LX_PKGFILES["nfs-utils"]={"/etc/exports":"","/etc/nfs.conf":"#\n# This is a general configuration for the\n# NFS daemons and tools\n#\n[general]\n# pipefs-directory=/var/lib/nfs/rpc_pipefs\n#\n[exports]\n# rootdir=/export\n#\n[exportfs]\n# debug=0\n#\n[mountd]\n# manage-gids=n\n# port=0\n# threads=1\n# reverse-lookup=n\n#\n[nfsd]\n# threads=8\n# grace-time=90\n# lease-time=90\n# udp=n\n# tcp=y\n# vers3=y\n# vers4=y\n# vers4.0=y\n# vers4.1=y\n# vers4.2=y\n"};
LX_PKGDIRS["nfs-utils"]=["/etc/exports.d","/var/lib/nfs"];
var SMB_DEFCONF="# See smb.conf.example for a more detailed config file or\n# read the smb.conf manpage.\n# Run 'testparm' to verify the config is correct after\n# you modified it.\n#\n# Note:\n# SMB1 is disabled by default. This means clients without support for SMB2 or\n# SMB3 are no longer able to connect to smbd (by default).\n\n[global]\n\tworkgroup = SAMBA\n\tsecurity = user\n\n\tpassdb backend = tdbsam\n\n\tprinting = cups\n\tprintcap name = cups\n\tload printers = yes\n\tcups options = raw\n\n[homes]\n\tcomment = Home Directories\n\tvalid users = %S, %D%w%S\n\tbrowseable = No\n\tread only = No\n\tinherit acls = Yes\n\n[printers]\n\tcomment = All Printers\n\tpath = /var/tmp\n\tprintable = Yes\n\tcreate mask = 0600\n\tbrowseable = No\n\n[print$]\n\tcomment = Printer Drivers\n\tpath = /var/lib/samba/drivers\n\twrite list = @printadmin root\n\tforce group = @printadmin\n\tcreate mask = 0664\n\tdirectory mask = 0775\n";
LX_PKGFILES.samba={"/etc/samba/smb.conf":SMB_DEFCONF,"/etc/samba/smb.conf.example":"# This is the main Samba configuration file. For detailed information about the\n# options listed here, refer to the smb.conf(5) manual page. Samba has a huge\n# number of configurable options, most of which are not shown in this example.\n#\n#======================= Global Settings =====================================\n\n[global]\n\tworkgroup = MYGROUP\n\tserver string = Samba Server Version %v\n\n;\thosts allow = 127. 192.168.12. 192.168.13.\n\n\tlog file = /var/log/samba/log.%m\n\tmax log size = 50\n\n\tsecurity = user\n\tpassdb backend = tdbsam\n\n#============================ Share Definitions ==============================\n\n;\t[public]\n;\tpath = /home/samba\n;\tpublic = yes\n;\twritable = no\n;\tprintable = no\n;\twrite list = +staff\n","/etc/samba/lmhosts":"127.0.0.1 localhost\n"};
LX_PKGFILES["samba-common"]={"/etc/samba/lmhosts":"127.0.0.1 localhost\n"};
LX_PKGDIRS.samba=["/etc/samba","/var/lib/samba","/var/lib/samba/private","/var/lib/samba/drivers","/var/log/samba"];
LX_PKGDIRS["samba-common"]=["/etc/samba","/var/log/samba"];
Object.assign(SV_SEBOOL,{samba_export_all_ro:false,samba_export_all_rw:false,samba_enable_home_dirs:false,samba_share_nfs:false,use_samba_home_dirs:false,nfs_export_all_ro:true,nfs_export_all_rw:true,use_nfs_home_dirs:false});
SV_FCDEF.push([/^\/etc\/samba(\/|$)/,"samba_etc_t"],[/^\/var\/lib\/samba(\/|$)/,"samba_var_t"],[/^\/var\/log\/samba(\/|$)/,"samba_log_t"],[/^\/var\/lib\/nfs(\/|$)/,"var_lib_nfs_t"]);
SV_PROC["nfs-server"]="rpc.mountd"; SV_PROC.rpcbind="rpcbind"; SV_PROC.smb="smbd";
SV_TCP["nfs-server"]=function(dv){ return [2049,20048,111]; };
SV_TCP.rpcbind=function(dv){ return [111]; };
SV_TCP.smb=function(dv){ const C=smbRun(dv); return C&&!C.err?[139,445]:[]; };

/* ---------- NFS server: /etc/exports ---------- */
var NFS_KEYS=/^(rw|ro|sync|async|root_squash|no_root_squash|all_squash|no_all_squash|anonuid=\d+|anongid=\d+|subtree_check|no_subtree_check|secure|insecure|wdelay|no_wdelay|hide|nohide|crossmnt|no_acl|mountpoint(=.*)?|mp(=.*)?|fsid=\S+|sec=[\w:]+|insecure_locks|no_auth_nlm|nordirplus|pnfs|no_pnfs|security_label)$/;
function nfsOpts(str){ const o={rw:false,sync:true,wdelay:true,hide:true,subtree:false,sec:"sys",secure:true,root_squash:true,all_squash:false,anonuid:65534,anongid:65534,given:[]}, bad=[];
  String(str||"").split(",").map(function(x){ return x.trim(); }).filter(Boolean).forEach(function(k){ if(!NFS_KEYS.test(k)){ bad.push(k); return; } o.given.push(k);
    if(k==="rw") o.rw=true; else if(k==="ro") o.rw=false; else if(k==="sync") o.sync=true; else if(k==="async") o.sync=false; else if(k==="root_squash") o.root_squash=true; else if(k==="no_root_squash") o.root_squash=false;
    else if(k==="all_squash") o.all_squash=true; else if(k==="no_all_squash") o.all_squash=false; else if(/^anonuid=/.test(k)) o.anonuid=+k.slice(8); else if(/^anongid=/.test(k)) o.anongid=+k.slice(8);
    else if(k==="subtree_check") o.subtree=true; else if(k==="no_subtree_check") o.subtree=false; else if(k==="secure") o.secure=true; else if(k==="insecure") o.secure=false; else if(k==="no_wdelay") o.wdelay=false; else if(k==="wdelay") o.wdelay=true;
    else if(/^sec=/.test(k)) o.sec=k.slice(4); });
  o.bad=bad; return o; }
function nfsOptStr(o){ return [o.sync?"sync":"async",o.wdelay?"wdelay":"no_wdelay",o.hide?"hide":"nohide",o.subtree?"subtree_check":"no_subtree_check","sec="+o.sec,o.rw?"rw":"ro",o.secure?"secure":"insecure",o.root_squash?"root_squash":"no_root_squash",o.all_squash?"all_squash":"no_all_squash"]
  .concat(o.anonuid!==65534?["anonuid="+o.anonuid]:[]).concat(o.anongid!==65534?["anongid="+o.anongid]:[]).join(","); }
/* the export lines as exportfs reads them (warnings for the "host (opts)" slip and missing options) */
function nfsParse(files){ const out={list:[],warn:[],err:[]};
  Object.keys(files).filter(function(p){ return p==="/etc/exports"||/^\/etc\/exports\.d\/.*\.exports$/.test(p); }).sort(function(a,b){ return a==="/etc/exports"?-1:b==="/etc/exports"?1:a<b?-1:1; }).forEach(function(f){
    String(files[f]||"").split("\n").forEach(function(raw,i){ const l=raw.replace(/#.*$/,"").trim(); if(!l) return; const toks=l.match(/"[^"]*"|\S+/g)||[]; const path=toks[0].replace(/^"|"$/g,"");
      if(path[0]!=="/"){ out.err.push("exportfs: "+f+":"+(i+1)+": bad path \""+path+"\""); return; }
      const E={path:path.replace(/\/+$/,"")||"/",clients:[],file:f,line:i+1}; let def="";
      toks.slice(1).forEach(function(t){ if(t[0]==="-"){ def=t.slice(1); return; } const m=/^([^()]*)(?:\((.*)\))?$/.exec(t); if(!m){ out.err.push("exportfs: "+f+":"+(i+1)+": syntax error: bad option list"); return; }
        let host=m[1], opt=m[2];
        if(!host&&opt!=null){ out.warn.push("exportfs: No host name given with "+E.path+" ("+opt+"), suggest *("+opt+") to avoid warning"); host="*"; }
        if(opt==null){ out.warn.push("exportfs: No options for "+E.path+" "+host+": suggest "+host+"(sync) to avoid warning"); opt=def; }
        const o=nfsOpts((def?def+",":"")+opt); if(o.bad.length){ out.err.push("exportfs: "+f+":"+(i+1)+": unknown keyword \""+o.bad[0]+"\""); return; } E.clients.push({host:host,o:o}); });
      if(!E.clients.length){ out.warn.push("exportfs: No host name given with "+E.path+" (ro), suggest *(ro) to avoid warning"); E.clients.push({host:"*",o:nfsOpts("ro")}); }
      out.list.push(E); }); });
  return out; }
/* exportfs -r: what the kernel exports from now on (paths that do not exist are left out) */
function nfsApply(net,dv,files){ const P=nfsParse(files), msgs=P.warn.concat(P.err); const ok=[];
  P.list.forEach(function(E){ if(!lxIsDir(net,dv,E.path)){ msgs.push("exportfs: Failed to stat "+E.path+": No such file or directory"); return; } ok.push(E); });
  return {list:ok,msgs:msgs,bad:P.err.length>0}; }
function nfsRun(net,dv){ if(!lxUp(dv,"nfs-server")) return null; const L=lxOf(dv), R=L.run["nfs-server"]; if(!R.exp){ const A=nfsApply(net,dv,R.conf||lxConfFiles(L,LX_SVC["nfs-server"].conf)); R.exp=A.list; } return R.exp; }
function nfsHostMatch(net,sdv,host,ip){ if(host==="*") return true; let m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/.exec(host); if(m){ const n=ip2n(m[1]), len=+m[2]; if(n==null) return false; const mk=len===0?0:(~0<<(32-len))>>>0; return ((ip&mk)>>>0)===((n&mk)>>>0); }
  m=/^(\d+\.\d+\.\d+\.\d+)\/(\d+\.\d+\.\d+\.\d+)$/.exec(host); if(m){ const n=ip2n(m[1]), mk=ip2n(m[2]); return ((ip&mk)>>>0)===((n&mk)>>>0); }
  if(ip2n(host)!=null) return ip2n(host)===ip; if(/[*?]/.test(host)) return false; const r=lxResolve(net,sdv,host); return r!=null&&r===ip; }
/* which export line lets this client mount spath */
function nfsAccess(net,sdv,ip,spath){ const X=nfsRun(net,sdv); if(!X) return {why:"down"}; let best=null;
  X.forEach(function(E){ if(spath===E.path||spath.indexOf(E.path==="/"?"/":E.path+"/")===0){ if(!best||E.path.length>best.path.length) best=E; } });
  if(!best) return {why:"notexported"}; const C=best.clients.filter(function(c){ return nfsHostMatch(net,sdv,c.host,ip); })[0]; if(!C) return {why:"unmatched",E:best}; return {E:best,C:C}; }
function nfsUidName(L,uid){ const n=svUserNames(L).filter(function(u){ const U=svUser(L,u); return U&&U.uid===uid; })[0]; return n||("#"+uid); }
function nfsGidName(L,gid){ const g=svGroupList(L).filter(function(x){ return x.gid===gid; })[0]; return g?g.n:("#"+gid); }

/* ---------- NFS client: mounts and the path translation ---------- */
var NFS_CACHE={};
function nfsMounts(L){ const S=svOf(L); return (S.mounts||[]).filter(function(m){ return m.nfs; }); }
function nfsDvOfL(net,L){ if(!net||!net.data) return null; const ds=net.data.devs; for(let i=0;i<ds.length;i++){ if(ds[i].lx&&ds[i].lx===L) return ds[i]; } for(let i=0;i<ds.length;i++){ if(ds[i].lx&&lxOf(ds[i])===L) return ds[i]; } return null; }
/* p on dv inside an NFS mount: the server, the server's path, and whether the server lets us in right now */
function nfsAt(net,dv,p){ if(!net||!dv||!dv.lx) return null; const L=lxOf(dv); if(!L||!L.sv||!L.sv.mounts||!L.sv.mounts.length) return null; let M=null;
  L.sv.mounts.forEach(function(m){ if(m.nfs&&(p===m.mp||p.indexOf(m.mp+"/")===0)&&(!M||m.mp.length>M.mp.length)) M=m; }); if(!M) return null;
  const sdv=net.dev(M.nfs.srv), sp=(M.nfs.spath.replace(/\/$/,"")||"")+p.slice(M.mp.length) || "/";
  const k=dv.id+"|"+M.mp, now=Date.now(); let C=NFS_CACHE[k];
  if(!C||now-C.t>400||C.net!==net){ let ok=!!sdv&&!sdv.off&&!dv.off, A=null; if(ok){ const f=net.flow(dv.id,M.nfs.ip,2049,true); ok=!!f.ok&&f.end===sdv.id; }
    if(ok){ A=nfsAccess(net,sdv,lxIp(dv),M.nfs.spath); ok=!!A.C; } C=NFS_CACHE[k]={t:now,net:net,ok:ok,A:A}; }
  return {m:M,sdv:sdv,sp:sp,ok:C.ok,C:C.A&&C.A.C,rw:!!(C.ok&&C.A.C.o.rw&&!/(^|,)ro(,|$)/.test(M.opts||""))}; }
function nfsUserOn(net,dv,X,user){ const sL=lxOf(X.sdv), o=X.C?X.C.o:{root_squash:true,anonuid:65534}; if(o.all_squash||(user==="root"&&o.root_squash)) return nfsUidName(sL,o.anonuid);
  if(user==="root") return "root"; const U=svUser(lxOf(dv),user); return U?nfsUidName(sL,U.uid):nfsUidName(sL,65534); }
function nfsGroupOn(net,dv,X,user){ const sL=lxOf(X.sdv), o=X.C?X.C.o:{root_squash:true,anongid:65534}; if(o.all_squash||(user==="root"&&o.root_squash)) return nfsGidName(sL,o.anongid);
  const U=svUser(lxOf(dv),user); return U?nfsGidName(sL,U.gid):"root"; }
(function(){ const R0=lxRead, W0=lxWrite, D0=lxIsDir, Li0=lxList, Rm0=lxRm;
  lxRead=function(net,dv,p){ const X=nfsAt(net,dv,p); if(X) return X.ok?R0(net,X.sdv,X.sp):null; return R0.apply(this,arguments); };
  lxIsDir=function(net,dv,p){ const X=nfsAt(net,dv,p); if(X) return X.ok?D0(net,X.sdv,X.sp):p===X.m.mp; return D0.apply(this,arguments); };
  lxList=function(net,dv,dir){ const X=nfsAt(net,dv,dir); if(X) return X.ok?Li0(net,X.sdv,X.sp):{}; return Li0.apply(this,arguments); };
  lxWrite=function(net,dv,p,text){ const X=nfsAt(net,dv,p); if(X){ if(X.ok&&X.rw){ const isNew=R0(net,X.sdv,X.sp)==null; W0(net,X.sdv,X.sp,text); if(isNew&&!svOf(lxOf(X.sdv)).meta[X.sp]) nfsNewMeta(net,dv,X,"root",null,false); } return; } return W0.apply(this,arguments); };
  lxRm=function(net,dv,p){ const X=nfsAt(net,dv,p); if(X){ if(X.ok&&X.rw) Rm0(net,X.sdv,X.sp); return; } return Rm0.apply(this,arguments); };
  const C0=svCan; svCan=function(net,dv,user,p,need){ const X=nfsAt(net,dv,p); if(!X) return C0.apply(this,arguments); if(!X.ok) return false; if(need==="w"&&!X.rw) return false; return C0(net,X.sdv,nfsUserOn(net,dv,X,user),X.sp,need); };
  const N0=svNewMeta; svNewMeta=function(sh,p,mode){ const X=sh&&nfsAt(sh.net,sh.dv,p); if(!X) return N0.apply(this,arguments); if(X.ok&&X.rw) nfsNewMeta(sh.net,sh.dv,X,svEff(sh),mode,lxIsDir(sh.net,sh.dv,p)); };
  const M0=svMeta; svMeta=function(L,p,isDir){ const net=SV_NET, S=L&&L.sv; if(!net||!S||!S.mounts||!S.mounts.some(function(m){ return m.nfs; })) return M0.apply(this,arguments); const dv=nfsDvOfL(net,L), X=dv&&nfsAt(net,dv,p); if(!X||!X.ok) return M0.apply(this,arguments);
    const sL=lxOf(X.sdv), M=M0(sL,X.sp,isDir), su=svUser(sL,M.o), sg=svGroupOf(sL,M.g); return {o:su?nfsUidName(L,su.uid).replace(/^#/,""):M.o,g:sg?nfsGidName(L,sg.gid).replace(/^#/,""):M.g,m:M.m}; };
  const Lb0=svLabel; svLabel=function(L,p){ const net=SV_NET, S=L&&L.sv; if(net&&S&&S.mounts&&S.mounts.some(function(m){ return m.nfs; })){ const dv=nfsDvOfL(net,L), X=dv&&nfsAt(net,dv,p); if(X) return "nfs_t"; } return Lb0.apply(this,arguments); };
  const WR0=svWebRead; svWebRead=function(net,dv,user,dom,comm,fp,okTypes){ const L=lxOf(dv); if(dom==="httpd_t"&&svSeBool(L,"httpd_use_nfs")) okTypes=okTypes.concat(["nfs_t"]); return WR0.call(this,net,dv,user,dom,comm,fp,okTypes); };
})();
/* the owner of a file made over NFS: the user after squashing; a setgid directory passes its group on */
function nfsNewMeta(net,dv,X,user,mode,isDir){ const sL=lxOf(X.sdv), o=nfsUserOn(net,dv,X,user); let g=nfsGroupOn(net,dv,X,user);
  const par=svMeta(sL,lxParent(X.sp),true); if(par&&par.m&&par.m.length===4&&(parseInt(par.m[0],8)&2)) g=par.g;
  svSetMeta(sL,X.sp,{o:o.replace(/^#/,""),g:g.replace(/^#/,""),m:mode||(isDir?"755":"644")}); }

/* mount -t nfs / fstab nfs lines */
function nfsMount(net,dv,spec,mp,type,opts){ const L=lxOf(dv), S=svOf(L), m=/^([^:\/]+):(\/.*)$/.exec(spec||"");
  if(!lxHas(L,"nfs-utils")) return "mount: "+mp+": bad option; for several filesystems (e.g. nfs, cifs) you might need a /sbin/mount.<type> helper program.";
  if(!m) return "mount.nfs: remote share not in 'host:dir' format";
  if(!lxIsDir(net,dv,mp)) return "mount.nfs: mount point "+mp+" does not exist";
  if(S.mounts.some(function(x){ return x.mp===mp; })) return "mount.nfs: "+mp+" is busy or already mounted";
  const ip=lxResolve(net,dv,m[1]); if(ip==null) return "mount.nfs: Failed to resolve server "+m[1]+": Name or service not known";
  net.recompute(); const f=net.flow(dv.id,ip,2049,true); if(!f.ok) return f.why==="refused"?"mount.nfs: Connection refused":f.why==="acl"?"mount.nfs: No route to host":"mount.nfs: Connection timed out";
  const sdv=net.dev(f.end); if(!sdv||!sdv.lx) return "mount.nfs: Protocol not supported"; const spath=m[2].replace(/\/+$/,"")||"/", A=nfsAccess(net,sdv,lxIp(dv),spath), pid=lxPid(sdv.id,"rpc.mountd");
  if(!A.C){ net.lxLog(sdv.id,"rpc.mountd","refused mount request from "+n2ip(lxIp(dv))+" for "+spath+" ("+(A.E?A.E.path:spath)+"): "+(A.why==="unmatched"?"unmatched host":"not exported"),{pid:pid,sev:4,unit:"nfs-mountd"}); return "mount.nfs: access denied by server while mounting "+spec; }
  net.lxLog(sdv.id,"rpc.mountd","authenticated mount request from "+n2ip(lxIp(dv))+":"+(700+(h32(dv.id+spath)%300))+" for "+spath+" ("+A.E.path+")",{pid:pid,unit:"nfs-mountd"});
  S.mounts.push({dev:m[1]+":"+spath,mp:mp,type:/^nfs(4)?$/.test(type||"")&&type==="nfs"?"nfs4":(type||"nfs4"),opts:opts||"defaults",nfs:{srv:sdv.id,host:m[1],ip:ip,spath:spath}}); NFS_CACHE={}; return null; }
(function(){ const m0=svMount; svMount=function(net,dv,spec,mp,type,opts){ if(/^nfs4?$/.test(type||"")||/^[^:\/]+:\//.test(spec||"")) return nfsMount(net,dv,spec,mp,type||"nfs",opts); if(/^cifs$/.test(type||"")||/^\/\/[^\/]+\//.test(spec||"")) return smbCifsMount(net,dv,spec,mp,opts); return m0.apply(this,arguments); };
  /* reboot: network file systems are not "local file systems" — a server that is down does not stop the boot */
  const b0=lxBootState; lxBootState=function(L){ const r=b0.apply(this,arguments); try{ const S=svOf(L); S.bootErr=(S.bootErr||[]).filter(function(e){ return !(/^(nfs4?|cifs)$/.test(e.type)||/^[^:\/]+:\//.test(e.spec)||/^\/\//.test(e.spec)); }); S.netPend=svFstab(L).filter(function(e){ return /^(nfs4?|cifs)$/.test(e.type); }); }catch(e){} return r; };
  const rl0=Net.prototype.reloadDev; Net.prototype.reloadDev=function(d){ const r=rl0.apply(this,arguments); try{ const dv=this.dev(d); if(dv&&dv.lx&&!dv.off){ const S=svOf(lxOf(dv)), P=S.netPend||[]; S.netPend=[]; const self=this; SV_NET=this;
        P.forEach(function(e){ const er=svMount(self,dv,e.spec,e.mp,e.type,e.opts); if(er) self.lxLog(d,/cifs/.test(e.type)?"kernel":"mount",er+" ("+e.mp+")",{sev:3,unit:"remote-fs.target"}); }); } }catch(e){} return r; };
  const um0=LX_CMDS.umount; lxCmd("umount",function(sh,a,io){ const x=a.filter(function(z){ return !/^-/.test(z); })[0]; if(x){ const p=sh.path(x), S=svOf(sh.L), M=S.mounts.filter(function(m){ return (m.nfs||m.cifs)&&(m.mp===p||m.dev===x); })[0];
      if(M){ if(sh.cwd===M.mp||sh.cwd.indexOf(M.mp+"/")===0){ io.err("umount.nfs4: "+M.mp+": device is busy"); return 32; } S.mounts=S.mounts.filter(function(m){ return m!==M; }); NFS_CACHE={}; return 0; } } return um0(sh,a,io); });
  const mt0=LX_CMDS.mount; lxCmd("mount",function(sh,a,io){ const o=lxOpts(a,["t","o"]); if(!o._.length&&!o.a){ const S=svOf(sh.L), keep=S.mounts, net=S.mounts.filter(function(m){ return m.nfs||m.cifs; }); S.mounts=keep.filter(function(m){ return !m.nfs&&!m.cifs; });
      const buf=[]; let r; try{ r=mt0(sh,a,{out:function(x){ (Array.isArray(x)?x:[x]).forEach(function(l){ buf.push(l); }); },err:io.err,stdin:io.stdin}); } finally { S.mounts=keep; }
      if(o.t&&o.t!==true) buf.length=0; net.forEach(function(m){ if(o.t&&o.t!==true&&o.t!==m.type) return; buf.push(m.nfs?m.dev+" on "+m.mp+" type "+m.type+" ("+(nfsAt(sh.net,sh.dv,m.mp).rw?"rw":"ro")+",relatime,vers=4.2,rsize=262144,wsize=262144,namlen=255,hard,proto=tcp,timeo=600,retrans=2,sec=sys,clientaddr="+n2ip(lxIp(sh.dv))+",local_lock=none,addr="+n2ip(m.nfs.ip)+")":m.dev+" on "+m.mp+" type cifs (rw,relatime,vers=3.1.1,cache=strict,username="+m.cifs.user+",uid=0,noforceuid,gid=0,noforcegid,addr="+n2ip(m.cifs.ip)+",file_mode=0755,dir_mode=0755,soft,nounix,serverino,mapposix,rsize=4194304,wsize=4194304,bsize=1048576,echo_interval=60,actimeo=1,closetimeo=1)"); });
      io.out(buf); return r; } return mt0(sh,a,io); });
  const df0=LX_CMDS.df; lxCmd("df",function(sh,a,io){ const S=svOf(sh.L), keep=S.mounts, net=keep.filter(function(m){ return m.nfs||m.cifs; }); if(!net.length) return df0(sh,a,io); const o=lxOpts(a); S.mounts=keep.filter(function(m){ return !m.nfs&&!m.cifs; });
    const buf=[]; let r; try{ r=df0(sh,a.filter(function(x){ return x[0]==="-"; }),{out:function(x){ (Array.isArray(x)?x:[x]).forEach(function(l){ buf.push(l); }); },err:io.err}); } finally { S.mounts=keep; }
    const rows=buf.slice(1).map(function(l){ const t=l.trim().split(/\s+/); return o.T?t:[t[0],""].concat(t.slice(1)); });
    net.forEach(function(m){ const ok=m.nfs?nfsAt(sh.net,sh.dv,m.mp).ok:true; if(!ok) return; const sz=m.nfs?svNfsSize(sh.net,m):"50G"; rows.splice(rows.length-1,0,[m.dev,m.type,sz,"1.2G",svNfsAvail(sz),"3%",m.mp]); });
    const want=o._[0]?sh.path(o._[0]):null; let R=rows; if(want){ let best=null; rows.forEach(function(r){ const mp=r[6]; if(mp&&mp[0]==="/"&&(want===mp||want.indexOf(mp==="/"?"/":mp+"/")===0)&&(!best||mp.length>best[6].length)) best=r; }); R=best?[best]:[]; }
    const w=Math.max.apply(null,R.map(function(r){ return r[0].length; }).concat([10]));
    io.out([padR("Filesystem",w)+(o.T?" Type    ":"")+"  Size  Used Avail Use% Mounted on"].concat(R.map(function(r){ return padR(r[0],w)+(o.T?" "+padR(r[1],8):"")+padL(r[2],6)+padL(r[3],6)+padL(r[4],6)+padL(r[5],5)+" "+r[6]; }))); return r; });
})();
function svNfsSize(net,m){ const sdv=net.dev(m.nfs.srv); if(!sdv) return "17G"; const sS=svOf(lxOf(sdv)); let best=null; sS.mounts.forEach(function(x){ if(!x.nfs&&(m.nfs.spath===x.mp||m.nfs.spath.indexOf(x.mp+"/")===0)&&(!best||x.mp.length>best.mp.length)) best=x; }); if(!best) return "17G"; const F=sS.fsys[best.dev]; return F?svDf(F.g*0.997):"17G"; }
function svNfsAvail(sz){ const m=/^([\d.]+)([GMK])$/.exec(sz); if(!m) return sz; const v=Math.max(0,parseFloat(m[1])-1.2); return (v>=10?Math.round(v):v.toFixed(1))+m[2]; }

/* commands that change the tree work on the server's side (with the squashed user) */
function nfsProxySh(sh,X){ const net=sh.net, su=nfsUserOn(net,sh.dv,X,svEff(sh)), p2=Object.create(sh); Object.defineProperty(p2,"dv",{value:X.sdv,writable:true,configurable:true}); Object.defineProperty(p2,"id",{value:X.sdv.id,writable:true,configurable:true}); Object.defineProperty(p2,"L",{value:lxOf(X.sdv)});
  p2.su=[]; p2._priv=0; p2.svUser=su==="root"?undefined:su.replace(/^#/,""); const base=X.m.mp, sp=X.m.nfs.spath.replace(/\/$/,"");
  p2.path=function(x){ const p=sh.path(x); return p===base||p.indexOf(base+"/")===0?(sp+p.slice(base.length))||"/":p; }; p2.cwd=sh.cwd===base||sh.cwd.indexOf(base+"/")===0?(sp+sh.cwd.slice(base.length))||"/":sh.cwd; return p2; }
function nfsWrapCmd(names,ro){ names.split(" ").forEach(function(nm){ const c0=LX_CMDS[nm]; if(!c0) return; lxCmd(nm,function(sh,a,io,n){ const vals=nm==="chmod"||nm==="chown"||nm==="chgrp"?1:0, ops=[], pos=[]; let seen=0;
    a.forEach(function(x,i){ if(/^-/.test(x)||(nm==="mkdir"&&a[i-1]==="-m")) return; if(seen++<vals) return; pos.push(i); });
    let X0=null; const nfsIdx=pos.filter(function(i){ const X=nfsAt(sh.net,sh.dv,sh.path(a[i])); if(X){ X0=X0||X; return true; } return false; });
    if(!nfsIdx.length) return c0.apply(this,arguments);
    if(!X0.ok){ io.err(nm+": cannot access '"+a[nfsIdx[0]]+"': Stale file handle"); return 1; }
    if(ro&&!X0.rw){ io.err(nm+": "+({mkdir:"cannot create directory ‘",touch:"cannot touch '",rm:"cannot remove '",rmdir:"failed to remove '",chmod:"changing permissions of '",chown:"changing ownership of '",chgrp:"changing group of '"}[nm]||"'")+a[nfsIdx[0]]+(nm==="mkdir"?"’":"'")+": Read-only file system"); return 1; }
    const P=nfsProxySh(sh,X0); if((nm==="chown"||nm==="chgrp")&&svEff(P)!=="root"){ io.err(nm+": changing "+(nm==="chown"?"ownership":"group")+" of '"+a[nfsIdx[0]]+"': Operation not permitted"); return 1; }
    if((nm==="chmod")&&svEff(P)!=="root"){ const M=svMeta(P.L,P.path(a[nfsIdx[0]]),lxIsDir(P.net,P.dv,P.path(a[nfsIdx[0]]))); if(M.o!==svEff(P)){ io.err("chmod: changing permissions of '"+a[nfsIdx[0]]+"': Operation not permitted"); return 1; } }
    if(nm!=="ls"&&nm!=="ll"&&nm!=="stat"&&nm!=="cat"&&svEff(P)!=="root"){ const t=P.path(a[nfsIdx[nfsIdx.length-1]]), par=lxParent(t);
      if(/^(mkdir|touch|rm|rmdir)$/.test(nm)&&!svCan(P.net,P.dv,svEff(P),par,"w")&&!(nm==="touch"&&lxExists(P.net,P.dv,t))){ io.err(nm+": "+({mkdir:"cannot create directory ‘",touch:"cannot touch '",rm:"cannot remove '",rmdir:"failed to remove '"}[nm])+a[nfsIdx[nfsIdx.length-1]]+(nm==="mkdir"?"’":"'")+": Permission denied"); return 1; } }
    const r=c0.call(this,P,a,io,n); NFS_CACHE={}; return r; }); }); }
nfsWrapCmd("mkdir rmdir rm touch chmod chown chgrp",true);

/* exportfs */
lxCmd("exportfs",function(sh,a,io){ if(!sh.need("nfs-utils","exportfs",io)) return 127; const o=lxOpts(a,["o"]), net=sh.net, dv=sh.dv, L=sh.L;
  if(svEff(sh)!=="root"){ io.err("exportfs: could not open /var/lib/nfs/etab for locking: errno 13 (Permission denied)"); return 1; }
  const up=lxUp(dv,"nfs-server"), R=L.run["nfs-server"];
  if(o.r||o.a){ const A=nfsApply(net,dv,lxConfFiles(L,LX_SVC["nfs-server"].conf)); A.msgs.forEach(function(m){ io.err(m); }); if(up){ R.exp=A.list; R.conf=lxConfFiles(L,LX_SVC["nfs-server"].conf); } NFS_CACHE={};
    if(!up&&!o.v) io.err(""); if(o.v) A.list.forEach(function(E){ E.clients.forEach(function(c){ io.out("exporting "+c.host+":"+E.path); }); }); return A.bad?1:0; }
  if(o.u){ const t=o._[0]||""; const m=/^([^:]*):(\/.*)$/.exec(t); if(!m){ io.err("exportfs: Invalid unexporting option: "+t); return 1; } if(up&&R.exp){ R.exp=R.exp.map(function(E){ if(E.path!==m[2].replace(/\/+$/,"")) return E; return Object.assign({},E,{clients:E.clients.filter(function(c){ return c.host!==m[1]; })}); }).filter(function(E){ return E.clients.length; }); } NFS_CACHE={}; return 0; }
  if(o._.length){ const m=/^([^:]*):(\/.*)$/.exec(o._[0]); if(!m){ io.err("exportfs: Invalid exporting option: "+o._[0]); return 1; } if(!lxIsDir(net,dv,m[2])){ io.err("exportfs: Failed to stat "+m[2]+": No such file or directory"); return 1; }
    const opt=nfsOpts(o.o&&o.o!==true?o.o:"ro"); if(opt.bad.length){ io.err("exportfs: unknown keyword \""+opt.bad[0]+"\""); return 1; } if(up){ R.exp=nfsRun(net,dv).slice(); R.exp.push({path:m[2].replace(/\/+$/,"")||"/",clients:[{host:m[1]||"*",o:opt}],temp:true}); } NFS_CACHE={}; return 0; }
  const X=up?nfsRun(net,dv):[], rows=[]; X.forEach(function(E){ E.clients.forEach(function(c){ rows.push([E.path,c.host+(o.v||o.s?"("+nfsOptStr(c.o)+")":"")]); }); });
  if(o.s){ io.out(rows.map(function(r){ return r[0]+"  "+r[1]; })); return 0; }
  io.out(rows.map(function(r){ return r[0].length<16?padR(r[0],16)+"\t"+r[1]:r[0]+"\n\t\t"+r[1]; }).join("\n").split("\n").filter(function(x){ return x!==""||rows.length; })); return 0; });
/* showmount -e: rpcbind (111) and mountd (20048) on the server must be reachable */
lxCmd("showmount",function(sh,a,io){ if(!sh.need("nfs-utils","showmount",io)) return 127; const o=lxOpts(a), net=sh.net, host=o._[0]||sh.L.host;
  if(!o.e&&!o.a&&!o.d&&!o.exports){ io.err("（シミュレーター：showmount -e サーバー で公開一覧を見ます）"); }
  const ip=lxResolve(net,sh.dv,host)!=null?lxResolve(net,sh.dv,host):(host===sh.L.host||host==="localhost"?lxIp(sh.dv):null); if(ip==null){ io.err("clnt_create: RPC: Unknown host"); return 1; }
  net.recompute(); const f=ip===lxIp(sh.dv)?{ok:lxUp(sh.dv,"nfs-server"),why:"refused",end:sh.dv.id}:net.flow(sh.dv.id,ip,111,true);
  return lxSleep(sh,f.ok||f.why==="refused"?150:1500).then(function(){
    if(!f.ok){ io.err(f.why==="refused"?"clnt_create: RPC: Program not registered":f.why==="acl"?"clnt_create: RPC: Port mapper failure - Unable to receive: errno 113 (No route to host)":"clnt_create: RPC: Timed out"); return 1; }
    const sdv=net.dev(f.end); if(!sdv||!sdv.lx||!lxUp(sdv,"nfs-server")){ io.err("clnt_create: RPC: Program not registered"); return 1; }
    if(ip!==lxIp(sh.dv)){ const g=net.flow(sh.dv.id,ip,20048,true); if(!g.ok){ io.err(g.why==="acl"?"rpc mount export: RPC: Unable to receive; errno = No route to host":"rpc mount export: RPC: Timed out"); return 1; } }
    if(o.a){ io.out("All mount points on "+host+":"); return 0; }
    const X=nfsRun(net,sdv)||[], w=Math.max.apply(null,[16].concat(X.map(function(E){ return E.path.length+1; })));
    io.out(["Export list for "+host+":"].concat(X.map(function(E){ return padR(E.path,w)+E.clients.map(function(c){ return c.host; }).join(","); }))); return 0; }); });
lxCmd("nfsstat",function(sh,a,io){ if(!sh.need("nfs-utils","nfsstat",io)) return 127; const o=lxOpts(a); if(o.m){ const M=nfsMounts(sh.L); io.out(M.length?M.map(function(m){ return m.mp+" from "+m.dev+"\n Flags:\t"+(nfsAt(sh.net,sh.dv,m.mp).rw?"rw":"ro")+",relatime,vers=4.2,rsize=262144,wsize=262144,namlen=255,hard,proto=tcp,timeo=600,retrans=2,sec=sys,clientaddr="+n2ip(lxIp(sh.dv))+",local_lock=none,addr="+n2ip(m.nfs.ip)+"\n"; }):[]); return 0; }
  io.out(["Server rpc stats:","calls      badcalls   badfmt     badauth    badclnt","0          0          0          0          0"]); return 0; });
/* nfs-server start: the export table is read at start (and by exportfs -r), not when /etc/exports is saved */
(function(){ const s0=Net.prototype.lxStart; Net.prototype.lxStart=function(d,svc,quiet){ const r=s0.apply(this,arguments); try{ const dv=this.dev(d);
    if(svc==="nfs-server"&&r&&r.ok&&!r.already){ const L=lxOf(dv), R=L.run["nfs-server"]; SV_NET=this; const A=nfsApply(this,dv,R.conf||lxConfFiles(L,LX_SVC["nfs-server"].conf)); R.exp=A.list; const self=this; A.msgs.forEach(function(m){ self.lxLog(d,"exportfs",m.replace(/^exportfs: /,""),{unit:"nfs-server",sev:4}); });
      if(lxHas(L,"rpcbind")&&!lxUp(dv,"rpcbind")) s0.call(this,d,"rpcbind",true); this.lxLog(d,"systemd","Started NFS server and services.",{unit:"nfs-server"}); }
    NFS_CACHE={}; }catch(e){} return r; }; })();

/* ---------- Samba: smb.conf ---------- */
var SMB_SYN={writeable:"writable","write ok":"writable",browsable:"browseable","create mode":"create mask","directory mode":"directory mask",public:"guest ok","allow hosts":"hosts allow","deny hosts":"hosts deny","only guest":"guest only","force create mode":"force create mode"};
var SMB_KNOWN=/^(workgroup|server string|netbios name|netbios aliases|security|passdb backend|printing|printcap name|load printers|cups options|map to guest|guest account|log file|max log size|log level|hosts allow|hosts deny|interfaces|bind interfaces only|server min protocol|server max protocol|client min protocol|client max protocol|realm|idmap config .*|winbind .*|template shell|template homedir|kerberos method|dedicated keytab file|include|unix password sync|encrypt passwords|smb encrypt|server signing|disable netbios|smb ports|dns proxy|comment|path|browseable|read only|writable|guest ok|guest only|valid users|invalid users|read list|write list|admin users|create mask|directory mask|force create mode|force directory mode|force user|force group|inherit permissions|inherit acls|inherit owner|hide unreadable|hide dot files|veto files|printable|vfs objects|access based share enum|store dos attributes|ea support|map acl inherit|nt acl support|follow symlinks|wide links|oplocks|strict locking|available|max connections|case sensitive|preserve case|short preserve case|username map|obey pam restrictions|pam password change|passwd program|socket options|usershare .*|server role|map archive|map hidden|map system|map readonly|dos charset|unix charset|load printers|show add printer wizard|disable spoolss|fruit:.*|recycle:.*|full_audit:.*|acl_xattr:.*|server services|server multi channel support|deadtime|max protocol|min protocol)$/;
function smbKey(k){ k=String(k).toLowerCase().replace(/\s+/g," ").trim(); return SMB_SYN[k]||k; }
function smbParse(text){ const C={global:{},shares:{},order:[],unknown:[],err:null}; let cur=C.global;
  String(text||"").replace(/\\\n/g," ").split("\n").forEach(function(raw,i){ const l=raw.replace(/^\s*[#;].*$/,"").trim(); if(!l||C.err) return;
    if(l[0]==="["){ const m=/^\[([^\]]+)\]$/.exec(l); if(!m){ C.err="Error loading services. (line "+(i+1)+": "+l+")"; return; } const nm=m[1].trim(); if(nm.toLowerCase()==="global"){ cur=C.global; return; } const k=nm.toLowerCase(); if(!C.shares[k]){ C.shares[k]={name:nm,p:{}}; C.order.push(k); } cur=C.shares[k].p; return; }
    const e=l.indexOf("="); if(e<0){ C.unknown.push(l); return; } const k=smbKey(l.slice(0,e)), v=l.slice(e+1).trim(); if(!SMB_KNOWN.test(k)){ C.unknown.push(l.slice(0,e).trim()); return; }
    if(k==="read only"){ cur.writable=/^(yes|true|1)$/i.test(v)?"no":"yes"; } cur[k==="read only"?"read only":k]=v; if(k==="writable") cur["read only"]=/^(yes|true|1)$/i.test(v)?"no":"yes"; });
  return C; }
function smbBool(v,def){ if(v==null) return def; return /^(yes|true|1|on)$/i.test(String(v)); }
function smbRun(dv){ if(!lxUp(dv,"smb")) return null; const L=lxOf(dv), R=L.run.smb; if(!R.cfg){ R.cfg=smbParse((R.conf||{})["/etc/samba/smb.conf"]!=null?R.conf["/etc/samba/smb.conf"]:L.fs["/etc/samba/smb.conf"]); } return R.cfg; }
(function(){ const c0=lxCheckConf; lxCheckConf=function(dv,svc,files){ if(svc==="smb"||svc==="nmb"){ const C=smbParse(files["/etc/samba/smb.conf"]); if(files["/etc/samba/smb.conf"]==null) return "Can't load /etc/samba/smb.conf - run testparm to debug it"; if(C.err) return "Can't load /etc/samba/smb.conf - run testparm to debug it"; return null; } return c0.apply(this,arguments); }; })();
function smbPw(L){ if(!L.smbpw) L.smbpw={}; return L.smbpw; }
function smbList(v){ return String(v||"").split(/[\s,]+/).filter(Boolean); }
function smbInList(L,user,v){ return smbList(v).some(function(x){ x=x.replace(/^["']|["']$/g,""); if(/^[@+&]/.test(x)){ return svGroupsOf(L,user).indexOf(x.replace(/^[@+&]+/,""))>=0; } return x.toLowerCase()===String(user).toLowerCase(); }); }
function smbHostOk(list,ip){ const L=smbList(list); if(!L.length) return null; return L.some(function(h){ if(/^ALL$/i.test(h)) return true; if(/\.$/.test(h)) return n2ip(ip).indexOf(h)===0; if(/^\d+\.\d+\.\d+\.\d+\/\d+$/.test(h)) return nfsHostMatch(null,null,h,ip); return ip2n(h)===ip||(h==="127."&&n2ip(ip).indexOf("127.")===0); }); }
/* SELinux: what smbd may do under this label */
function smbSe(net,dv,lp,write,quiet){ const L=lxOf(dv), t=svLabel(L,lp); let ok=t==="samba_share_t"||t==="public_content_rw_t"||(!write&&t==="public_content_t");
  if(!ok&&svSeBool(L,write?"samba_export_all_rw":"samba_export_all_ro")) ok=true; if(!ok&&!write&&svSeBool(L,"samba_export_all_rw")) ok=true;
  if(!ok&&/^\/home\//.test(lp)&&svSeBool(L,"samba_enable_home_dirs")) ok=true; if(ok||svSeMode(L)==="disabled") return true;
  if(quiet) return svSeMode(L)==="permissive"; return svSeAllow(net,dv.id,false,{perm:write?"write":lxIsDir(net,dv,lp)?"read":"read",comm:"smbd",exe:"/usr/sbin/smbd",name:lxBase(lp)||"/",s:"smbd_t",t:svCtx(L,lp),cls:lxIsDir(net,dv,lp)?"dir":"file"}); }
/* the share as one user sees it (null user = IPC$ / list only) */
function smbShare(C,L,name,user){ const k=String(name).toLowerCase(); if(k==="ipc$") return {name:"IPC$",ipc:true,p:{}};
  let S=C.shares[k]; if(!S&&C.shares.homes&&user&&k===String(user).toLowerCase()&&svUser(L,user)) S={name:user,p:Object.assign({},C.shares.homes.p,{path:svHomeOf(L,user),"valid users":user}),homes:true};
  return S||null; }
function smbAuth(net,sdv,cip,user,pw,shareName){ const C=smbRun(sdv), L=lxOf(sdv); if(!C) return {code:"CONNECTION_REFUSED"}; const G=C.global, R=L.run.smb;
  const ha=smbHostOk(G["hosts allow"],cip), hd=smbHostOk(G["hosts deny"],cip); if(ha===false||(hd&&ha!==true)) return {code:"ACCESS_DENIED",log:"Denied connection from "+n2ip(cip)};
  let guest=false; const U=user?smbPw(L)[user]:null;
  if(!U||!svUser(L,user)){ if(/^bad user$/i.test(G["map to guest"]||"")&&!U){ guest=true; } else return {code:"LOGON_FAILURE",log:"Auth: [SMB2,(null)] user ["+(G.workgroup||"SAMBA").toUpperCase()+"]\\["+user+"] at ["+lxDateCmd(L,Date.now())+"] with [NTLMv2] status [NT_STATUS_NO_SUCH_USER] workstation [] remote host [ipv4:"+n2ip(cip)+":"+(49152+(h32(user+cip)%9000))+"]"}; }
  else if(U.pw!==pw) return {code:"LOGON_FAILURE",log:"Auth: [SMB2,(null)] user ["+(G.workgroup||"SAMBA").toUpperCase()+"]\\["+user+"] at ["+lxDateCmd(L,Date.now())+"] with [NTLMv2] status [NT_STATUS_WRONG_PASSWORD] workstation [] remote host [ipv4:"+n2ip(cip)+":"+(49152+(h32(user+cip)%9000))+"]"};
  else if(U.dis) return {code:"ACCOUNT_DISABLED"};
  const luser=guest?(G["guest account"]||"nobody"):user; if(!shareName) return {ok:true,luser:luser,guest:guest};
  const S=smbShare(C,L,shareName,user); if(!S||(S.p.available&&!smbBool(S.p.available,true))) return {code:"BAD_NETWORK_NAME",log:"make_connection_snum: couldn't find service "+shareName};
  if(S.ipc) return {ok:true,luser:luser,share:S,rw:false,ipc:true};
  const P=S.p; if(guest&&!smbBool(P["guest ok"],false)) return {code:"ACCESS_DENIED"};
  const sa=smbHostOk(P["hosts allow"],cip); if(sa===false) return {code:"ACCESS_DENIED"};
  if(P["invalid users"]&&smbInList(L,luser,P["invalid users"])) return {code:"ACCESS_DENIED",log:"user '"+luser+"' (from session setup) not permitted to access this share ("+S.name+")"};
  if(P["valid users"]&&!/%S/.test(P["valid users"])&&!smbInList(L,luser,P["valid users"])) return {code:"ACCESS_DENIED",log:"user '"+luser+"' (from session setup) not permitted to access this share ("+S.name+")"};
  const path=(P.path||"").replace(/\/+$/,"")||(S.homes?svHomeOf(L,user):""); if(!path||!lxIsDir(net,sdv,path)) return {code:"BAD_NETWORK_NAME",log:"make_connection_snum: canonicalize_connect_path failed for service "+S.name+", path "+(P.path||"")};
  if(!smbSe(net,sdv,path,false)) return {code:"BAD_NETWORK_NAME",log:"make_connection_snum: canonicalize_connect_path failed for service "+S.name+", path "+path};
  const eu=P["force user"]||luser; if(!svReach(net,sdv,eu,path+"/x")||!svCan(net,sdv,eu,path,"x")) return {code:"ACCESS_DENIED",log:"make_connection_snum: '"+path+"' does not exist or permission denied when connecting to ["+S.name+"] Error was Permission denied"};
  let rw=!smbBool(P["read only"],true); if(P["write list"]&&smbInList(L,luser,P["write list"])) rw=true; if(P["read list"]&&smbInList(L,luser,P["read list"])) rw=false;
  return {ok:true,luser:eu,user:luser,share:S,path:path,rw:rw,P:P,guest:guest}; }
function smbLog(net,sdv,msg,sev){ net.lxLog(sdv.id,"smbd",msg,{unit:"smb",sev:sev==null?6:sev,pid:lxPid(sdv.id,"smbd")}); const rt=lxRt(net,sdv.id), f=rt.files["/var/log/samba/log.smbd"]=rt.files["/var/log/samba/log.smbd"]||[]; f.push("["+lxDateCmd(lxOf(sdv),Date.now())+",  0] ../../source3/smbd/smb2_service.c:  "+msg); if(f.length>200) f.shift(); }
function smbSess(net,sdv,cip,A,shareName){ const R=lxOf(sdv).run.smb; if(!R) return; R.sess=R.sess||[]; let s=R.sess.filter(function(x){ return x.ip===cip&&x.user===(A.user||A.luser); })[0];
  if(!s){ s={ip:cip,user:A.user||A.luser,pid:20000+(h32(cip+String(A.luser))%9000),t:Date.now(),shares:[]}; R.sess.push(s); } if(shareName&&!/^ipc\$$/i.test(shareName)&&s.shares.indexOf(A.share.name)<0) s.shares.push(A.share.name); s.ts=s.ts||{}; if(shareName) s.ts[A.share.name]=s.ts[A.share.name]||Date.now(); }
/* a new file or directory made through Samba: owner, group and mode from the share */
function smbNewMeta(net,sdv,A,lp,isDir){ const L=lxOf(sdv), P=A.P||{}, U=svUser(L,A.luser); let g=P["force group"]?P["force group"].replace(/^[+@]/,""):U?svGidName(L,U.gid):"nobody";
  const par=svMeta(L,lxParent(lp),true); if(par&&par.m&&par.m.length===4&&(parseInt(par.m[0],8)&2)) g=par.g;
  let m=isDir?parseInt(P["directory mask"]||"0755",8)&0o777:parseInt(P["create mask"]||"0744",8)&0o666; if(isDir&&par&&par.m&&par.m.length===4&&(parseInt(par.m[0],8)&2)) m|=0o2000;
  if(isDir&&P["force directory mode"]) m|=parseInt(P["force directory mode"],8); if(!isDir&&P["force create mode"]) m|=parseInt(P["force create mode"],8);
  svSetMeta(L,lp,{o:A.luser,g:g,m:(m>0o777?m.toString(8).padStart(4,"0"):m.toString(8))}); }
function smbCan(net,sdv,A,lp,need){ const isDir=lxIsDir(net,sdv,lp); if(need==="w"&&!A.rw) return false; if(!smbSe(net,sdv,lp,need==="w",true)) return false; if(!svReach(net,sdv,A.luser,lp)) return false; return svCan(net,sdv,A.luser,lp,need); }
function smbMkdir(net,sdv,A,lp){ const L=lxOf(sdv); L.dirs=L.dirs||[]; if(L.dirs.indexOf(lp)<0) L.dirs.push(lp); smbNewMeta(net,sdv,A,lp,true); }
function smbRmTree(net,sdv,lp){ const L=lxOf(sdv), pre=lp+"/"; Object.keys(L.fs).forEach(function(f){ if(f===lp||f.indexOf(pre)===0) delete L.fs[f]; }); L.dirs=(L.dirs||[]).filter(function(d){ return d!==lp&&d.indexOf(pre)!==0; }); }

/* ---------- Windows clients: \\server\share on a Samba server ---------- */
var SMB_VIEWS={};
function smbWinView(net,sdv,A){ const key=sdv.id+"|"+A.share.name.toLowerCase()+"|"+A.luser+"|"+(A.rw?1:0); if(SMB_VIEWS[key]&&SMB_VIEWS[key].net===net){ SMB_VIEWS[key].A=A; return SMB_VIEWS[key].W; }
  const root="L:\\"+A.share.name, rk=root.toLowerCase(), host=lxOf(sdv).host.split(".")[0].toUpperCase(), V={net:net,A:A};
  const linOf=function(k){ k=String(k).toLowerCase().replace(/\\+$/,""); if(k!==rk&&k.indexOf(rk+"\\")!==0) return null; const parts=k.slice(rk.length).split("\\").filter(Boolean); let cur=V.A.path, disp=root;
    for(let i=0;i<parts.length;i++){ const kids=lxList(net,sdv,cur), hit=Object.keys(kids).filter(function(n){ return n.toLowerCase()===parts[i]; })[0]; if(!hit) return {lp:cur+"/"+parts[i],disp:disp+"\\"+parts[i],miss:true}; cur=cur+"/"+hit; disp=disp+"\\"+hit; } return {lp:cur,disp:disp}; };
  const rights=function(lp,isDir){ const a=V.A; let r=[]; if(!smbSe(net,sdv,lp,false,true)) return ""; if(smbCan(net,sdv,a,lp,"r")) r.push("R"); if(isDir?smbCan(net,sdv,a,lp,"x"):true) r.push("X");
    if(a.rw&&smbSe(net,sdv,lp,true,true)&&smbCan(net,sdv,a,lp,"w")) r.push("W"); if(a.rw&&smbCan(net,sdv,a,lxParent(lp),"w")) r.push("D"); return r.join(","); };
  const node=function(k){ const X=linOf(k); if(!X||X.miss) return undefined; const isDir=lxIsDir(net,sdv,X.lp); if(!isDir&&lxRead(net,sdv,X.lp)==null) return undefined; const M=svMeta(lxOf(sdv),X.lp,isDir), t=(lxRt(net,sdv.id).mt||{})[X.lp]||Date.now()-3600000;
    const n={p:X.disp,d:isDir,c:isDir?null:lxRead(net,sdv,X.lp),acl:[{who:"Everyone",r:rights(X.lp,isDir)||"S",oi:false,ci:false}],inh:false,own:host+"\\"+M.o,t:t,m:t};
    return new Proxy(n,{set:function(o,prop,val){ o[prop]=val; if(prop==="c"&&!o.d){ if(V.A.rw) lxWrite(net,sdv,X.lp,String(val)); } return true; }}); };
  const fsn=new Proxy({},{
    get:function(t,k){ if(typeof k!=="string") return undefined; return node(k); },
    has:function(t,k){ return typeof k==="string"&&node(k)!==undefined; },
    set:function(t,k,n){ if(typeof k!=="string"||!n) return true; const par=linOf(winFsParent(n.p)); if(!par||par.miss) return true; const lp=par.lp+"/"+winFsName(n.p);
      if(n.d) smbMkdir(net,sdv,V.A,lp); else { lxWrite(net,sdv,lp,n.c==null?"":String(n.c)); smbNewMeta(net,sdv,V.A,lp,false); } return true; },
    deleteProperty:function(t,k){ const X=linOf(k); if(!X||X.miss) return true; if(lxIsDir(net,sdv,X.lp)) smbRmTree(net,sdv,X.lp); else lxRm(net,sdv,X.lp); return true; },
    ownKeys:function(){ const out=[]; const walk=function(lp,disp,depth){ if(depth>8||out.length>600) return; const kids=lxList(net,sdv,lp); Object.keys(kids).sort().forEach(function(nm){ const d2=disp+"\\"+nm; out.push(d2.toLowerCase()); if(kids[nm]==="d") walk(lp+"/"+nm,d2,depth+1); }); };
      if(smbSe(net,sdv,V.A.path,false,true)) walk(V.A.path,root,0); return out; },
    getOwnPropertyDescriptor:function(t,k){ const v=typeof k==="string"?node(k):undefined; return v===undefined?undefined:{value:v,writable:true,enumerable:true,configurable:true}; }});
  const W={host:host,tz:"Tokyo Standard Time",disks:[],fsr:{},fsn:fsn,smbs:{},local:{},sambaView:true};
  SMB_VIEWS[key]={net:net,W:W,A:A}; Object.defineProperty(V,"A",{get:function(){ return SMB_VIEWS[key].A; },set:function(){}}); return W; }
function smbWinLive(c,h){ const M=winMaps(c.W,winUKey(c)); return Object.keys(M).some(function(k){ const u=/^\\\\([^\\]+)\\/.exec(M[k].unc); return u&&u[1].toLowerCase()===h; })||(c.W.smbc||[]).some(function(x){ return x.uk===winUKey(c)&&x.srv.toLowerCase()===h; }); }
WIN_NETERR[1219]="Multiple connections to a server or shared resource by the same user, using more than one user name, are not allowed. Disconnect all previous connections to the server or shared resource and try again.";
(function(){ const n0=winNetSmb; winNetSmb=function(c,sub,args){ const r=n0.apply(this,arguments); if(sub==="use"&&args.some(function(x){ return /^\/del(ete)?$/i.test(x); })){ const W=c.W; Object.keys(W.smbcred||{}).forEach(function(k){ const h=k.split("|").slice(1).join("|"); if(k.indexOf(winUKey(c)+"|")===0&&!smbWinLive(c,h)) delete W.smbcred[k]; }); } return r; }; })();
var SMB_WINERR={LOGON_FAILURE:1326,ACCOUNT_DISABLED:1331,BAD_NETWORK_NAME:67,ACCESS_DENIED:5,CONNECTION_REFUSED:53};
(function(){ const c0=winSmbConnect; winSmbConnect=function(c,host,shareName,cred){ const net=c.net, dv=c.dv, W=c.W, h=String(host).toLowerCase();
    if(h===W.host.toLowerCase()||h==="localhost"||h==="127.0.0.1"||h===String(dv.cfg.ip)) return c0.apply(this,arguments);
    const r=winResolve(net,dv,host,"A"); if(!r.ok||r.ip==null) return c0.apply(this,arguments); const ip=r.ip; const tdv=(function(){ const ds=net.data.devs; for(let i=0;i<ds.length;i++){ if(ds[i].lx&&lxIp(ds[i])===ip) return ds[i]; } return null; })();
    if(!tdv) return c0.apply(this,arguments);
    net.recompute(); const f=net.flow(dv.id,ip,445,true); if(!f.ok||f.end!==tdv.id) return {ok:false,code:53,why:"path"};
    const uk=winUKey(c); W.smbcred=W.smbcred||{}; const ck=uk+"|"+h; let cr=cred;
    if(cred&&W.smbcred[ck]&&String(W.smbcred[ck].user).toLowerCase()!==String(cred.user).toLowerCase()&&smbWinLive(c,h)) return {ok:false,code:1219,why:"multi"}; if(!cr) cr=W.smbcred[ck]||{user:c.sh.user,pw:(W.local&&W.local[c.sh.user]&&W.local[c.sh.user].pw)||W.pw};
    const user=String(cr.user||"").replace(/^[^\\]*\\/,"").replace(/@.*$/,""); const A=smbAuth(net,tdv,lxIp(dv),user,cr.pw,shareName);
    if(!A.ok){ if(A.log) smbLog(net,tdv,A.log,A.code==="LOGON_FAILURE"?4:5); return {ok:false,code:SMB_WINERR[A.code]||53,why:A.code}; }
    if(cred) W.smbcred[ck]={user:cred.user,pw:cred.pw}; smbSess(net,tdv,lxIp(dv),A,shareName);
    const T={user:lxOf(tdv).host.split(".")[0].toUpperCase()+"\\"+A.luser,sam:A.luser,names:["Everyone","NT AUTHORITY\\NETWORK","NT AUTHORITY\\Authenticated Users"],admin:false,at:Date.now(),samba:true};
    W.smbc=W.smbc||[]; const srvName=ip2n(h)!=null?host:String(host).split(".")[0].toUpperCase(); if(!A.ipc&&!W.smbc.some(function(x){ return x.srv.toLowerCase()===srvName.toLowerCase()&&x.share.toLowerCase()===A.share.name.toLowerCase()&&x.uk===uk; })) W.smbc.push({srv:srvName,share:A.share.name,user:T.user,uk:uk,t:Date.now()});
    if(A.ipc) return {ok:true,dv:tdv,W:null,share:{name:"IPC$",ipc:true,path:""},tok:T,sr:""};
    return {ok:true,dv:tdv,W:smbWinView(net,tdv,A),share:{name:A.share.name,path:"L:\\"+A.share.name,desc:A.P.comment||"",samba:true},tok:T,sr:A.rw?"rwadxc":"rx"}; };
  const s0=winSharesOf; winSharesOf=function(dv){ if(dv&&dv.lx){ const C=smbRun(dv); if(!C) return []; return C.order.map(function(k){ return C.shares[k]; }).filter(function(S){ return smbBool(S.p.browseable,true)&&!smbBool(S.p.printable,false)&&!/\$$/.test(S.name); }).map(function(S){ return {name:S.name,path:"L:\\"+S.name,desc:S.p.comment||"",acc:[]}; }); } return s0.apply(this,arguments); };
})();

/* ---------- Samba: commands on the server ---------- */
function smbDump(C,all){ const out=["# Global parameters","[global]"]; Object.keys(C.global).forEach(function(k){ out.push("\t"+k+" = "+(k==="security"?String(C.global[k]).toUpperCase():C.global[k])); });
  C.order.forEach(function(k){ const S=C.shares[k]; out.push("","","["+S.name+"]"); Object.keys(S.p).forEach(function(x){ if(x==="writable") return; let v=S.p[x]; if(x==="read only"){ if(/^(yes|true|1)$/i.test(v)) return; v="No"; } else if(/^(yes|true|1)$/i.test(v)) v="Yes"; else if(/^(no|false|0)$/i.test(v)) v="No"; out.push("\t"+x+" = "+v); }); });
  return out; }
lxCmd("testparm",function(sh,a,io){ if(!sh.need("samba-common-tools","testparm",io)&&!lxHas(sh.L,"samba")) return 127; const o=lxOpts(a), f=o._[0]||"/etc/samba/smb.conf", t=lxRead(sh.net,sh.dv,sh.path(f));
  io.err("Load smb config files from "+f); if(t==null){ io.err("Error loading services."); return 1; } const C=smbParse(t);
  C.unknown.forEach(function(k){ io.err("Unknown parameter encountered: \""+k+"\""); io.err("Ignoring unknown parameter \""+k+"\""); }); if(C.err){ io.err(C.err.replace(/^Error loading services\. /,"")); io.err("Error loading services."); return 1; }
  io.err("Loaded services file OK."); io.err("Weak crypto is allowed by GnuTLS (e.g. NTLM as a compatibility fallback)"); io.err("");
  io.err("Server role: "+(/^ads$/i.test(C.global.security||"")?"ROLE_DOMAIN_MEMBER":"ROLE_STANDALONE")); io.err(""); if(!o.s) io.err("Press enter to see a dump of your service definitions"); io.out(smbDump(C)); return 0; });
lxCmd("smbpasswd",function(sh,a,io){ if(!lxHas(sh.L,"samba")&&!lxHas(sh.L,"samba-common-tools")){ sh.need("samba-common-tools","smbpasswd",io); return 127; } const o=lxOpts(a), L=sh.L, P=smbPw(L), u=o._[0];
  if(svEff(sh)!=="root"&&(o.a||o.x||o.d||o.e)){ io.err("You must be root to use this option."); return 1; }
  if(!u){ io.err("（シミュレーター：smbpasswd -a ユーザー で Samba のパスワードを登録します）"); return 1; }
  if(o.x){ if(!P[u]){ io.err("Failed to find entry for user "+u+"."); return 1; } delete P[u]; io.out("Deleted user "+u+"."); return 0; }
  if(o.d||o.e){ if(!P[u]){ io.err("Failed to find entry for user "+u+"."); return 1; } P[u].dis=!!o.d; io.out((o.d?"Disabled":"Enabled")+" user "+u+"."); return 0; }
  if(!P[u]&&!o.a){ io.err("Failed to find entry for user "+u+"."); return 1; }
  if(!svUser(L,u)||u==="root"&&false){ io.err("Failed to add entry for user "+u+"."); return 1; }
  const set=function(p1,p2){ if(p1!==p2){ sh.print("Mismatch - password unchanged."); sh.print("Unable to get new password."); return 1; } const was=!!P[u]; P[u]=Object.assign(P[u]||{rid:1000+Object.keys(P).length},{pw:p1,dis:false,t:Date.now()}); if(!was) sh.print("Added user "+u+"."); return 0; };
  if(o.s){ const ls=lxText(io.stdin||""); return set(ls[0]||"",ls[1]==null?ls[0]||"":ls[1]); }
  sh.ask("New SMB password:",function(p1){ sh.ask("Retype new SMB password:",function(p2){ set(p1,p2); },true); },true); return 0; });
lxCmd("pdbedit",function(sh,a,io){ if(!lxHas(sh.L,"samba-common-tools")&&!lxHas(sh.L,"samba")){ sh.need("samba-common-tools","pdbedit",io); return 127; } const o=lxOpts(a,["u","x"]), L=sh.L, P=smbPw(L);
  if(o.x&&o.x!==true||(o.x&&o._[0])){ const u=o.x!==true?o.x:o._[0]; if(!P[u]){ io.err("Username not found!"); return 1; } delete P[u]; return 0; }
  if(o.L||o.list){ const us=Object.keys(P).sort(); if(o.v||o.verbose){ us.filter(function(u){ return !o._[0]||o._[0]===u; }).forEach(function(u,i){ const U=svUser(L,u)||{uid:0,comment:""};
        io.out((i?["---------------"]:[]).concat(["Unix username:        "+u,"NT username:          ","Account Flags:        ["+(P[u].dis?"DU":"U ")+"         ]","User SID:             S-1-5-21-"+(h32(L.host)%900000000+100000000)+"-"+(h32(L.host+"b")%900000000+100000000)+"-"+(h32(L.host+"c")%900000000+100000000)+"-"+(P[u].rid||1000),"Primary Group SID:    S-1-5-21-"+(h32(L.host)%900000000+100000000)+"-513","Full Name:            "+(U.comment||""),"Home Directory:       \\\\"+L.host.split(".")[0].toUpperCase()+"\\"+u,"Logon time:           0","Password last set:    "+lxDateCmd(L,P[u].t||Date.now())])); }); return 0; }
    us.forEach(function(u){ const U=svUser(L,u)||{uid:"?",comment:""}; io.out(u+":"+U.uid+":"+(U.comment||"")); }); return 0; }
  io.err("（シミュレーター：pdbedit -L で一覧、-L -v で詳しく、-x ユーザー で削除）"); return 1; });
lxCmd("smbstatus",function(sh,a,io){ if(!lxHas(sh.L,"samba")){ sh.need("samba","smbstatus",io); return 127; } const L=sh.L, R=L.run.smb, o=lxOpts(a); if(!R||R.failed){ io.out(["","Samba version 4.19.4","PID     Username     Group        Machine                                   Protocol Version  Encryption           Signing              ","----------------------------------------------------------------------------------------------------------------------------------------",""]); return 0; }
  const S=(R.sess||[]), out=[]; if(!o.S){ out.push("","Samba version 4.19.4","PID     Username     Group        Machine                                   Protocol Version  Encryption           Signing              ","----------------------------------------------------------------------------------------------------------------------------------------");
    S.forEach(function(s){ const U=svUser(L,s.user), g=U?svGidName(L,U.gid):"nobody"; out.push(padR(String(s.pid),8)+padR(s.user,13)+padR(g,13)+padR(n2ip(s.ip)+" (ipv4:"+n2ip(s.ip)+":"+(49152+(h32(s.user)%9000))+")",42)+padR("SMB3_11",18)+padR("-",21)+"partial(AES-128-GMAC)"); }); out.push(""); }
  if(!o.p){ out.push("Service      pid     Machine       Connected at                     Encryption   Signing     ","---------------------------------------------------------------------------------------------");
    S.forEach(function(s){ s.shares.forEach(function(sn){ out.push(padR(sn,13)+padR(String(s.pid),8)+padR(n2ip(s.ip),14)+padR(lxDateCmd(L,(s.ts&&s.ts[sn])||s.t),33)+padR("-",13)+"-"); }); }); out.push("","No locked files",""); }
  io.out(out); return 0; });

/* ---------- smbclient (Linux client) ---------- */
function smbTarget(net,sh,host){ const ip=lxResolve(net,sh.dv,host); if(ip==null) return {err:"do_connect: Connection to "+host+" failed (Error NT_STATUS_UNSUCCESSFUL)"}; net.recompute(); const f=ip===lxIp(sh.dv)?{ok:lxUp(sh.dv,"smb"),why:"refused",end:sh.dv.id}:net.flow(sh.dv.id,ip,445,true);
  if(!f.ok) return {err:"do_connect: Connection to "+host+" failed (Error "+(f.why==="refused"?"NT_STATUS_CONNECTION_REFUSED":f.why==="acl"?"NT_STATUS_HOST_UNREACHABLE":"NT_STATUS_IO_TIMEOUT")+")"}; const tdv=net.dev(f.end); if(!tdv||!tdv.lx) return {err:"do_connect: Connection to "+host+" failed (Error NT_STATUS_CONNECTION_REFUSED)"}; return {dv:tdv,ip:ip}; }
function smbLs(net,sdv,A,lp){ const L=lxOf(sdv), kids=lxList(net,sdv,lp), rows=[".",".."].map(function(n){ return "  "+padR(n,36)+"D        0  "+lxDateCmd(L,Date.now()-3600000); });
  Object.keys(kids).sort().forEach(function(n){ const p=lp+"/"+n, d=kids[n]==="d"; rows.push("  "+padR(n,36)+(d?"D":"N")+padL(d?"0":String(new Blob([lxRead(net,sdv,p)||""]).size),9)+"  "+lxDateCmd(L,(lxRt(net,sdv.id).mt||{})[p]||Date.now()-3600000)); });
  rows.push("","\t\t17811456 blocks of size 1024. 15934288 blocks available"); return rows; }
lxCmd("smbclient",function(sh,a,io){ if(!sh.need("samba-client","smbclient",io)) return 127; const o=lxOpts(a,["U","c","W","m"]), net=sh.net; let user=o.U&&o.U!==true?o.U:(o.user||"root"), pw=null;
  if(/%/.test(user)){ pw=user.slice(user.indexOf("%")+1); user=user.slice(0,user.indexOf("%")); } user=user.replace(/^[^\\\/]*[\\\/]/,""); if(o.N) pw="";
  const tgt=o.L&&o.L!==true?o.L:o._[0]; const m=/^(?:\/\/|\\\\)?([^\/\\]+)(?:[\/\\]([^\/\\]+))?/.exec(tgt||""); if(!m){ io.err("Usage: smbclient [-?EgqBNPkV] [-?|--help] [--usage] [-M|--message=HOST] [-I|--ip-address=IP] [-E|--stderr] [-L|--list=HOST] [-T|--tar=<c|x>IXFvgbNan] [-D|--directory=DIR] [-c|--command=STRING] [-b|--send-buffer=BYTES] [-t|--timeout=SECONDS] [-p|--port=PORT] [-g|--grepable] [-q|--quiet] [-B|--browse] service <password>"); return 1; }
  const host=m[1], share=o.L?null:m[2]; if(!o.L&&!share){ io.err("\\\\"+host+": Not enough '\\' characters in service"); return 1; }
  const go=function(pass){ const T=smbTarget(net,sh,host); if(T.err){ sh.print(T.err); return 1; }
    const A=smbAuth(net,T.dv,lxIp(sh.dv),user,pass,share||"IPC$"); if(!A.ok){ if(A.log) smbLog(net,T.dv,A.log,4);
      if(A.code==="LOGON_FAILURE"||A.code==="ACCOUNT_DISABLED"){ sh.print("session setup failed: NT_STATUS_"+(A.code==="ACCOUNT_DISABLED"?"ACCOUNT_DISABLED":"LOGON_FAILURE")); return 1; }
      if(A.code==="CONNECTION_REFUSED"){ sh.print("do_connect: Connection to "+host+" failed (Error NT_STATUS_CONNECTION_REFUSED)"); return 1; } sh.print("tree connect failed: NT_STATUS_"+A.code); return 1; }
    smbSess(net,T.dv,lxIp(sh.dv),A,share);
    if(o.L){ const C=smbRun(T.dv), rows=["","\tSharename       Type      Comment","\t---------       ----      -------"]; C.order.forEach(function(k){ const S=C.shares[k]; if(!smbBool(S.p.browseable,true)) return; rows.push("\t"+padR(S.name,16)+padR(smbBool(S.p.printable,false)?"Printer":"Disk",10)+(S.p.comment||"")); });
      rows.push("\t"+padR("IPC$",16)+padR("IPC",10)+"IPC Service ("+(C.global["server string"]||"Samba 4.19.4")+")"); if(C.shares.homes&&svUser(lxOf(T.dv),user)) rows.push("\t"+padR(user,16)+padR("Disk",10)+"Home directory of "+user); rows.push("SMB1 disabled -- no workgroup available"); sh.print(rows.join("\n")); return 0; }
    if(!o.c||o.c===true){ sh.print("Try \"help\" to get a list of possible commands.\n（シミュレーター：smbclient は -c 'ls; put ファイル' のように -c でコマンドを渡してください）"); return 1; }
    let cwd=A.path, rc=0; const rel=function(x){ x=String(x||"").replace(/\\/g,"/"); return x[0]==="/"?A.path+x:cwd+"/"+x; };
    String(o.c).split(";").map(function(x){ return x.trim(); }).filter(Boolean).forEach(function(cmd){ const t=cmd.match(/"[^"]*"|\S+/g).map(function(x){ return x.replace(/^"|"$/g,""); }), op=t[0].toLowerCase();
      if(op==="ls"||op==="dir"){ if(!smbSe(net,T.dv,cwd,false)||!smbCan(net,T.dv,A,cwd,"r")){ sh.print("NT_STATUS_ACCESS_DENIED listing \\"+cwd.slice(A.path.length).replace(/^\//,"").replace(/\//g,"\\")+"*"); rc=1; return; } sh.print(smbLs(net,T.dv,A,cwd).join("\n")); return; }
      if(op==="cd"){ const p=lxNorm(rel(t[1]||"/").replace(A.path,"/"),"/"), lp=(A.path+p).replace(/\/$/,""); if(!lxIsDir(net,T.dv,lp)){ sh.print("cd \\"+(t[1]||"")+"\\: NT_STATUS_OBJECT_NAME_NOT_FOUND"); rc=1; return; } cwd=lp; return; }
      if(op==="put"){ const lf=sh.path(t[1]||""), txt=lxRead(sh.net,sh.dv,lf); if(txt==null){ sh.print(t[1]+" does not exist"); rc=1; return; } const rp=rel(t[2]||lxBase(lf)), ex=lxRead(net,T.dv,rp)!=null;
        if(!A.rw||!smbSe(net,T.dv,lxParent(rp),true)||(ex?!smbCan(net,T.dv,A,rp,"w"):!smbCan(net,T.dv,A,lxParent(rp),"w"))){ sh.print("NT_STATUS_ACCESS_DENIED opening remote file \\"+rp.slice(A.path.length+1).replace(/\//g,"\\")); rc=1; return; }
        lxWrite(net,T.dv,rp,txt); if(!ex) smbNewMeta(net,T.dv,A,rp,false); sh.print("putting file "+t[1]+" as \\"+rp.slice(A.path.length+1).replace(/\//g,"\\")+" ("+(Math.max(0.1,txt.length/1024)).toFixed(1)+" kb/s) (average "+(Math.max(0.1,txt.length/1024)).toFixed(1)+" kb/s)"); return; }
      if(op==="get"){ const rp=rel(t[1]||""), txt=lxRead(net,T.dv,rp); if(txt==null){ sh.print("NT_STATUS_OBJECT_NAME_NOT_FOUND opening remote file \\"+String(t[1]||"").replace(/\//g,"\\")); rc=1; return; } if(!smbCan(net,T.dv,A,rp,"r")){ sh.print("NT_STATUS_ACCESS_DENIED opening remote file \\"+String(t[1]).replace(/\//g,"\\")); rc=1; return; }
        const lf=sh.path(t[2]||lxBase(rp)); lxWrite(sh.net,sh.dv,lf,txt); sh.print("getting file \\"+String(t[1]).replace(/\//g,"\\")+" of size "+txt.length+" as "+(t[2]||lxBase(rp))+" ("+(Math.max(0.1,txt.length/1024)).toFixed(1)+" KiloBytes/sec) (average "+(Math.max(0.1,txt.length/1024)).toFixed(1)+" KiloBytes/sec)"); return; }
      if(op==="mkdir"||op==="md"){ const rp=rel(t[1]||""); if(!A.rw||!smbCan(net,T.dv,A,lxParent(rp),"w")){ sh.print("NT_STATUS_ACCESS_DENIED making remote directory \\"+String(t[1]).replace(/\//g,"\\")); rc=1; return; } smbMkdir(net,T.dv,A,rp); return; }
      if(op==="rm"||op==="del"){ const rp=rel(t[1]||""); if(lxRead(net,T.dv,rp)==null){ sh.print("NT_STATUS_NO_SUCH_FILE listing \\"+String(t[1]).replace(/\//g,"\\")); rc=1; return; } if(!A.rw||!smbCan(net,T.dv,A,lxParent(rp),"w")){ sh.print("NT_STATUS_ACCESS_DENIED deleting remote file \\"+String(t[1]).replace(/\//g,"\\")); rc=1; return; } lxRm(net,T.dv,rp); return; }
      if(op==="pwd"){ sh.print("Current directory is \\\\"+host+"\\"+share+cwd.slice(A.path.length).replace(/\//g,"\\")+"\\"); return; }
      if(op==="exit"||op==="quit"||op==="q") return; sh.print(op+": command not found"); rc=1; });
    return rc; };
  if(pw!=null) return go(pw); sh.ask("Password for ["+(user.indexOf("\\")<0?"SAMBA\\":"")+user+"]:",function(p){ const r=go(p); },true); return 0; });

/* mount -t cifs //server/share /mnt -o username=…,password=… (the files are the server's, seen as that user) */
function smbCifsMount(net,dv,spec,mp,opts){ const L=lxOf(dv), S=svOf(L), m=/^\/\/([^\/]+)\/([^\/]+)\/?$/.exec(spec||"");
  if(!lxHas(L,"cifs-utils")) return "mount: "+mp+": bad option; for several filesystems (e.g. nfs, cifs) you might need a /sbin/mount.<type> helper program.";
  if(!m) return "mount error: could not parse device "+spec; if(!lxIsDir(net,dv,mp)) return "mount error: mount point "+mp+" does not exist";
  const O={}; String(opts||"").split(",").forEach(function(x){ const i=x.indexOf("="); if(i>0) O[x.slice(0,i)]=x.slice(i+1); else if(x) O[x]=true; });
  if(O.credentials){ const t=lxRead(net,dv,O.credentials); if(t==null) return "Error: could not open credentials file "+O.credentials+": No such file or directory"; lxText(t).forEach(function(l){ const k=l.indexOf("="); if(k>0) O[l.slice(0,k).trim()]=l.slice(k+1).trim(); }); }
  const user=O.username||O.user||"root", pw=O.password||O.pass||"";
  const ip=lxResolve(net,dv,m[1]); if(ip==null) return "mount error: could not resolve address for "+m[1]+": Unknown error"; net.recompute(); const f=net.flow(dv.id,ip,445,true);
  if(!f.ok) return "mount error(113): could not connect to "+n2ip(ip)+"Unable to find suitable address."; const sdv=net.dev(f.end); if(!sdv||!sdv.lx) return "mount error(112): Host is down";
  const A=smbAuth(net,sdv,lxIp(dv),user,pw,m[2]); if(!A.ok){ if(A.log) smbLog(net,sdv,A.log,4); return A.code==="LOGON_FAILURE"?"mount error(13): Permission denied\nRefer to the mount.cifs(8) manual page (e.g. man mount.cifs) and kernel log messages (dmesg)":A.code==="BAD_NETWORK_NAME"?"mount error(2): No such file or directory\nRefer to the mount.cifs(8) manual page (e.g. man mount.cifs) and kernel log messages (dmesg)":"mount error(13): Permission denied"; }
  smbSess(net,sdv,lxIp(dv),A,m[2]); S.mounts=S.mounts.filter(function(x){ return x.mp!==mp; }); S.mounts.push({dev:spec,mp:mp,type:"cifs",opts:opts||"",cifs:{srv:sdv.id,ip:ip,share:m[2],user:user,pw:pw,ro:/(^|,)ro(,|$)/.test(opts||"")}}); NFS_CACHE={}; return null; }
/* cifs mounts reuse the NFS path translation: every client user becomes the Samba user */
(function(){ const at0=nfsAt; nfsAt=function(net,dv,p){ if(!net||!dv||!dv.lx) return null; const L=lxOf(dv); if(!L||!L.sv||!L.sv.mounts||!L.sv.mounts.length) return null; let M=null;
    L.sv.mounts.forEach(function(m){ if((m.nfs||m.cifs)&&(p===m.mp||p.indexOf(m.mp+"/")===0)&&(!M||m.mp.length>M.mp.length)) M=m; }); if(!M) return null; if(M.nfs) return at0.apply(this,arguments);
    const sdv=net.dev(M.cifs.srv), k=dv.id+"|"+M.mp, now=Date.now(); let C=NFS_CACHE[k];
    if(!C||now-C.t>400||C.net!==net){ let A=null, ok=!!sdv&&!sdv.off; if(ok){ const f=net.flow(dv.id,M.cifs.ip,445,true); ok=!!f.ok&&f.end===sdv.id; } if(ok){ A=smbAuth(net,sdv,lxIp(dv),M.cifs.user,M.cifs.pw,M.cifs.share); ok=!!A.ok&&smbSe(net,sdv,A.path,false,true); } C=NFS_CACHE[k]={t:now,net:net,ok:ok,A:A}; }
    if(!C.ok) return {m:M,sdv:sdv,sp:"/",ok:false,C:null,rw:false};
    const U=svUser(lxOf(sdv),C.A.luser); return {m:M,sdv:sdv,sp:(C.A.path+p.slice(M.mp.length))||"/",ok:true,C:{o:{all_squash:true,anonuid:U?U.uid:65534,anongid:U?U.gid:65534,rw:C.A.rw}},rw:C.A.rw&&!M.cifs.ro,cifs:C.A}; };
  const N0=nfsNewMeta; nfsNewMeta=function(net,dv,X,user,mode,isDir){ if(X.cifs) return smbNewMeta(net,X.sdv,X.cifs,X.sp,isDir); return N0.apply(this,arguments); };
  const Lb=svLabel; svLabel=function(L,p){ const r=Lb.apply(this,arguments); if(r==="nfs_t"){ const dv=nfsDvOfL(SV_NET,L), X=dv&&nfsAt(SV_NET,dv,p); if(X&&X.m.cifs) return "cifs_t"; } return r; };
})();
/* smb start/restart re-reads smb.conf; log what testparm would complain about */
(function(){ const s0=Net.prototype.lxStart; Net.prototype.lxStart=function(d,svc,quiet){ const r=s0.apply(this,arguments); try{ if(svc==="smb"&&r&&r.ok&&!r.already){ const dv=this.dev(d), R=lxOf(dv).run.smb; R.cfg=null; R.sess=[]; const C=smbRun(dv), self=this;
      (C?C.unknown:[]).forEach(function(k){ self.lxLog(d,"smbd","Ignoring unknown parameter \""+k+"\"",{unit:"smb",sev:4}); }); this.lxLog(d,"smbd","smbd version 4.19.4 started.",{unit:"smb"}); this.lxLog(d,"systemd","Started Samba SMB Daemon.",{unit:"smb"}); SMB_VIEWS={}; NFS_CACHE={}; } }catch(e){} return r; }; })();
