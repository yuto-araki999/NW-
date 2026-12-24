/* =====================================================================
   Phase 46: お題 101 運用の仕組み（その 1）— ファイルの大きさと容量、ログを書き続けるアプリ、logrotate
   ・大きなファイル：L.fsz（中身を持たない大きさ。L.fs には見本の数行だけ）、L.fmt（再起動しても残る更新時刻）、L.gz（圧縮済み）
   ・ls -l（-h -S -t -r）、du、df（1K-blocks・-h・-T・-P・--output・-t/-x）、stat の Size、fallocate、dd、truncate、lsof
   ・ログを書き続けるアプリ（L.apps[サービス]）：ファイルを開いたまま書く。mv されたら新しい名前に書き続け、rm されたら
     「削除済み・開いたまま」で場所を取り続ける。HUP（systemctl kill -s HUP・reload）か再起動で開き直す
   ・logrotate（/etc/logrotate.conf・/etc/logrotate.d、-d -v -f -s、状態ファイル、create・su・copytruncate・
     dateext・compress・delaycompress・rotate・size・postrotate など）
   ===================================================================== */
var OPS_LSH=false, OPS_LSW=5;
function opsH(b){ b=Math.max(0,b||0); if(b<1024) return String(Math.round(b)); const u=["K","M","G","T","P"]; let v=b/1024, i=0; while(v>=1024&&i<u.length-1){ v/=1024; i++; }
  if(v<10){ const r=Math.ceil(v*10-1e-9)/10; return (r>=10?String(Math.ceil(r-1e-9)):r.toFixed(1))+u[i]; } return Math.ceil(v-1e-9)+u[i]; }
/* 5G・500M・1024K・10GiB・2048（バイト） */
function opsParseSize(x){ const m=/^(\d+(?:\.\d+)?)\s*([KMGTP]?)(i?B?)$/i.exec(String(x||"").trim()); if(!m) return null; const k=m[3]&&!/i/i.test(m[3])&&/B/i.test(m[3])?1000:1024;
  return Math.round(+m[1]*Math.pow(k,"KMGTP".indexOf(m[2].toUpperCase())+1||0)); }
function opsL(dv){ const L=lxOf(dv); if(!L.fsz) L.fsz={}; if(!L.fmt) L.fmt={}; if(!L.gz) L.gz={}; if(!L.deleted) L.deleted=[]; return L; }
function opsTextSize(t){ return t==null?0:new Blob([t]).size; }
var OPS_DYNSIZE=[], OPS_DYNMT=[];
function opsSize(net,dv,p){ const L=opsL(dv); if(L.apps) opsFlush(net,dv); if(L.fsz[p]!=null) return Math.round(L.fsz[p]); for(let i=0;i<OPS_DYNSIZE.length;i++){ const v=OPS_DYNSIZE[i](net,dv,p); if(v!=null) return v; } return opsTextSize(lxRead(net,dv,p)); }

/* ---------- which file system a path is on ---------- */
var OPS_ROOTFS=[["devtmpfs","devtmpfs",4*1048576,0,"/dev"],["tmpfs","tmpfs",879*1048576,0,"/dev/shm"],["tmpfs","tmpfs",352*1048576,5.6*1048576,"/run"],["/dev/mapper/rl-root","xfs",17*1073741824,2.1*1073741824,"/"],["/dev/vda1","xfs",960*1048576,332*1048576,"/boot"]];
function opsFsRows(net,dv){ const L=lxOf(dv), S=svOf(L), rows=OPS_ROOTFS.map(function(r){ return {dev:r[0],type:r[1],size:r[2],used:r[3],mp:r[4]}; });
  S.mounts.forEach(function(m){ if(m.nfs||m.cifs){ const ok=m.nfs?nfsAt(net,dv,m.mp).ok:true; if(!ok) return; const sz=m.nfs?svNfsSize(net,m):"50G", g=parseFloat(sz)*(/M$/.test(sz)?1/1024:1); rows.push({dev:m.dev,type:m.type,size:g*1073741824,used:1.2*1073741824,mp:m.mp,net:true}); return; }
    const F=S.fsys[m.dev]||{g:0}, xfs=F.type!=="ext4", used=xfs?0.032+F.g*0.007:0.000024; rows.push({dev:m.dev,type:m.type,size:F.g*(xfs?0.997:0.98)*1073741824,used:used*1073741824,mp:m.mp,res:xfs?0:F.g*0.05*1073741824}); });
  rows.push({dev:"tmpfs",type:"tmpfs",size:176*1048576,used:0,mp:"/run/user/0"}); return rows; }
function opsMpOf(net,dv,p,rows){ rows=rows||opsFsRows(net,dv); let best="/"; rows.forEach(function(r){ if(r.mp[0]==="/"&&(p===r.mp||p.indexOf(r.mp==="/"?"/":r.mp+"/")===0)&&r.mp.length>best.length) best=r.mp; }); return best; }
/* the extra space that big files, deleted-but-open files and the journal take */
function opsExtra(net,dv,rows){ const L=opsL(dv), out={}; opsFlush(net,dv); const add=function(p,b){ const mp=opsMpOf(net,dv,p,rows); out[mp]=(out[mp]||0)+b; };
  Object.keys(L.fsz).forEach(function(p){ if(L.fs[p]==null&&lxDynFile(net,dv,p)==null){ delete L.fsz[p]; return; } add(p,L.fsz[p]); });
  L.deleted.forEach(function(d){ add(d.path,d.size); }); if(typeof jrnDisk==="function"){ const j=jrnDisk(dv); if(j.persist) add("/var/log/journal",j.size); }
  if(typeof saDisk==="function") add("/var/log/sa",saDisk(net,dv)); return out; }
function opsFsState(net,dv){ const rows=opsFsRows(net,dv), ex=opsExtra(net,dv,rows); rows.forEach(function(r){ if(!r.net) r.used=Math.min(r.size,r.used+(ex[r.mp]||0)); r.avail=Math.max(0,r.size-r.used-(r.res||0)); r.pct=r.size?Math.ceil(r.used/(r.used+r.avail||1)*100-1e-9):0; }); return rows; }
function opsFree(net,dv,p){ const rows=opsFsState(net,dv), mp=opsMpOf(net,dv,p,rows), r=rows.filter(function(x){ return x.mp===mp; })[0]; return r?r.avail:0; }

/* ---------- df ---------- */
(function(){ const d0=LX_CMDS.df; lxCmd("df",function(sh,a,io){ if(sh.L.distro==="ubuntu") return d0.apply(this,arguments); const o=lxOpts(a,["t","x"]), net=sh.net, dv=sh.dv;
  const hum=o.h||o["human-readable"]||o.H, out=o.output, posix=o.P||o.portability, T=o.T||o["print-type"];
  let rows=opsFsState(net,dv); if(o.t) rows=rows.filter(function(r){ return r.type===o.t; }); if(o.x) rows=rows.filter(function(r){ return r.type!==o.x; });
  if(o._.length){ const pick=[]; let bad=0; o._.forEach(function(x){ const p=sh.path(x); if(!lxExists(net,dv,p)){ io.err("df: "+x+": No such file or directory"); bad=1; return; } const mp=opsMpOf(net,dv,p,rows), r=rows.filter(function(y){ return y.mp===mp; })[0]; if(r) pick.push(r); }); rows=pick; if(!rows.length) return bad; }
  const kb=function(b){ return String(Math.ceil(b/1024-1e-9)); }, num=function(b){ return hum?(b?opsH(b):"0"):kb(b); };
  const cols=out&&out!==true?String(out).split(",").map(function(x){ return x.trim(); }):["source"].concat(T?["fstype"]:[]).concat(["size","used","avail","pcent","target"]);
  const head={source:"Filesystem",fstype:"Type",size:hum?"Size":posix?"1024-blocks":"1K-blocks",used:"Used",avail:hum?"Avail":"Available",pcent:posix?"Capacity":"Use%",target:"Mounted on",file:"File"};
  const val=function(r,c){ return c==="source"?r.dev:c==="fstype"?r.type:c==="size"?num(r.size):c==="used"?num(r.used):c==="avail"?num(r.avail):c==="pcent"?(r.size?r.pct+"%":"-"):c==="target"?r.mp:""; };
  const bad=cols.filter(function(c){ return !head[c]; }); if(bad.length){ io.err("df: ‘"+bad[0]+"’: invalid field specified"); return 1; }
  const tab=[cols.map(function(c){ return head[c]; })].concat(rows.map(function(r){ return cols.map(function(c){ return val(r,c); }); }));
  const MINW={source:14,fstype:4,size:5,used:5,avail:5,pcent:4}; const W=cols.map(function(c,i){ return Math.max.apply(null,tab.map(function(t){ return t[i].length; }).concat([MINW[c]||0])); });
  io.out(tab.map(function(t){ return t.map(function(x,i){ const c=cols[i]; return c==="source"||c==="fstype"||c==="target"?(i===t.length-1?x:padR(x,W[i])):padL(x,W[i]); }).join(" ").replace(/\s+$/,""); })); return 0; }); })();

