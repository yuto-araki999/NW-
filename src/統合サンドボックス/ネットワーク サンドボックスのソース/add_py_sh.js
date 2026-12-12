/* ===================================================================================================
   Python on the Linux servers: python3 / pip3 commands, the host binding (files, input, sleep, subprocess).
   =================================================================================================== */
LX_PKG["python3-pip"]={v:"21.2.3-8.el9",r:"appstream",deps:["python3-setuptools"],sum:"A tool for installing and managing Python packages"};
LX_PKG["python3-setuptools"]=LX_PKG["python3-setuptools"]||{v:"53.0.0-12.el9_4.1",r:"baseos",sum:"Easily build and distribute Python packages"};
/* PyPI packages that can be installed (version, dependencies, wheel size) */
var PY_PIP={
  netmiko:{v:"4.5.0",deps:["paramiko","scp","textfsm","ntc-templates","pyserial","pyyaml","rich"],kb:225},
  paramiko:{v:"3.5.0",deps:["bcrypt","cryptography","pynacl"],kb:227}, scp:{v:"0.15.0",deps:["paramiko"],kb:9}, textfsm:{v:"1.1.3",deps:["six","future"],kb:44},
  "ntc-templates":{v:"7.5.0",deps:["textfsm"],kb:403,whl:"ntc_templates"}, pyserial:{v:"3.5",deps:[],kb:90}, pyyaml:{v:"6.0.2",deps:[],kb:737,whl:"PyYAML",rpm:"python3-pyyaml"}, rich:{v:"13.9.4",deps:["markdown-it-py","pygments","typing-extensions"],kb:242},
  bcrypt:{v:"4.2.1",deps:[],kb:278}, cryptography:{v:"44.0.0",deps:["cffi"],kb:4209,rpm:"python3-cryptography"}, pynacl:{v:"1.5.0",deps:["cffi"],kb:856,whl:"PyNaCl"}, cffi:{v:"1.17.1",deps:["pycparser"],kb:445}, pycparser:{v:"2.22",deps:[],kb:117},
  six:{v:"1.17.0",deps:[],kb:11}, future:{v:"1.0.0",deps:[],kb:491}, "markdown-it-py":{v:"3.0.0",deps:["mdurl"],kb:87}, mdurl:{v:"0.1.2",deps:[],kb:10}, pygments:{v:"2.18.0",deps:[],kb:1205,whl:"Pygments"}, "typing-extensions":{v:"4.12.2",deps:[],kb:37,whl:"typing_extensions"},
  requests:{v:"2.32.3",deps:["charset-normalizer","idna","urllib3","certifi"],kb:64}, "charset-normalizer":{v:"3.4.0",deps:[],kb:142,whl:"charset_normalizer"}, idna:{v:"3.10",deps:[],kb:70}, urllib3:{v:"2.2.3",deps:[],kb:126}, certifi:{v:"2024.12.14",deps:[],kb:164},
  ncclient:{v:"0.6.16",deps:["paramiko","lxml"],kb:131}, lxml:{v:"5.3.0",deps:[],kb:4967},
  jinja2:{v:"3.1.4",deps:["markupsafe"],kb:133,whl:"Jinja2",rpm:"python3-jinja2"}, markupsafe:{v:"3.0.2",deps:[],kb:20,whl:"MarkupSafe"},
  xmltodict:{v:"0.14.2",deps:[],kb:10}, pandas:null, napalm:null, pyats:null, nornir:null };
