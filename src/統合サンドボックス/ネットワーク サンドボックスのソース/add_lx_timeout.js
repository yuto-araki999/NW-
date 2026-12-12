/* ---------- timeout（coreutils）と、bash の /dev/tcp/ホスト/ポート ----------
   よく使う形：timeout 3 bash -c "</dev/tcp/10.0.0.5/22" && echo open
               timeout 3 bash -c 'echo > /dev/tcp/db.example/3306'; echo rc=$?
   つながる → 0、拒否（RST）→ bash が「connect: Connection refused」で 1、届かない（フィルター）→ 期限切れで timeout が 124 */
function lxTcpTry(sh,host,port){ let ip=lxResolve(sh.net,sh.dv,host); if(ip==null&&typeof lxResolveDns==="function") ip=lxResolveDns(sh.net,sh.dv,host); if(ip==null) return {res:"name"};
  sh.net.recompute(); const f=sh.net.flow(sh.dv.id,ip,+port,true); if(f&&f.ok) return {res:"ok"}; const w=svWhy(f); return {res:(w==="refused")?"refused":"timeout"}; }
function lxDurSec(s){ const m=/^(\d+(?:\.\d+)?)([smhd]?)$/.exec(String(s||"")); if(!m) return null; return +m[1]*({"":1,s:1,m:60,h:3600,d:86400}[m[2]]); }
lxCmd("timeout",function(sh,a,io){ let i=0, pres=false; for(;i<a.length;i++){ const x=a[i]; if(x==="-s"||x==="--signal"||x==="-k"||x==="--kill-after"){ i++; continue; } if(/^(--signal=|--kill-after=|-s.|-k.)/.test(x)) continue; if(x==="--preserve-status"){ pres=true; continue; } if(x==="--foreground"||x==="-v"||x==="--verbose") continue; if(x==="--"){ i++; break; } break; }
  const dur=lxDurSec(a[i]); if(a[i]==null){ io.err(["timeout: missing operand","Try 'timeout --help' for more information."]); return 125; } if(dur==null){ io.err(["timeout: invalid time interval '"+a[i]+"'","Try 'timeout --help' for more information."]); return 125; }
  const cmd=a.slice(i+1); if(!cmd.length){ io.err(["timeout: missing operand","Try 'timeout --help' for more information."]); return 125; }
  if(/^(\/usr)?(\/bin\/)?(bash|sh)$/.test(cmd[0])&&cmd[1]==="-c"&&cmd[2]!=null){ const sc=String(cmd[2]), m=/(<|>>?)\s*\/dev\/tcp\/([^\/\s"']+)\/(\d+)/.exec(sc);
    if(m){ const t=lxTcpTry(sh,m[2],m[3]), pre="bash: line 1: ", dev="/dev/tcp/"+m[2]+"/"+m[3];
      if(t.res==="name"){ io.err([pre+m[2]+": Name or service not known",pre+dev+": Invalid argument"]); return 1; }
      if(t.res==="refused"){ io.err([pre+"connect: Connection refused",pre+dev+": Connection refused"]); return 1; }
      if(t.res==="timeout") return lxSleep(sh,Math.min(dur,5)*1000).then(function(){ return pres?143:124; });
      const rest=sc.replace(m[0],m[1]==="<"?"</dev/null":m[1]+"/dev/null"); return bashDelegate(bashCtx(sh,{out:function(L){ io.out(L); },err:function(L){ io.err(L); }}),rest,null); } }
  const fn=LX_CMDS[cmd[0]]; if(!fn){ io.err("timeout: failed to run command '"+cmd[0]+"': No such file or directory"); return 127; }
  const line=cmd.map(function(x){ return /[\s"'$`|&;<>()]/.test(x)?"'"+String(x).replace(/'/g,"'\\''")+"'":x; }).join(" ");
  return bashDelegate(bashCtx(sh,{out:function(L){ io.out(L); },err:function(L){ io.err(L); }}),line,null); });