/* ---------- ls -l: the size and time of big files, -h -S -t -r ---------- */
(function(){ const f0=lxLsLong; lxLsLong=function(sh,p,name,kind){ let q=p; if(/\/\.$/.test(q)) q=q.slice(0,-2)||"/"; else if(/\/\.\.$/.test(q)) q=lxParent(q.slice(0,-3)||"/");
    const net=sh.net, L=opsL(sh.dv), isDir=kind==="d", sz=isDir?(Object.keys(lxList(net,sh.dv,q)).length?4096:6):opsSize(net,sh.dv,q), rt=lxRt(net,sh.id), t=L.fmt[q]||(rt.mt&&rt.mt[q])||OPS_DYNMT.reduce(function(v,f){ return v||f(net,sh.dv,q); },null)||net.r(sh.id).boot, d=lxDate(sh.L,t), M=svMeta(sh.L,q,isDir);
    const old=Math.abs(Date.now()-t)>182*86400000, when=MON[d.getUTCMonth()]+" "+String(d.getUTCDate()).padStart(2," ")+" "+(old?" "+d.getUTCFullYear():p2(d.getUTCHours())+":"+p2(d.getUTCMinutes()));
    return svModeStr(M.m,isDir)+". "+(isDir?"2":"1")+" "+padR(M.o,5)+" "+padR(M.g,5)+" "+(SV_LSZ?svCtx(sh.L,q)+" ":"")+padL(OPS_LSH?opsH(sz):String(sz),OPS_LSW)+" "+when+" "+name+(L.links&&L.links[q]!=null&&!isDir?" -> "+L.links[q]:""); };
  const l0=LX_CMDS.ls; lxCmd("ls ll",function(sh,a,io,nm){ const o=lxOpts(a); if(nm==="ll") o.l=true; const net=sh.net, dv=sh.dv, L=opsL(dv);
    const sortS=o.S, sortT=o.t, rev=o.r, own=o.l&&!o.d&&!o.Z||((sortS||sortT||rev)&&!o.d&&!o.Z);
    OPS_LSH=!!(o.h||o["human-readable"]); const tg=o._.length?o._:["."];
    /* the size column is as wide as the widest size */
    let w=5; tg.forEach(function(x){ const p=sh.path(x); if(lxIsDir(net,dv,p)){ const Ls=lxList(net,dv,p); Object.keys(Ls).forEach(function(n){ if(Ls[n]!=="d"){ const s=opsSize(net,dv,(p==="/"?"":p)+"/"+n); w=Math.max(w,(OPS_LSH?opsH(s):String(s)).length); } }); } else if(lxExists(net,dv,p)&&!lxIsDir(net,dv,p)){ const s=opsSize(net,dv,p); w=Math.max(w,(OPS_LSH?opsH(s):String(s)).length); } }); OPS_LSW=w;
    try{ if(!own) return l0.apply(this,arguments);
      let code=0; SV_LSZ=!!o.Z; const files=[], dirs=[]; tg.forEach(function(x){ const p=sh.path(x); if(!lxExists(net,dv,p)){ io.err("ls: cannot access '"+x+"': No such file or directory"); code=2; return; } (lxIsDir(net,dv,p)?dirs:files).push([x,p]); });
      const tOf=function(p){ return L.fmt[p]||(lxRt(net,sh.id).mt||{})[p]||net.r(sh.id).boot; };
      const order=function(list){ list.sort(function(a,b){ if(sortS){ const d=opsSize(net,dv,b.p)-opsSize(net,dv,a.p); if(d) return d; } if(sortT){ const d=tOf(b.p)-tOf(a.p); if(d) return d; } return a.n.replace(/^\./,"").localeCompare(b.n.replace(/^\./,"")); }); if(rev) list.reverse(); return list; };
      if(files.length){ const fl=order(files.map(function(f){ return {n:f[0],p:f[1],k:"f"}; })); if(o.l) fl.forEach(function(e){ io.out(lxLsLong(sh,e.p,e.n,"f")); }); else { const ns=fl.map(function(e){ return e.n; }); io.out(o["1"]||io.live===false?ns:ns.join("  ")); } }
      dirs.forEach(function(d,i){ const p=d[1]; if(tg.length>1) io.out((i||files.length?"\n":"")+d[0]+":"); if(!svCanRead(sh,p)){ io.err("ls: cannot open directory '"+d[0]+"': Permission denied"); code=2; return; }
        const Ls=lxList(net,dv,p), list=order(Object.keys(Ls).filter(function(n){ return o.a||o.A||n[0]!=="."; }).map(function(n){ return {n:n,p:(p==="/"?"":p)+"/"+n,k:Ls[n]}; }));
        if(o.a) list.unshift({n:".",p:p+"/.",k:"d"},{n:"..",p:p+"/..",k:"d"});
        if(o.l){ const blk=list.reduce(function(s,e){ return s+(e.k==="d"?0:Math.ceil(opsSize(net,dv,e.p)/4096)*4); },0); io.out("total "+(OPS_LSH?opsH(blk*1024):blk)); list.forEach(function(e){ io.out(lxLsLong(sh,e.p,e.n,e.k)); }); }
        else if(list.length){ const ns=list.map(function(e){ return e.n; }); io.out(o["1"]||io.live===false?ns:ns.join("  ")); } });
      return code; } finally{ OPS_LSH=false; OPS_LSW=5; SV_LSZ=false; } }); })();
/* stat: the real size */
(function(){ const s0=LX_CMDS.stat; lxCmd("stat",function(sh,a,io){ const o=lxOpts(a,["c"]); if(o.c||o.format) { const files=o._; let r=0; files.forEach(function(x){ const p=sh.path(x); const buf=[]; r=s0(sh,["-c",o.c||o.format,x],{out:function(l){ buf.push.apply(buf,[].concat(l)); },err:io.err})||r; io.out(buf.map(function(l){ return String(l).replace(/%s/g,lxExists(sh.net,sh.dv,p)?String(lxIsDir(sh.net,sh.dv,p)?4096:opsSize(sh.net,sh.dv,p)):"%s"); })); }); return r; }
  const buf=[], r=s0(sh,a,{out:function(l){ buf.push.apply(buf,[].concat(l)); },err:io.err}); let cur=null;
  io.out(buf.map(function(l){ const m=/^  File: (.*)$/.exec(l); if(m){ cur=sh.path(m[1]); return l; } const z=/^  Size: \d+(\t+)Blocks: \d+/.exec(l); if(z&&cur&&!lxIsDir(sh.net,sh.dv,cur)){ const s=opsSize(sh.net,sh.dv,cur); return l.replace(/^  Size: \d+\t+Blocks: \d+/,"  Size: "+s+"\t\tBlocks: "+(Math.ceil(s/4096)*8)); } return l; })); return r; }); })();

/* ---------- du ---------- */
lxCmd("du",function(sh,a,io){ const o=lxOpts(a,["d","max-depth"]), net=sh.net, dv=sh.dv, hum=o.h||o["human-readable"], depth=o.s||o.summarize?0:o.d!=null&&o.d!==true?+o.d:o["max-depth"]!=null?+o["max-depth"]:Infinity;
  const tg=o._.length?o._:["."], files={}, dirs=lxAllDirs(net,dv); Object.keys(lxOf(dv).fs).concat(lxDynList(net,dv)).forEach(function(p){ if(lxRead(net,dv,p)!=null) files[p]=1; });
  const kb=function(p){ return Math.ceil(opsSize(net,dv,p)/4096)*4; }, fmt=function(k){ return hum?(k?opsH(k*1024):"0"):o.m?String(Math.ceil(k/1024)):String(k); };
  let code=0, total=0; tg.forEach(function(x){ const p=sh.path(x); if(!lxExists(net,dv,p)){ io.err("du: cannot access '"+x+"': No such file or directory"); code=1; return; }
    if(!lxIsDir(net,dv,p)){ const k=kb(p); total+=k; io.out(fmt(k)+"\t"+x); return; }
    if(!svCanRead(sh,p)){ io.err("du: cannot read directory '"+x+"': Permission denied"); code=1; }
    const pre=p==="/"?"/":p+"/", sub={}; Object.keys(dirs).forEach(function(d){ if(d.indexOf(pre)===0) sub[d]=0; }); sub[p]=0; const own={};
    Object.keys(files).forEach(function(f){ if(f.indexOf(pre)!==0) return; const k=kb(f); let d=lxParent(f); own[f]=k; while(true){ if(sub[d]!=null) sub[d]+=k; if(d===p||d==="/") break; d=lxParent(d); } });
    const rel=function(q){ return q===p?x:x.replace(/\/$/,"")+q.slice(p==="/"?0:p.length); }, lvl=function(q){ return q===p?0:q.slice(pre.length).split("/").length; };
    const order=Object.keys(sub).sort(function(a,b){ return a<b?-1:1; }).reverse();
    if(o.a) Object.keys(own).sort().reverse().forEach(function(f){ if(lvl(f)<=depth) io.out(fmt(own[f])+"\t"+rel(f)); });
    order.forEach(function(q){ if(lvl(q)<=depth) io.out(fmt(sub[q])+"\t"+rel(q)); }); total+=sub[p]; });
  if(o.c) io.out(fmt(total)+"\ttotal"); return code; });