var PY_PIP_ALIAS={"pyyaml":"pyyaml","yaml":null,"jinja2":"jinja2","ntc_templates":"ntc-templates","markupsafe":"markupsafe","typing_extensions":"typing-extensions","charset_normalizer":"charset-normalizer","pynacl":"pynacl"};
/* which import name needs which installed distribution */
PY.PKG_OF={netmiko:"netmiko",paramiko:"paramiko",requests:"requests",urllib3:"urllib3",ncclient:"ncclient",jinja2:"jinja2",yaml:"pyyaml",xmltodict:"xmltodict",textfsm:"textfsm",ntc_templates:"ntc-templates",lxml:"lxml",markupsafe:"markupsafe",serial:"pyserial",scp:"scp",rich:"rich"};
function pyPipOf(L){ return L.pip||(L.pip={}); }
function pyHasPkg(L,name){ const P=PY_PIP[name]; if(pyPipOf(L)[name]) return true; if(P&&P.rpm&&lxHas(L,P.rpm)) return true; return false; }
function pyPkgVer(L,name){ const p=pyPipOf(L)[name]; if(p) return p; const P=PY_PIP[name]; if(P&&P.rpm&&lxHas(L,P.rpm)) return LX_PKG[P.rpm].v.replace(/-.*$/,""); return null; }
function pyPkgLoc(L,name){ return pyPipOf(L)[name]?"/usr/local/lib/python3.9/site-packages":"/usr/lib/python3.9/site-packages"; }
/* host binding for the interpreter */
function pyHost(sh,io,o){ const net=sh.net, dv=sh.dv, L=sh.L; let cwd=sh.cwd; o=o||{};
  const H={ print:function(l){ io.out(l); }, eprint:function(l){ io.err(l); }, abspath:function(p){ return lxNorm(String(p).replace(/^~(?=\/|$)/,"/root"),cwd); },
    readFile:function(p){ if(lxIsDir(net,dv,p)) return null; const t=lxRead(net,dv,p); return t==null?null:String(t); }, writeFile:function(p,t){ lxWrite(net,dv,p,t); },
    isdir:function(p){ return lxIsDir(net,dv,p); }, listdir:function(p){ return Object.keys(lxList(net,dv,p)).sort(); },
    mkdir:function(p){ const D=L.dirs||(L.dirs=[]); let q=p; while(q&&q!=="/"&&D.indexOf(q)<0&&!lxIsDir(net,dv,q)){ D.push(q); q=lxParent(q); } },
    remove:function(p,tree){ if(tree){ const pre=p+"/"; Object.keys(L.fs).forEach(function(f){ if(f.indexOf(pre)===0) delete L.fs[f]; }); L.dirs=(L.dirs||[]).filter(function(d){ return d!==p&&d.indexOf(pre)!==0; }); return; } lxRm(net,dv,p); },
    cwd:function(){ return cwd; }, chdir:function(p){ cwd=p; }, env:Object.assign({HOME:"/root",USER:"root",LOGNAME:"root",SHELL:"/bin/bash",PATH:"/root/.local/bin:/root/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin",LANG:"ja_JP.UTF-8",PWD:sh.cwd},L.env||{},sh.vars||{}), home:"/root",
    now:function(){ return Date.now(); }, sleep:function(ms){ return sleep(sh,ms); }, aborted:function(){ return !!sh.abort; }, pid:3000+(h32(L.host)%2000),
    input:function(prompt,secret){ return new Promise(function(res){ if(o.stdin!=null){ const lines=o.stdin; if(!lines.length){ res(null); return; } io.out(prompt); res(lines.shift()); return; } sh.ask(prompt,function(v){ res(v); },!!secret); if(sh.pend) sh.pend.cancel=function(){ res(null); }; }); },
    hasPkg:function(n){ return pyHasPkg(L,n); },
    system:function(cmd,live){ const r=new LxShell(net,dv.id,{remote:true}); r.cwd=cwd; r.silent=sh.silent; const cap=[]; r.print=function(x){ (Array.isArray(x)?x:String(x).split("\n")).forEach(function(l){ if(live) io.out(l); else cap.push(l); }); };
      return new Promise(function(res){ r.run(cmd,null); let w=0; (function wait(){ if(r.busy&&w++<4000){ setTimeout(wait,15); return; } res({rc:r.code||0,out:cap,err:[]}); })(); }); },
    findLocalModule:function(name){ const p=lxNorm(name+".py",o.scriptDir||cwd); const t=lxRead(net,dv,p); return t!=null?{path:p,text:String(t)}:null; },
    sh:sh, net:net, dv:dv };
  return H; }
/* python3 */
function pyVersionLines(){ return ["Python 3.9.18"]; }
lxCmd("python3 python python3.9",function(sh,a,io,nm){ if(nm==="python"&&!lxHas(sh.L,"python-unversioned-command")){ io.err("-bash: python: command not found"); return 127; }
  if(a[0]==="-V"||a[0]==="--version"){ io.out(pyVersionLines()); return 0; }
  let i=0; while(a[i]==="-u"||a[i]==="-B"||a[i]==="-q") i++;
  if(a[i]==="-m"){ const mod=a[i+1], rest=a.slice(i+2); if(mod==="pip") return pyPip(sh,rest,io); if(mod==="venv"){ return pyVenv(sh,rest,io); } if(mod==="json.tool") return pyJsonTool(sh,rest,io,a);
    if(mod==="http.server"){ io.err("（このシミュレーターでは python3 -m http.server は省略しています。httpd を使います）"); return 1; } io.err("/usr/bin/python3: No module named "+mod); return 1; }
  if(a[i]==="-c"){ const code=a[i+1]; if(code==null){ io.err("Argument expected for the -c option"); return 2; } return pyRun(sh,io,code,"<string>",["-c"].concat(a.slice(i+2)),{noFile:true}); }
  if(a[i]==null){ if(io.stdin!=null&&io.stdin!==""){ return pyRun(sh,io,String(io.stdin),"<stdin>",["-"],{noFile:true}); } return pyRepl(sh,io); }
  const f=sh.path(a[i]); const t=lxRead(sh.net,sh.dv,f);
  if(lxIsDir(sh.net,sh.dv,f)){ io.err("/usr/bin/python3: can't find '__main__' module in '"+a[i]+"'"); return 1; }
  if(t==null){ io.err("python3: can't open file '"+f+"': [Errno 2] No such file or directory"); return 2; }
  return pyRun(sh,io,String(t),f,[a[i]].concat(a.slice(i+1)),{scriptDir:lxParent(f)}); });