/* ---------- making big files ---------- */
function opsMkBig(sh,p,bytes,io,name){ const net=sh.net, dv=sh.dv, L=opsL(dv); if(!lxIsDir(net,dv,lxParent(p))){ io.err(name+": cannot open "+p+": No such file or directory"); return -1; }
  if(lxIsDir(net,dv,p)){ io.err(name+": "+p+": Is a directory"); return -1; } if(!svCanWrite(sh,p)){ io.err(name+": cannot open "+p+": Permission denied"); return -1; }
  const had=lxRead(net,dv,p)!=null, cur=had?opsSize(net,dv,p):0, free=opsFree(net,dv,p)+cur; const put=Math.min(bytes,free);
  if(!had){ L.fs[p]=""; svNewMeta(sh,p,null); } else if(L.fs[p]==null){ L.fs[p]=lxRead(net,dv,p)||""; } L.fsz[p]=put; L.fmt[p]=Date.now(); lxRt(net,sh.id).mt[p]=Date.now(); return put; }
lxCmd("fallocate",function(sh,a,io){ const o=lxOpts(a,["l","o"]); if(o.l==null){ io.err("fallocate: no length argument specified"); return 1; } const f=o._[0]; if(!f){ io.err("fallocate: no filename specified"); return 1; }
  const b=opsParseSize(o.l); if(b==null){ io.err("fallocate: invalid length value specified"); return 1; } const p=sh.path(f);
  if(opsFree(sh.net,sh.dv,p)+(lxRead(sh.net,sh.dv,p)!=null?opsSize(sh.net,sh.dv,p):0)<b){ io.err("fallocate: fallocate failed: No space left on device"); return 1; }
  const r=opsMkBig(sh,p,b,io,"fallocate"); return r<0?1:0; });
lxCmd("truncate",function(sh,a,io){ const o=lxOpts(a,["s"]); if(o.s==null){ io.err("truncate: you must specify either ‘--size’ or ‘--reference’"); return 1; } let code=0;
  o._.forEach(function(x){ const p=sh.path(x), L=opsL(sh.dv), had=lxRead(sh.net,sh.dv,p)!=null; if(!had&&o.c) return; const m=/^([+-]?)(.*)$/.exec(String(o.s)), v=opsParseSize(m[2]); if(v==null){ io.err("truncate: Invalid number: ‘"+o.s+"’"); code=1; return; }
    const cur=had?opsSize(sh.net,sh.dv,p):0, want=m[1]==="+"?cur+v:m[1]==="-"?Math.max(0,cur-v):v; if(want===0){ if(!had) svNewMeta(sh,p,null); L.fs[p]=""; delete L.fsz[p]; L.fmt[p]=Date.now(); opsFdTrunc(sh.dv,p); return; }
    if(opsMkBig(sh,p,want,io,"truncate")<0) code=1; }); return code; });