async function pyRun(sh,io,code,file,argv,o){ const H=pyHost(sh,io,o); const rt=new PY.Runtime(H); rt.sh=sh;
  sh.busy=true; let rc; try{ rc=await rt.runMain(code,file,argv); }catch(e){ io.err("Traceback (most recent call last):\nRuntimeError: "+(e&&e.message)); if(typeof console!=="undefined") console.error(e); rc=1; }
  if(rt.onExit) for(const f of rt.onExit) try{ await f(); }catch(e){}
  return rc; }
/* interactive interpreter */
function pyRepl(sh,io){ const H=pyHost(sh,io); const rt=new PY.Runtime(H); rt.sh=sh; rt.mainFile="<stdin>"; rt.mainLines=[]; const sc=new PY.Scope(null,null,"module"); sc.v.set("__name__","__main__"); rt.mainScope=sc; rt.frames=[{file:"<stdin>",name:"<module>",line:1,lines:[]}];
  io.out(["Python 3.9.18 (main, Jan 24 2024, 00:00:00) ","[GCC 11.4.1 20231218 (Red Hat 11.4.1-3)] on linux",'Type "help", "copyright", "credits" or "license" for more information.']);
  return new Promise(function(done){ let buf=[];
    const more=function(src){ if(!buf.length) return /:\s*(#.*)?$/.test(src)||/\\$/.test(src)||openBr(src); return src.trim()!==""; };
    const openBr=function(s){ let d=0, q=null; for(const c of s){ if(q){ if(c===q) q=null; continue; } if(c==="'"||c==='"'){ q=c; continue; } if("([{".indexOf(c)>=0) d++; if(")]}".indexOf(c)>=0) d--; } return d>0; };
    const ask=function(){ sh.ask(buf.length?"... ":">>> ",async function(line){ if(line==null){ done(0); return; }
        if(more(line)){ buf.push(line); ask(); return; } if(buf.length) buf.push(line); const src=buf.length?buf.join("\n"):line; buf=[]; if(!src.trim()){ ask(); return; }
        rt.mainLines=src.split("\n"); rt.frames[0].lines=rt.mainLines;
        try{ let body; try{ body=PY.parse(src+"\n"); }catch(e){ if(e instanceof PY.SyntaxErr){ io.err(PY.fmtSyntax("<stdin>",e)); ask(); return; } throw e; }
          if(body.length===1&&body[0].t==="Expr"){ const v=await rt.eval(body[0].value,sc); if(v!=null){ rt.write((await rt.reprA(v))+"\n"); } sc.v.set("_",v); }
          else await rt.execBlock(body,sc); rt.flush(); }
        catch(e){ const t=rt.wrapJs(e); rt.flush(); if(t instanceof PY.Throw&&PY.isSub(t.inst.cls,PY.EX.SystemExit)){ done(0); return; } if(t instanceof PY.Throw){ t.tb.unshift({file:"<stdin>",name:"<module>",line:rt.frames[0].line,lines:rt.mainLines}); io.err(rt.formatTb(t)); } }
        ask(); }); if(sh.pend) sh.pend.cancel=function(){ done(0); }; };
    ask(); }); }
/* python3 -m json.tool */
function pyJsonTool(sh,rest,io){ const f=rest.filter(function(x){ return !/^--/.test(x); })[0]; let t; if(f){ t=lxRead(sh.net,sh.dv,sh.path(f)); if(t==null){ io.err("[Errno 2] No such file or directory: '"+f+"'"); return 1; } } else t=io.stdin||"";
  try{ const v=PY.jsonLoads(String(t)); const rt=new PY.Runtime(pyHost(sh,io)); return PY.jsonDumps(rt,v,{indent:4,sort_keys:rest.indexOf("--sort-keys")>=0,ensure_ascii:false}).then(function(s){ io.out(s.split("\n")); return 0; }); }
  catch(e){ const m=e instanceof PY.Throw?PY.str(e.inst):String(e); io.err(m); return 1; } }
/* python3 -m venv DIR (only creates the directory; this simulator runs packages from the system site-packages) */
function pyVenv(sh,rest,io){ const d=rest.filter(function(x){ return !/^-/.test(x); })[0]; if(!d){ io.err("usage: venv [-h] [--system-site-packages] [--symlinks | --copies] [--clear] [--upgrade] [--without-pip] [--prompt PROMPT] [--upgrade-deps] ENV_DIR [ENV_DIR ...]","venv: error: the following arguments are required: ENV_DIR"); return 2; }
  const p=sh.path(d), L=sh.L; L.dirs=L.dirs||[]; [p,p+"/bin",p+"/lib",p+"/lib/python3.9",p+"/lib/python3.9/site-packages",p+"/include"].forEach(function(x){ if(L.dirs.indexOf(x)<0) L.dirs.push(x); });
  lxWrite(sh.net,sh.dv,p+"/pyvenv.cfg","home = /usr/bin\ninclude-system-site-packages = false\nversion = 3.9.18\n"); lxWrite(sh.net,sh.dv,p+"/bin/activate","# This file must be used with \"source bin/activate\" *from bash*\nVIRTUAL_ENV=\""+p+"\"\nexport VIRTUAL_ENV\n"); return 0; }
/* pip */
function pyPipNorm(n){ n=String(n).toLowerCase().replace(/_/g,"-"); return n; }
lxCmd("pip3 pip pip3.9",function(sh,a,io,nm){ if(!lxHas(sh.L,"python3-pip")){ io.err("-bash: "+nm+": command not found"); return 127; } return pyPip(sh,a,io); });
async function pyPip(sh,a,io){ const L=sh.L, P=pyPipOf(L); if(!lxHas(L,"python3-pip")){ io.err("/usr/bin/python3: No module named pip"); return 1; }
  const sub=a[0], rest=a.slice(1).filter(function(x){ return x!=="--user"&&x!=="-q"&&x!=="--quiet"&&x!=="--no-cache-dir"; }); const quiet=a.indexOf("-q")>=0||a.indexOf("--quiet")>=0;
  const rootWarn="WARNING: Running pip as the 'root' user can result in broken permissions and conflicting behaviour with the system package manager. It is recommended to use a virtual environment instead: https://pip.pypa.io/warnings/venv";
  if(sub==="--version"||sub==="-V"){ io.out("pip 21.2.3 from /usr/lib/python3.9/site-packages/pip (python 3.9)"); return 0; }
  if(!sub||sub==="help"||sub==="-h"||sub==="--help"){ io.out(["","Usage:   ","  pip3 <command> [options]","","Commands:","  install                     Install packages.","  uninstall                   Uninstall packages.","  freeze                      Output installed packages in requirements format.","  list                        List installed packages.","  show                        Show information about installed packages.",""]); return 0; }
  if(sub==="list"||sub==="freeze"){ const all={}; Object.keys(PY_PIP).forEach(function(n){ const v=pyPkgVer(L,n); if(v) all[(PY_PIP[n]&&PY_PIP[n].whl)||n]=v; }); ["pip","setuptools"].forEach(function(n){ all[n]=n==="pip"?"21.2.3":"53.0.0"; });
    const names=Object.keys(all).sort(function(x,y){ return x.toLowerCase()<y.toLowerCase()?-1:1; });
    if(sub==="freeze"){ io.out(names.filter(function(n){ return n!=="pip"&&n!=="setuptools"; }).map(function(n){ return n+"=="+all[n]; })); return 0; }
    const w=Math.max(7,...names.map(function(n){ return n.length; })); io.out(["Package".padEnd(w)+" Version","-".repeat(w)+" "+"-".repeat(10)].concat(names.map(function(n){ return n.padEnd(w)+" "+all[n]; }))); return 0; }
  if(sub==="show"){ let rc=0; const out=[]; rest.forEach(function(n0,k){ const n=pyPipNorm(n0), D=PY_PIP[n]; const v=D?pyPkgVer(L,n):null; if(!v){ io.err("WARNING: Package(s) not found: "+n0); rc=1; return; } if(out.length) out.push("---");
      out.push("Name: "+(D.whl||n),"Version: "+v,"Summary: "+({netmiko:"Multi-vendor library to simplify legacy CLI connections to network devices",requests:"Python HTTP for Humans.",ncclient:"Python library for NETCONF clients",jinja2:"A very fast and expressive template engine.",pyyaml:"YAML parser and emitter for Python",xmltodict:"Makes working with XML feel like you are working with JSON",paramiko:"SSH2 protocol library",textfsm:"Python module for parsing semi-structured text into python tables."}[n]||""),"Home-page: ","Author: ","License: ","Location: "+pyPkgLoc(L,n),"Requires: "+(D.deps||[]).map(function(d){ return (PY_PIP[d]&&PY_PIP[d].whl)||d; }).join(", "),"Required-by: "+Object.keys(PY_PIP).filter(function(x){ return PY_PIP[x]&&(PY_PIP[x].deps||[]).indexOf(n)>=0&&pyPkgVer(L,x); }).join(", ")); }); io.out(out); return rc; }
  if(sub==="uninstall"){ const yes=rest.indexOf("-y")>=0||rest.indexOf("--yes")>=0; const names=rest.filter(function(x){ return !/^-/.test(x); }).map(pyPipNorm); for(const n of names){ if(!P[n]){ io.out("WARNING: Skipping "+n+" as it is not installed."); continue; } io.out(["Found existing installation: "+((PY_PIP[n]&&PY_PIP[n].whl)||n)+" "+P[n],"Uninstalling "+((PY_PIP[n]&&PY_PIP[n].whl)||n)+"-"+P[n]+":","  Successfully uninstalled "+((PY_PIP[n]&&PY_PIP[n].whl)||n)+"-"+P[n]]); delete P[n]; } if(names.length) io.out(rootWarn); return 0; }
  if(sub!=="install"){ io.err("ERROR: unknown command \""+sub+"\""); return 1; }
  let want=[]; for(let i=0;i<rest.length;i++){ const x=rest[i]; if(x==="-r"||x==="--requirement"){ const f=sh.path(rest[++i]||""); const t=lxRead(sh.net,sh.dv,f); if(t==null){ io.err("ERROR: Could not open requirements file: [Errno 2] No such file or directory: '"+rest[i]+"'"); return 1; } String(t).split("\n").forEach(function(l){ l=l.replace(/#.*/,"").trim(); if(l) want.push(l); }); continue; } if(x==="-U"||x==="--upgrade") continue; if(/^-/.test(x)) continue; want.push(x); }
  if(!want.length){ io.err("ERROR: You must give at least one requirement to install (see \"pip help install\")"); return 1; }
  const out=[], todo=[], seen={};
  const add=function(spec,parent){ const m=/^([A-Za-z0-9_.\-]+)\s*(?:\[[^\]]*\])?\s*(?:(==|>=|<=|~=|>|<)\s*([\w.]+))?/.exec(spec); if(!m) return true; const n=pyPipNorm(m[1]); if(seen[n]) return true; seen[n]=1; const D=PY_PIP[n];
    if(D===undefined||D===null){ if(!parent){ out.push("ERROR: Could not find a version that satisfies the requirement "+spec+" (from versions: none)","ERROR: No matching distribution found for "+spec); return false; } return true; }
    if(m[2]==="=="&&m[3]!==D.v&&!(D.alt||[]).includes(m[3])){ out.push("ERROR: Could not find a version that satisfies the requirement "+spec+" (from versions: "+D.v+")","ERROR: No matching distribution found for "+spec); return false; }
    const have=pyPkgVer(L,n); const disp=(D.whl||n);
    if(have){ out.push("Requirement already satisfied: "+(parent?n:spec)+(parent?"":"")+" in "+pyPkgLoc(L,n)+(parent?" (from "+parent+")":"")+" ("+have+")"); }
    else { out.push("Collecting "+(parent?n:spec)+(parent?"":""),"  Downloading "+disp.replace(/-/g,"_")+"-"+D.v+"-py3-none-any.whl ("+(D.kb>=1000?(D.kb/1000).toFixed(1)+" MB":D.kb+" kB")+")"); todo.push(n); }
    (D.deps||[]).forEach(function(d){ if(!seen[pyPipNorm(d)]) add(d,disp); }); return true; };
  for(const w of want){ if(!add(w,null)){ io.out(out); return 1; } }
  if(!quiet) io.out(out); await sleep(sh,300+todo.length*120);
  if(todo.length){ const names=todo.slice().reverse().map(function(n){ return (PY_PIP[n].whl||n); }); if(!quiet) io.out("Installing collected packages: "+names.join(", ")); todo.forEach(function(n){ P[n]=PY_PIP[n].v; });
    if(!quiet) io.out("Successfully installed "+todo.slice().reverse().map(function(n){ return (PY_PIP[n].whl||n)+"-"+PY_PIP[n].v; }).join(" ")); }
  io.out(rootWarn); return 0; }