lxCmd("dd",function(sh,a,io){ const kv={}; a.forEach(function(x){ const k=x.indexOf("="); if(k>0) kv[x.slice(0,k)]=x.slice(k+1); }); const net=sh.net, dv=sh.dv;
  const bs=opsParseSize(kv.bs||"512")||512, cnt=kv.count!=null?+kv.count:null, src=kv["if"]||"/dev/stdin", dst=kv.of||null;
  const dev=/^\/dev\/(zero|urandom|random|null)$/.test(src); let bytes;
  if(dev){ if(cnt==null){ io.err("（シミュレーター：/dev/zero から読むときは count= を付けてください）"); return 1; } bytes=bs*cnt; }
  else { const p=sh.path(src); if(lxRead(net,dv,p)==null&&!/^\/dev\/[sv]d[a-z]\d*$|^\/dev\/mapper\//.test(src)){ io.err("dd: failed to open '"+src+"': No such file or directory"); return 1; } bytes=/^\/dev\//.test(src)?bs*(cnt||2048):opsSize(net,dv,p); if(cnt!=null) bytes=Math.min(bytes,bs*cnt); }
  let wrote=bytes, err=null;
  if(dst&&dst!=="/dev/null"&&!/^\/dev\//.test(dst)){ const p=sh.path(dst), free=opsFree(net,dv,p)+(lxRead(net,dv,p)!=null?opsSize(net,dv,p):0); if(free<bytes){ wrote=Math.floor(free/bs)*bs; err="dd: error writing '"+dst+"': No space left on device"; } if(opsMkBig(sh,p,wrote,io,"dd")<0) return 1; }
  const rate=(dst==="/dev/null"?1400:/urandom|random/.test(src)?380:640)*1e6, secs=Math.max(0.0005,wrote/rate), recs=Math.floor(wrote/bs), part=wrote%bs?1:0, recIn=err?recs+1:Math.ceil(bytes/bs);
  if(typeof perfBurst==="function"&&dst&&dst!=="/dev/null") perfBurst(dv,{wkB:rate/1024,wtps:rate/1048576*2,secs:secs,cmd:"dd if="+src+" of="+dst+" bs="+(kv.bs||"512")+(cnt!=null?" count="+cnt:"")});
  const g3=function(v){ return v<10?v.toFixed(1):String(Math.round(v)); }, si=function(b){ return b>=1e9?g3(b/1e9)+" GB":b>=1e6?g3(b/1e6)+" MB":b>=1e3?g3(b/1e3)+" kB":Math.round(b)+" bytes"; }, bi=function(b){ return b>=1073741824?g3(b/1073741824)+" GiB":b>=1048576?g3(b/1048576)+" MiB":g3(b/1024)+" KiB"; };
  const fin=function(){ const L2=[]; if(err) L2.push(err); L2.push(recIn+"+0 records in",recs+"+"+part+" records out",wrote+" bytes"+(wrote>=1000?" ("+si(wrote)+", "+bi(wrote)+")":"")+" copied, "+(secs<1?secs.toPrecision(6):secs<10?secs.toFixed(5):secs.toFixed(4))+" s, "+si(wrote/secs).replace(/ bytes$/," B")+"/s"); io.err(L2); return err?1:0; };
  return secs>0.3?lxSleep(sh,Math.min(4000,secs*1000)).then(fin):fin(); });
Object.assign(LX_PKG,{"java-17-openjdk-headless":{v:"1:17.0.11.0.9-2.el9",r:"appstream",deps:["tzdata-java","javapackages-filesystem","copy-jdk-configs","lksctp-tools","cups-libs"],sum:"OpenJDK 17 Runtime Environment"},"tzdata-java":{v:"2024a-1.el9",r:"appstream",sum:"OpenJDK tzdata file"},"javapackages-filesystem":{v:"6.0.0-4.el9",r:"appstream",sum:"Java packages filesystem layout"},"copy-jdk-configs":{v:"4.0-3.el9",r:"appstream",sum:"JDKs configuration files copier"},"lksctp-tools":{v:"1.0.19-3.el9",r:"baseos",sum:"User-space access to Linux Kernel SCTP"},"cups-libs":{v:"1:2.3.3op2-24.el9",r:"baseos",sum:"CUPS printing system - libraries"}});
LX_PKG.lsof={v:"4.94.0-3.el9",r:"appstream",sum:"A utility which lists open files on a Linux/UNIX system"};
LX_PKG.psmisc=LX_PKG.psmisc||{v:"23.4-3.el9",r:"baseos",sum:"Utilities for managing processes on your system"};

/* ---------- apps that keep a log file open ---------- */
/* L.apps[svc]={log, rate (bytes/s), user, lines:[...見本], fd:{path,t,del}} */
function opsAppLine(L,app,t){ const d=lxDate(L,t), ts=d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+"."+String(t%1000).padStart(3,"0");
  const L2=app.lines||["INFO  [http-nio-8080-exec-#] c.m.app.web.RequestLogger - GET /api/orders 200 #ms"], k=h32(String(t))%L2.length; return ts+" "+L2[k].replace(/#/g,function(){ return String(1+h32(String(t)+k)%60); }); }
function opsFlush(net,dv){ const L=lxOf(dv); if(!L||!L.apps) return; const now=Date.now(); opsL(dv);
  Object.keys(L.apps).forEach(function(svc){ const A=L.apps[svc], fd=A.fd; if(!fd) return; const dt=(now-fd.t)/1000; if(dt<1) return; fd.t=now; if(!lxUp(dv,svc)){ A.fd=null; return; }
    let b=A.rate*dt; if(fd.del){ fd.del.size+=b; return; } const p=fd.path; if(!p) return;
    const rows=OPS_FSCACHE&&OPS_FSCACHE.dv===dv?OPS_FSCACHE.rows:null; const free=rows?Infinity:opsFreeQuick(net,dv,p); if(b>free){ b=Math.max(0,free); if(!A.full){ A.full=now; net.lxLog(dv.id,A.prog||svc,"java.io.IOException: No space left on device",{unit:svc,sev:3}); } } else A.full=null;
    if(L.fs[p]==null) L.fs[p]=""; const base=L.fsz[p]!=null?L.fsz[p]:opsTextSize(L.fs[p]); L.fsz[p]=base+b; L.fmt[p]=now;
    const n=Math.min(25,Math.floor(dt/2)+1), lines=String(L.fs[p]).split("\n").filter(Boolean); for(let i=n-1;i>=0;i--) lines.push(opsAppLine(L,A,now-i*1700)); L.fs[p]=lines.slice(-60).join("\n")+"\n"; }); }
var OPS_FSCACHE=null;
function opsFreeQuick(net,dv,p){ const L=lxOf(dv), keep=L.apps; L.apps=null; try{ return opsFree(net,dv,p); } finally{ L.apps=keep; } }
function opsAppOpen(net,dv,svc){ const L=opsL(dv), A=L.apps&&L.apps[svc]; if(!A) return true; opsFlush(net,dv); const p=A.log;
  if(!lxIsDir(net,dv,lxParent(p))){ net.lxLog(dv.id,A.prog||svc,"log4j:ERROR setFile("+p+",true) call failed. java.io.FileNotFoundException: "+p+" (No such file or directory)",{unit:svc,sev:3}); A.fd=null; return false; }
  const ex=lxRead(net,dv,p)!=null; if(ex&&!svCan(net,dv,A.user||"root",p,"w")||!ex&&!svCan(net,dv,A.user||"root",lxParent(p),"w")){ net.lxLog(dv.id,A.prog||svc,"log4j:ERROR setFile("+p+",true) call failed. java.io.FileNotFoundException: "+p+" (Permission denied)",{unit:svc,sev:3}); A.fd=null; return false; }
  if(!ex){ L.fs[p]=""; svSetMeta(L,p,{o:A.user||"root",g:A.group||A.user||"root",m:"644"}); } A.fd={path:p,t:Date.now()}; return true; }
function opsAppClose(net,dv,svc){ const L=opsL(dv), A=L.apps&&L.apps[svc]; if(!A) return; opsFlush(net,dv); A.fd=null; L.deleted=L.deleted.filter(function(d){ return d.svc!==svc; }); }
function opsAppHup(net,dv,svc){ const L=opsL(dv); if(!L.apps||!L.apps[svc]||!lxUp(dv,svc)) return false; opsAppClose(net,dv,svc); opsAppOpen(net,dv,svc); return true; }
function opsFdOf(dv,p){ const L=lxOf(dv); if(!L.apps) return null; let hit=null; Object.keys(L.apps).forEach(function(s){ const fd=L.apps[s].fd; if(fd&&!fd.del&&fd.path===p&&lxUp(dv,s)) hit={svc:s,fd:fd,A:L.apps[s]}; }); return hit; }
function opsFdTrunc(dv,p){ /* the writer keeps its offset only with O_APPEND; our apps open with append */ }
(function(){ const s0=Net.prototype.lxStart, t0=Net.prototype.lxStop;
  Net.prototype.lxStart=function(d,svc){ const r=s0.apply(this,arguments); try{ const dv=this.dev(d), L=dv&&dv.lx&&lxOf(dv); if(r&&r.ok&&!r.already&&L&&L.apps&&L.apps[svc]) opsAppOpen(this,dv,svc); }catch(e){} return r; };
  Net.prototype.lxStop=function(d,svc){ try{ const dv=this.dev(d), L=dv&&dv.lx&&lxOf(dv); if(L&&L.apps&&L.apps[svc]) opsAppClose(this,dv,svc); }catch(e){} return t0.apply(this,arguments); }; })();
/* writes: /var/log files that live in L.fs stay there, an append to a big file grows it */
(function(){ const w0=lxWrite; lxWrite=function(net,dv,p,text){ const L=lxOf(dv); if(!L) return w0.apply(this,arguments); opsL(dv); const t=String(text);
    if(L.fsz[p]!=null){ const old=L.fs[p]!=null?L.fs[p]:""; if(t==="") delete L.fsz[p]; else if(t.indexOf(old)===0&&old) L.fsz[p]+=opsTextSize(t.slice(old.length)); else delete L.fsz[p]; }
    if(/^\/var\/log\//.test(p)&&L.fs[p]!=null){ L.fs[p]=t; if(net) lxRt(net,dv.id).mt[p]=Date.now(); L.fmt[p]=Date.now(); return; }
    const r=w0.apply(this,arguments); if(L.fmt[p]) L.fmt[p]=Date.now(); return r; };
  const r0=lxRm; lxRm=function(net,dv,p){ const L=lxOf(dv); if(L){ opsL(dv); const h=opsFdOf(dv,p); if(h){ opsFlush(net,dv); const e={path:p,size:L.fsz[p]!=null?L.fsz[p]:opsTextSize(L.fs[p]),svc:h.svc,pid:(L.run[h.svc]||{}).pid,user:h.A.user||"root"}; L.deleted.push(e); h.fd.del=e; }
      delete L.fsz[p]; delete L.fmt[p]; delete L.gz[p]; } return r0.apply(this,arguments); }; })();
/* mv/cp carry the size along; an open file is followed by its writer */
function opsMoveMeta(net,dv,src,dst){ const L=opsL(dv), S=svOf(L); const mv=function(o){ if(o&&o[src]!=null){ o[dst]=o[src]; delete o[src]; } }; [L.fsz,L.fmt,L.gz,S.meta,S.se.lab].forEach(mv);
  if(L.apps) Object.keys(L.apps).forEach(function(s){ const fd=L.apps[s].fd; if(fd&&!fd.del&&fd.path===src) fd.path=dst; }); }
/* rename a file (also /var/log files that live in the runtime) */
function opsRename(net,dv,src,dst){ const L=opsL(dv); opsFlush(net,dv); const t=lxRead(net,dv,src); if(t==null) return false; const rt=lxRt(net,dv.id), keepMt=L.fmt[src]||rt.mt[src];
  const S=svOf(L), meta=S.meta[src]?Object.assign({},S.meta[src]):null, lab=S.se.lab[src]; L.fs[dst]=t; const fsz=L.fsz[src], gz=L.gz[src];
  const apps=[]; if(L.apps) Object.keys(L.apps).forEach(function(s){ const fd=L.apps[s].fd; if(fd&&!fd.del&&fd.path===src) apps.push(fd); });
  delete L.fs[src]; delete rt.files[src]; delete L.fsz[src]; delete L.gz[src]; delete L.fmt[src];
  if(fsz!=null) L.fsz[dst]=fsz; if(gz) L.gz[dst]=gz; L.fmt[dst]=keepMt||Date.now(); if(meta) S.meta[dst]=meta; if(lab) S.se.lab[dst]=lab; delete S.meta[src]; delete S.se.lab[src];
  apps.forEach(function(fd){ fd.path=dst; }); return true; }
(function(){ const m0=LX_CMDS.mv, c0=LX_CMDS.cp;
  lxCmd("mv",function(sh,a,io){ const o=lxOpts(a); if(o._.length!==2) return m0.apply(this,arguments); const net=sh.net, dv=sh.dv, L=opsL(dv), src=sh.path(o._[0]); let dst=sh.path(o._[1]);
    if(lxIsDir(net,dv,src)) { const before=Object.keys(L.fsz).filter(function(p){ return p.indexOf(src+"/")===0; }); const r=m0.apply(this,arguments); const D=lxIsDir(net,dv,dst)&&!lxIsDir(net,dv,src)?dst:null;
      if(r===0||r==null) before.forEach(function(p){ const nd=lxIsDir(net,dv,dst+"/"+lxBase(src))&&!lxIsDir(net,dv,src)?dst+"/"+lxBase(src):dst; opsMoveMeta(net,dv,p,nd+p.slice(src.length)); }); return r; }
    if(lxRead(net,dv,src)==null) return m0.apply(this,arguments); if(lxIsDir(net,dv,dst)) dst=(dst==="/"?"":dst)+"/"+lxBase(src);
    if(/^\/var\/log\//.test(src)||/^\/var\/log\//.test(dst)||L.fsz[src]!=null||opsFdOf(dv,src)){ if(!svCanWrite(sh,src)||!svCanWrite(sh,dst)){ io.err("mv: cannot move '"+o._[0]+"' to '"+o._[1]+"': Permission denied"); return 1; } opsRename(net,dv,src,dst); return 0; }
    return m0.apply(this,arguments); });
  lxCmd("cp",function(sh,a,io){ const o=lxOpts(a); const net=sh.net, dv=sh.dv, L=opsL(dv); if(o._.length!==2) return c0.apply(this,arguments); const src=sh.path(o._[0]); let dst=sh.path(o._[1]); if(lxIsDir(net,dv,dst)) dst=(dst==="/"?"":dst)+"/"+lxBase(src);
    const big=L.fsz[src]; if(big!=null&&opsFree(net,dv,dst)<big){ io.err("cp: error writing '"+o._[1]+"': No space left on device"); return 1; } const r=c0.apply(this,arguments); if((r===0||r==null)&&big!=null){ L.fsz[dst]=big; L.fmt[dst]=Date.now(); if(L.gz[src]) L.gz[dst]=1; } return r; }); })();

/* ---------- lsof ---------- */
function opsProcUser(svc){ return {chronyd:"chrony",mariadb:"mysql",named:"named",nginx:"root",httpd:"root",postgresql:"postgres","zabbix-server":"zabbix","zabbix-agent":"zabbix",sssd:"root"}[svc]||"root"; }
function opsOpenFiles(net,dv){ const L=opsL(dv), rows=[]; opsFlush(net,dv); const run=Object.keys(L.run).filter(function(s){ return !L.run[s].failed&&LX_SVC[s]; }).sort();
  run.forEach(function(s){ const R=L.run[s], A=L.apps&&L.apps[s], cmd=(A&&A.comm)||((LX_SVC[s].exe||s).replace(/"/g,"").split(/\s/)[0].split("/").pop()).slice(0,9), u=(A&&A.user)||opsProcUser(s), pid=R.pid||lxPid(dv.id,s);
    rows.push({c:cmd,pid:pid,u:u,fd:"cwd",t:"DIR",sz:"4096",nl:"",n:"/"},{c:cmd,pid:pid,u:u,fd:"txt",t:"REG",sz:String(20000+h32(s)%900000),nl:"1",n:(LX_SVC[s].exe||"").replace(/"/g,"").split(/\s/)[0]});
    if(s==="rsyslog") ["/var/log/messages","/var/log/secure","/var/log/cron","/var/log/maillog"].forEach(function(p,i){ rows.push({c:cmd,pid:pid,u:u,fd:(5+i)+"w",t:"REG",sz:String(opsSize(net,dv,p)),nl:"1",n:p}); });
    if(s==="httpd") ["/var/log/httpd/error_log","/var/log/httpd/access_log"].forEach(function(p,i){ if(lxRead(net,dv,p)!=null) rows.push({c:cmd,pid:pid,u:u,fd:(2+i*5)+"w",t:"REG",sz:String(opsSize(net,dv,p)),nl:"1",n:p}); });
    if(A&&A.fd){ if(A.fd.del) rows.push({c:cmd,pid:pid,u:u,fd:"3w",t:"REG",sz:String(Math.round(A.fd.del.size)),nl:"0",n:A.fd.del.path+" (deleted)",del:true}); else if(A.fd.path) rows.push({c:cmd,pid:pid,u:u,fd:"3w",t:"REG",sz:String(opsSize(net,dv,A.fd.path)),nl:"1",n:A.fd.path}); } });
  L.deleted.forEach(function(d){ if(rows.some(function(r){ return r.del&&r.n===d.path+" (deleted)"; })) return; const A=L.apps&&L.apps[d.svc]; rows.push({c:((A&&A.comm)||d.svc).slice(0,9),pid:d.pid||lxPid(dv.id,d.svc),u:d.user,fd:"4w",t:"REG",sz:String(Math.round(d.size)),nl:"0",n:d.path+" (deleted)",del:true}); });
  return rows; }
lxCmd("lsof",function(sh,a,io){ if(!sh.need("lsof","lsof",io)) return 127; if(!svRoot(sh)){ io.err("lsof: WARNING: can't stat() fuse.portal file system /run/user/1000/doc\n      Output information may be incomplete."); }
  const o={_:[]}; for(let i=0;i<a.length;i++){ const x=a[i]; if(x==="+L1"||x==="+L"){ o.L1=true; continue; } if(x==="-p"){ o.p=a[++i]; continue; } if(x==="-u"){ o.u=a[++i]; continue; } if(x==="-c"){ o.c=a[++i]; continue; } if(/^-p\d+$/.test(x)){ o.p=x.slice(2); continue; } if(x==="-n"||x==="-P"||x==="-nP") continue; o._.push(x); }
  let rows=opsOpenFiles(sh.net,sh.dv); if(o.L1) rows=rows.filter(function(r){ return r.nl==="0"; }); if(o.p) rows=rows.filter(function(r){ return String(r.pid)===String(o.p); }); if(o.u) rows=rows.filter(function(r){ return r.u===o.u; }); if(o.c) rows=rows.filter(function(r){ return r.c.indexOf(o.c)===0; });
  if(o._.length){ const ps=o._.map(function(x){ return sh.path(x); }); rows=rows.filter(function(r){ return ps.some(function(p){ return r.n===p||r.n.indexOf(p.replace(/\/$/,"")+"/")===0; }); }); }
  if(!rows.length) return 1; const head=["COMMAND","PID","USER","FD","TYPE","DEVICE","SIZE/OFF"].concat(o.L1?["NLINK"]:[]).concat(["NODE","NAME"]);
  const tab=[head].concat(rows.map(function(r){ return [r.c,String(r.pid),r.u,r.fd,r.t,"253,0",r.sz].concat(o.L1?[r.nl]:[]).concat([String(100000+h32(r.n)%9000000),r.n]); }));
  const W=head.map(function(h,i){ return Math.max.apply(null,tab.map(function(t){ return t[i].length; })); });
  io.out(tab.map(function(t){ return t.map(function(x,i){ return i===t.length-1?x:(i===0||i===2||i===4?padR(x,W[i]):padL(x,W[i])); }).join(" "); })); return 0; });

/* ---------- gzip'd rotated logs: zcat zless zgrep, cat shows binary ---------- */
(function(){ const c0=LX_CMDS.cat; lxCmd("cat",function(sh,a,io){ const L=opsL(sh.dv), gz=a.filter(function(x){ return x[0]!=="-"; }).some(function(x){ return L.gz[sh.path(x)]; }); if(!gz) return c0.apply(this,arguments);
    io.out("\u001f\u008b\b\b"+String.fromCharCode(0x9a,0x31)+"…（gzip で圧縮されたファイルです。zcat・zless・zgrep で読みます）"); return 0; }); })();
lxCmd("zcat zless zmore",function(sh,a,io){ let c=0; a.filter(function(x){ return x[0]!=="-"; }).forEach(function(x){ const p=sh.path(x), L=opsL(sh.dv), t=lxRead(sh.net,sh.dv,p); if(t==null){ io.err("gzip: "+x+": No such file or directory"); c=1; return; } if(!L.gz[p]){ io.err("gzip: "+x+": not in gzip format"); c=1; return; } io.out(lxText(t)); }); return c; });
lxCmd("zgrep",function(sh,a,io){ const files=[], opts=[]; let pat=null; a.forEach(function(x){ if(x[0]==="-"&&pat==null) opts.push(x); else if(pat==null) pat=x; else files.push(x); }); if(pat==null){ io.err("usage: zgrep [grep_options] pattern [files]"); return 2; }
  const L=opsL(sh.dv), re=new RegExp(pat.replace(/\\\|/g,"|"),opts.some(function(o){ return /i/.test(o); })?"i":""); let hit=0; files.forEach(function(x){ const t=lxRead(sh.net,sh.dv,sh.path(x)); if(t==null){ io.err("gzip: "+x+": No such file or directory"); return; } lxText(t).forEach(function(l){ if(re.test(l)){ hit++; io.out((files.length>1?x+":":"")+l); } }); }); return hit?0:1; });
lxCmd("gzip gunzip",function(sh,a,io,nm){ const L=opsL(sh.dv), un=nm==="gunzip"||a.indexOf("-d")>=0; let c=0; a.filter(function(x){ return x[0]!=="-"; }).forEach(function(x){ const p=sh.path(x); if(lxRead(sh.net,sh.dv,p)==null){ io.err("gzip: "+x+": No such file or directory"); c=1; return; }
    if(un){ if(!/\.gz$/.test(p)){ io.err("gzip: "+x+": unknown suffix -- ignored"); c=1; return; } const n=p.slice(0,-3); opsRename(sh.net,sh.dv,p,n); delete L.gz[n]; if(L.fsz[n]!=null) L.fsz[n]=L.fsz[n]*10; return; }
    if(/\.gz$/.test(p)){ io.err("gzip: "+x+" already has .gz suffix -- unchanged"); c=1; return; } if(opsFdOf(sh.dv,p)) {} const sz=opsSize(sh.net,sh.dv,p); opsRename(sh.net,sh.dv,p,p+".gz"); L.gz[p+".gz"]=1; if(sz>4096) L.fsz[p+".gz"]=Math.round(sz/10); }); return c; });

/* =====================================================================
   logrotate
   ===================================================================== */
var LR_CONF="# see \"man logrotate\" for details\n\n# global options do not affect preceding include directives\n\n# rotate log files weekly\nweekly\n\n# keep 4 weeks worth of backlogs\nrotate 4\n\n# create new (empty) log files after rotating old ones\ncreate\n\n# use date as a suffix of the rotated file\ndateext\n\n# uncomment this if you want your log files compressed\n#compress\n\n# packages drop log rotation information into this directory\ninclude /etc/logrotate.d\n\n# system-specific logs may be also be configured here.\n";
LX_FILES["/etc/logrotate.conf"]=LR_CONF;
LX_FILES["/etc/logrotate.d/rsyslog"]="/var/log/cron\n/var/log/maillog\n/var/log/messages\n/var/log/secure\n/var/log/spooler\n{\n    missingok\n    sharedscripts\n    postrotate\n        /usr/bin/systemctl -s HUP kill rsyslog.service >/dev/null 2>&1 || true\n    endscript\n}\n";
LX_FILES["/etc/logrotate.d/btmp"]="# no packages own btmp -- we'll rotate it here\n/var/log/btmp {\n    missingok\n    monthly\n    create 0660 root utmp\n    rotate 1\n}\n";
LX_FILES["/etc/logrotate.d/wtmp"]="# no packages own wtmp -- we'll rotate it here\n/var/log/wtmp {\n    missingok\n    monthly\n    create 0664 root utmp\n    minsize 1M\n    rotate 1\n}\n";
LX_FILES["/etc/logrotate.d/dnf"]="/var/log/hawkey.log {\n    missingok\n    notifempty\n    rotate 4\n    weekly\n    create\n}\n";
LX_FILES["/etc/logrotate.d/chrony"]="/var/log/chrony/*.log {\n    missingok\n    nocreate\n    sharedscripts\n    postrotate\n        /usr/bin/chronyc cyclelogs > /dev/null 2>&1 || true\n    endscript\n}\n";
LX_PKGFILES.httpd=LX_PKGFILES.httpd||{}; LX_PKGFILES.httpd["/etc/logrotate.d/httpd"]="# Note that logs are not compressed unless \"compress\" is configured,\n# which can be done either here or globally in /etc/logrotate.conf.\n/var/log/httpd/*log {\n    missingok\n    notifempty\n    sharedscripts\n    delaycompress\n    postrotate\n        /bin/systemctl reload httpd.service > /dev/null 2>/dev/null || true\n    endscript\n}\n";
LX_PKGDIRS.logrotate=(LX_PKGDIRS.logrotate||[]).concat(["/etc/logrotate.d","/var/lib/logrotate"]);
var LR_FLAGS="daily weekly monthly yearly hourly compress nocompress delaycompress nodelaycompress dateext nodateext dateyesterday missingok nomissingok notifempty ifempty copytruncate nocopytruncate copy nocopy nocreate sharedscripts nosharedscripts nomail noolddir createolddir nocreateolddir renamecopy norenamecopy shred noshred allowcompress";
var LR_ARGS="rotate size minsize maxsize maxage create su olddir dateformat include extension compresscmd uncompresscmd compressext compressoptions tabooext start mail mailfirst maillast shredcycles minage addextension";
function lrParse(text,file,G,err){ const blocks=[], lines=String(text).split("\n"); let cur=null, script=null, pend=[];
  const set=function(O,w,args,ln){ const k=w.toLowerCase();
    if(LR_FLAGS.split(" ").indexOf(k)>=0){ if(/^(daily|weekly|monthly|yearly|hourly)$/.test(k)) O.freq=k; else if(k==="nocreate") O.create=null; else if(/^no/.test(k)&&k!=="notifempty"&&k!=="nomail"&&k!=="noolddir") O[k.slice(2)]=false; else if(k==="notifempty") O.ifempty=false; else if(k==="ifempty") O.ifempty=true; else O[k]=true; return true; }
    if(LR_ARGS.split(" ").indexOf(k)>=0){ if(k==="rotate"){ if(!/^-?\d+$/.test(args[0]||"")){ err.push("error: "+file+":"+ln+" bad rotation count '"+(args[0]||"")+"'"); return true; } O.rotate=+args[0]; }
      else if(k==="size"||k==="minsize"||k==="maxsize"){ const v=opsParseSize(String(args[0]||"").replace(/k$/,"K")); if(v==null){ err.push("error: "+file+":"+ln+" unknown unit '"+(args[0]||"")+"'"); return true; } O[k]=v; if(k==="size") O.freq="size"; }
      else if(k==="create") O.create={mode:args[0]||null,o:args[1]||null,g:args[2]||null}; else if(k==="su") O.su={u:args[0],g:args[1]||args[0]};
      else if(k==="maxage") O.maxage=+args[0]; else if(k==="olddir") O.olddir=args[0]; else if(k==="dateformat") O.dateformat=args[0]; else if(k==="extension") O.extension=args[0]; else O[k]=args.join(" ");
      return true; }
    return false; };
  for(let i=0;i<lines.length;i++){ const raw=lines[i], ln=i+1, t=raw.replace(/^\s+|\s+$/g,""); if(script){ if(/^endscript$/.test(t)){ cur[script.k]=script.body.join("\n"); script=null; } else script.body.push(raw.replace(/^\s+/,"")); continue; }
    if(!t||t[0]==="#") continue; if(t==="}"){ if(!cur){ err.push("error: "+file+":"+ln+" unexpected }"); continue; } blocks.push(cur); cur=null; continue; }
    if(!cur&&(t[0]==="/"||t[0]==="\""||/\{\s*$/.test(t)&&/^[\/"~]/.test(t))){ const pats=t.replace(/\{\s*$/,"").trim().split(/\s+/).filter(Boolean).map(function(x){ return x.replace(/^"|"$/g,""); }); pend=pend.concat(pats); if(/\{\s*$/.test(t)){ cur={pats:pend,O:Object.assign({},G),file:file,line:ln}; pend=[]; } continue; }
    if(!cur&&t==="{"){ if(!pend.length){ err.push("error: "+file+":"+ln+" lines must begin with a keyword or a filename (possibly in double quotes)"); continue; } cur={pats:pend,O:Object.assign({},G),file:file,line:ln}; pend=[]; continue; }
    const w=t.split(/\s+/); if(cur&&/^(postrotate|prerotate|firstaction|lastaction|preremove)$/.test(w[0])){ script={k:w[0],body:[]}; continue; }
    if(!cur&&w[0]==="include"){ (G.__inc=G.__inc||[]).push({path:w[1],G:Object.assign({},G)}); continue; }
    if(!set(cur?cur.O:G,w[0],w.slice(1),ln)) err.push("error: "+file+":"+ln+" unknown option '"+w[0]+"' -- ignoring line"); }
  if(script) err.push("error: "+file+":"+lines.length+" prerotate, postrotate or preremove without endscript"); if(cur) err.push("error: "+file+":"+lines.length+" missing '}' at end of file"); return blocks; }
function lrLoad(net,dv,file,err,dbg){ const L=lxOf(dv), out=[]; const G0={rotate:0,create:null,freq:null,ifempty:true,missingok:false,dateext:false,compress:false};
  const readOne=function(f,G){ const t=lxRead(net,dv,f); if(t==null){ err.push("error: cannot stat "+f+": No such file or directory"); return; }
    const M=svMeta(L,f,false), m=parseInt(M.m,8); if(M.o!=="root"){ err.push("error: Ignoring "+lxBase(f)+" because the file owner is wrong (should be root or user with uid 0)."); return; } if(m&0o022){ err.push("error: Ignoring "+lxBase(f)+" because it is writable by group or others."); return; }
    dbg("reading config file "+f); const G2=Object.assign({},G); delete G2.__inc; const bl=lrParse(t,f,G2,err); bl.forEach(function(b){ out.push(b); });
    (G2.__inc||[]).forEach(function(inc){ const p=inc.path; if(lxIsDir(net,dv,p)){ dbg("including "+p); Object.keys(lxList(net,dv,p)).filter(function(n){ return !/(\.rpmsave|\.rpmorig|\.rpmnew|~|\.bak|\.swp|\.disabled)$/.test(n)&&n[0]!=="."; }).sort().forEach(function(n){ const G3=Object.assign({},inc.G); delete G3.__inc; readOne(p+"/"+n,G3); }); } else { const G3=Object.assign({},inc.G); delete G3.__inc; readOne(p,G3); } }); };
  if(lxIsDir(net,dv,file)){ Object.keys(lxList(net,dv,file)).sort().forEach(function(n){ readOne(file+"/"+n,G0); }); } else readOne(file,G0); return out; }
function lrGlob(net,dv,pat){ if(!/[*?\[]/.test(pat)) return lxRead(net,dv,pat)!=null?[pat]:[]; const dir=lxParent(pat), re=new RegExp("^"+lxBase(pat).replace(/[.+^${}()|\\]/g,"\\$&").replace(/\*/g,"[^/]*").replace(/\?/g,".")+"$");
  if(!lxIsDir(net,dv,dir)) return []; const Ls=lxList(net,dv,dir); return Object.keys(Ls).filter(function(n){ return Ls[n]!=="d"&&re.test(n); }).sort().map(function(n){ return dir+"/"+n; }); }
function lrState(net,dv,file){ const t=lxRead(net,dv,file)||"", S={}; t.split("\n").forEach(function(l){ const m=/^"(.+)"\s+(\d+)-(\d+)-(\d+)-(\d+):(\d+):(\d+)/.exec(l); if(m) S[m[1]]=Date.UTC(+m[2],+m[3]-1,+m[4],+m[5],+m[6],+m[7])-lxTzOf(lxOf(dv)).off*60000; }); return S; }
function lrStateText(L,S){ return "logrotate state -- version 2\n"+Object.keys(S).sort().map(function(p){ const d=lxDate(L,S[p]); return "\""+p+"\" "+d.getUTCFullYear()+"-"+(d.getUTCMonth()+1)+"-"+d.getUTCDate()+"-"+d.getUTCHours()+":"+d.getUTCMinutes()+":"+d.getUTCSeconds(); }).join("\n")+"\n"; }
function lrDue(L,O,last,now,size){ if(O.freq==="size"||O.size!=null&&!O.freq) return size>(O.size||0); const dl=lxDate(L,last), dn=lxDate(L,now); let due=false;
  if(O.freq==="hourly") due=Math.floor(now/3600000)!==Math.floor(last/3600000); else if(O.freq==="daily"||!O.freq) due=dl.toISOString().slice(0,10)!==dn.toISOString().slice(0,10);
  else if(O.freq==="weekly") due=now-last>=7*86400000||dn.getUTCDay()<dl.getUTCDay(); else if(O.freq==="monthly") due=dl.getUTCMonth()!==dn.getUTCMonth()||dl.getUTCFullYear()!==dn.getUTCFullYear(); else if(O.freq==="yearly") due=dl.getUTCFullYear()!==dn.getUTCFullYear();
  if(O.minsize!=null&&size<O.minsize) return false; if(O.maxsize!=null&&size>O.maxsize) return true; return due; }
function lrFreqText(O){ return O.freq==="size"?"":O.freq==="hourly"?"after 1 hours":O.freq==="weekly"?"weekly":O.freq==="monthly"?"monthly":O.freq==="yearly"?"yearly":"after 1 days"; }
/* run logrotate: o={debug,verbose,force,state,file,quiet}; resolves {code,out} */
function lrRun(sh,o){ const net=sh.net, dv=sh.dv, L=opsL(dv), out=[], err=[], now=Date.now(); const say=function(x){ if(o.debug||o.verbose) out.push(x); }, dbg=say;
  if(o.debug) out.push("warning: logrotate in debug mode does nothing except printing debug messages!  Consider using verbose mode (-v) instead if this is not what you want.","");
  const blocks=lrLoad(net,dv,o.file||"/etc/logrotate.conf",err,dbg); const stF=o.state||"/var/lib/logrotate/logrotate.status";
  say("Reading state from file: "+stF); const stTxt=lxRead(net,dv,stF); if(stTxt==null) say("error: error opening state file "+stF+": No such file or directory"); say("Allocating hash table for state file, size 64 entries");
  const S=lrState(net,dv,stF);
  const seen={}; blocks.forEach(function(b){ b.logs=[]; b.pats.forEach(function(pt){ const g=lrGlob(net,dv,pt); if(!g.length&&!b.O.missingok&&!/[*?]/.test(pt)) b.missing=(b.missing||[]).concat([pt]); g.forEach(function(p){ if(seen[p]){ err.push("error: "+b.file+":"+b.line+" duplicate log entry for "+p); return; } seen[p]=1; b.logs.push(p); }); }); });
  say(""); say("Handling "+blocks.length+" logs"); const runs=[]; const DIR=function(p){ return lxParent(p); };
  const shRun=function(script,user,arg){ return opsShellRun(net,dv,"root",script.replace(/\$1/g,arg||"")); };
  let chain=Promise.resolve();
  blocks.forEach(function(b){ chain=chain.then(function(){ const O=b.O; say(""); say("rotating pattern: "+b.pats.join(" ")+"  "+(O.freq==="size"?O.size+" bytes":lrFreqText(O))+" ("+O.rotate+" rotations)"); say((O.ifempty?"empty log files are rotated, ":"empty log files are not rotated, ")+(O.su?"switching euid to "+((svUser(L,O.su.u)||{uid:0}).uid)+" and egid to "+((svGroupOf(L,O.su.g)||{gid:0}).gid)+", ":"")+"old logs are removed");
      (b.missing||[]).forEach(function(p){ say("considering log "+p); err.push("error: stat of "+p+" failed: No such file or directory"); });
      const todo=[]; b.logs.forEach(function(p){ say("considering log "+p); const D=DIR(p), M=svMeta(L,D,true), m=parseInt(M.m,8);
        if(!O.su&&((m&0o002)||((m&0o020)&&M.g!=="root"))){ err.push("error: skipping \""+p+"\" because parent directory has insecure permissions (It's world writable or writable by group which is not \"root\") Set \"su\" directive in config file to tell logrotate which user/group should be used for rotation."); return; }
        const size=opsSize(net,dv,p), last=S[p]; const d=lxDate(L,now); say("  Now: "+d.toISOString().slice(0,16).replace("T"," ")); if(last!=null) say("  Last rotated at "+lxDate(L,last).toISOString().slice(0,16).replace("T"," "));
        if(last==null&&!o.force){ S[p]=now; say("  log does not need rotating (log has been rotated at "+d.toISOString().slice(0,16).replace("T"," ")+", which is less than a day ago)"); return; }
        if(!O.ifempty&&size===0){ say("  log does not need rotating (log is empty)"); return; }
        if(!o.force&&!lrDue(L,O,last,now,size)){ say("  log does not need rotating ("+(O.freq==="size"?"log size is below the 'size' threshold":"log has been rotated at "+lxDate(L,last).toISOString().slice(0,16).replace("T"," ")+", which is less than "+(O.freq==="weekly"?"a week":O.freq==="monthly"?"a month":O.freq==="hourly"?"an hour":"a day")+" ago")+")"); return; }
        say("  log needs rotating"); todo.push(p); });
      if(!todo.length) return;
      const pre=O.prerotate?(O.sharedscripts?shRun(O.prerotate,null,todo.join(" ")):Promise.resolve()):Promise.resolve();
      return pre.then(function(){ let c2=Promise.resolve(); todo.forEach(function(p){ c2=c2.then(function(){ return lrRotateOne(sh,p,O,S,now,say,err,o.debug).then(function(){ if(O.postrotate&&!O.sharedscripts){ say("running postrotate script"); if(!o.debug) return shRun(O.postrotate,null,p).then(function(r){ if(r.code) err.push("error: error running non-shared postrotate script for "+p+" of '"+b.pats.join(" ")+" '"); }); } }); }); });
        return c2.then(function(){ if(O.postrotate&&O.sharedscripts){ say("running postrotate script"); if(!o.debug) return shRun(O.postrotate,null,todo.join(" ")).then(function(r){ if(r.code) err.push("error: error running shared postrotate script for '"+b.pats.join(" ")+" '"); }); } }); }); }); });
  return chain.then(function(){ if(!o.debug){ if(!lxIsDir(net,dv,lxParent(stF))){ err.push("error: error creating output file "+stF+".tmp: No such file or directory"); } else { L.fs[stF]=lrStateText(L,S); svSetMeta(L,stF,{o:"root",g:"root",m:"644"}); } }
    return {code:err.length?1:0,out:out,err:err}; }); }
function lrRotateOne(sh,p,O,S,now,say,err,dry){ const net=sh.net, dv=sh.dv, L=opsL(dv), D=lxParent(p), ext=O.extension&&p.slice(-O.extension.length)===O.extension?O.extension:"", stem=ext?p.slice(0,-ext.length):p, odir=O.olddir?(O.olddir[0]==="/"?O.olddir:D+"/"+O.olddir):D, base=odir+"/"+lxBase(stem);
  const d=lxDate(L,O.dateyesterday?now-86400000:now), fmt=(O.dateformat||"-%Y%m%d").replace(/%Y/g,d.getUTCFullYear()).replace(/%m/g,p2(d.getUTCMonth()+1)).replace(/%d/g,p2(d.getUTCDate())).replace(/%H/g,p2(d.getUTCHours())).replace(/%s/g,Math.floor(now/1000));
  if(O.olddir&&!lxIsDir(net,dv,odir)){ err.push("error: "+odir+" (olddir for "+p+") does not exist"); return Promise.resolve(); }
  const gz=O.compress?".gz":""; say("rotating log "+p+", log->rotateCount is "+O.rotate);
  /* the old rotations of this log */
  const Ls=lxIsDir(net,dv,odir)?Object.keys(lxList(net,dv,odir)).map(function(n){ return odir+"/"+n; }):[], esc=lxBase(stem).replace(/[.+^${}()|[\]\\*?]/g,"\\$&"), ex=ext.replace(/[.+^${}()|[\]\\*?]/g,"\\$&");
  let target, olds;
  if(O.dateext){ say("dateext suffix '"+fmt+"'"); say("glob pattern '-[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]'"); target=base+fmt+ext; olds=Ls.filter(function(q){ return new RegExp("^"+esc+"-\\d{8}"+ex+"(\\.gz)?$").test(lxBase(q)); }).sort();
    if(lxRead(net,dv,target)!=null||lxRead(net,dv,target+gz)!=null&&gz){ err.push("error: destination "+target+(lxRead(net,dv,target)!=null?"":gz)+" already exists, skipping rotation"); return Promise.resolve(); } }
  else { target=base+".1"+ext; olds=Ls.filter(function(q){ return new RegExp("^"+esc+"\\.\\d+"+ex+"(\\.gz)?$").test(lxBase(q)); }).sort(function(a,b){ return +/\.(\d+)/.exec(lxBase(b).slice(lxBase(stem).length))[1]- +/\.(\d+)/.exec(lxBase(a).slice(lxBase(stem).length))[1]; }); }
  if(dry){ if(O.copytruncate) say("copying "+p+" to "+target); else say("renaming "+p+" to "+target); if(O.create&&!O.copytruncate) say("creating new "+p+" mode = 0"+(O.create.mode||svMeta(L,p,false).m).replace(/^0/,"")+" uid = "+((svUser(L,O.create.o||svMeta(L,p,false).o)||{uid:0}).uid)+" gid = "+((svGroupOf(L,O.create.g||svMeta(L,p,false).g)||{gid:0}).gid)); if(O.copytruncate) say("truncating "+p);
    if(O.rotate>=0&&olds.length+1>O.rotate) olds.slice(0,olds.length+1-O.rotate).forEach(function(q){ say("removing old log "+q); }); return Promise.resolve(); }
  opsFlush(net,dv);
  /* numbered: shift .N -> .N+1 */
  if(!O.dateext){ olds.forEach(function(q){ const m=new RegExp("^(.*\\.)(\\d+)("+ex+"(?:\\.gz)?)$").exec(q); if(!m) return; const n=+m[2]; if(n>=O.rotate){ say("removing old log "+q); lxRm(net,dv,q); return; } const nq=m[1]+(n+1)+m[3]; say("renaming "+q+" to "+nq); opsRename(net,dv,q,nq); }); }
  const M=Object.assign({},svMeta(L,p,false)), rt=lxRt(net,dv.id), rtLog=rt.files[p]!=null&&L.fs[p]==null||/^\/var\/log\/(messages|secure|cron|maillog|spooler|boot\.log|dnf\.log)$/.test(p)&&L.fs[p]==null;
  if(O.copytruncate){ say("copying "+p+" to "+target); const t=lxRead(net,dv,p)||""; L.fs[target]=t; if(L.fsz[p]!=null) L.fsz[target]=L.fsz[p]; L.fmt[target]=now; svSetMeta(L,target,M); say("truncating "+p); if(rtLog) rt.files[p]=[]; else L.fs[p]=""; delete L.fsz[p]; L.fmt[p]=now; }
  else { say("renaming "+p+" to "+target); opsRename(net,dv,p,target);
    if(O.create){ const C=O.create, mode=(C.mode||M.m||"644").replace(/^0(?=\d{3})/,""), ow=C.o||M.o, gr=C.g||M.g; if(C.o&&!svUser(L,C.o)){ err.push("error: "+p+": unknown user '"+C.o+"'"); } else { if(rtLog) rt.files[p]=[]; else L.fs[p]=""; L.fmt[p]=now; svSetMeta(L,p,{o:ow,g:gr,m:mode}); say("creating new "+p+" mode = 0"+mode+" uid = "+((svUser(L,ow)||{uid:0}).uid)+" gid = "+((svGroupOf(L,gr)||{gid:0}).gid)); } } }
  /* compress */
  const zip=function(q){ if(!q||L.gz[q]||lxRead(net,dv,q)==null) return; say("compressing log with: /bin/gzip"); const sz=opsSize(net,dv,q); opsRename(net,dv,q,q+".gz"); L.gz[q+".gz"]=1; L.fsz[q+".gz"]=Math.max(20,Math.round(sz/10)); };
  if(O.compress){ if(O.delaycompress){ const prev=O.dateext?olds.filter(function(q){ return !/\.gz$/.test(q); }).slice(-1)[0]:(lxRead(net,dv,base+".2"+ext)!=null?base+".2"+ext:null); zip(prev); } else zip(target); }
  /* remove the old ones */
  if(O.dateext){ const all=Ls.concat([target]).filter(function(q,i,A){ return A.indexOf(q)===i; }).map(function(q){ return lxRead(net,dv,q)!=null?q:lxRead(net,dv,q+".gz")!=null?q+".gz":null; }).filter(Boolean).filter(function(q){ return new RegExp("^"+esc+"-\\d{8}"+ex+"(\\.gz)?$").test(lxBase(q)); }).sort();
    const drop=O.rotate>=0?all.slice(0,Math.max(0,all.length-O.rotate)):[]; drop.forEach(function(q){ say("removing old log "+q); lxRm(net,dv,q); }); }
  if(O.maxage){ Ls.forEach(function(q){ if(lxRead(net,dv,q)!=null&&q!==target&&new RegExp("^"+esc+"(-\\d{8}|\\.\\d+)").test(lxBase(q))&&now-(L.fmt[q]||now)>O.maxage*86400000){ say("removing old log "+q); lxRm(net,dv,q); } }); }
  S[p]=now; return Promise.resolve(); }
/* run a shell snippet on a server as some user: {code,out} */
function opsShellRun(net,dv,user,text){ const L=lxOf(dv), U=svUser(L,user)||{home:"/root"}; const sh=new LxShell(net,dv.id,{remote:true}); sh.silent=true; sh.noHist=true; sh.svUser=user==="root"?undefined:user; sh.cwd=U.home||"/"; const out=[];
  sh.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ out.push(l); }); }; const keep=typeof SV_CUR!=="undefined"?SV_CUR:null; SV_CUR=sh;
  const C=bashCtx(sh,{out:function(Lx){ Lx.forEach(function(l){ out.push(l); }); },err:function(Lx){ [].concat(Lx).forEach(function(l){ out.push(l); }); },stdin:bashIn(""),name:"/bin/sh",tty:false});
  let pr; try{ pr=bashRun(C,bashParseText(text)); }catch(er){ out.push("/bin/sh: "+(er.msg||er.message)); pr=Promise.resolve(2); }
  return Promise.resolve(pr).catch(function(er){ if(er instanceof bashFlow) return er.code; out.push("/bin/sh: "+(er&&(er.msg||er.message))); return 1; }).then(function(code){ SV_CUR=keep; return {code:code||0,out:out}; }); }
lxCmd("logrotate",function(sh,a,io){ if(!lxHas(sh.L,"logrotate")){ io.err("-bash: logrotate: command not found"); return 127; } const o={}; let file=null;
  for(let i=0;i<a.length;i++){ const x=a[i]; if(x==="-d"||x==="--debug") o.debug=true; else if(x==="-v"||x==="--verbose") o.verbose=true; else if(x==="-f"||x==="--force") o.force=true; else if(x==="-s"||x==="--state") o.state=sh.path(a[++i]); else if(/^--state=/.test(x)) o.state=sh.path(x.slice(8)); else if(/^-[dvf]+$/.test(x)){ if(/d/.test(x)) o.debug=true; if(/v/.test(x)) o.verbose=true; if(/f/.test(x)) o.force=true; } else if(x==="-?"||x==="--help"||x==="--usage"){ io.out("Usage: logrotate [-dfv?] [-d|--debug] [-f|--force] [-m|--mail=command] [-s|--state=statefile] [-v|--verbose] [-l|--log=logfile] [--version] [-?|--help] [--usage] [OPTION...] <configfile>"); return 0; } else if(x[0]!=="-") file=sh.path(x); }
  if(!file){ io.err("logrotate 3.18.0 - Copyright (C) 1995-2001 Red Hat, Inc.\nThis may be freely redistributed under the terms of the GNU General Public License\n\nUsage: logrotate [OPTION...] <configfile>"); return 1; }
  if(!svRoot(sh)&&!o.state){ io.err("error: error opening state file /var/lib/logrotate/logrotate.status: Permission denied"); return 1; }
  o.file=file; return lrRun(sh,o).then(function(r){ if(r.out.length) io.out(r.out); if(r.err.length) io.err(r.err); return r.code; }); });
