/* =====================================================================
   V43 ENGINE — 自動化トラック（お題 285〜288：構成をコードにする）
     ・Linux の diff（diffutils）：通常の形・-u（unified）・-r（ディレクトリ）・-q、終了コード 0／1／2
     ・Ansible の delegate_to: localhost（ネットワーク機器の結果を、コントロールノードのファイルに書く）
   ===================================================================== */
function autLcs(a,b){ const n=a.length, m=b.length, W=m+1, T=new Uint32Array((n+1)*(m+1));
  for(let i=n-1;i>=0;i--) for(let j=m-1;j>=0;j--) T[i*W+j]=a[i]===b[j]?T[(i+1)*W+j+1]+1:Math.max(T[(i+1)*W+j],T[i*W+j+1]);
  const ops=[]; let i=0, j=0; while(i<n&&j<m){ if(a[i]===b[j]){ ops.push(["=",i,j]); i++; j++; } else if(T[(i+1)*W+j]>=T[i*W+j+1]){ ops.push(["-",i,j]); i++; } else { ops.push(["+",i,j]); j++; } }
  while(i<n){ ops.push(["-",i,j]); i++; } while(j<m){ ops.push(["+",i,j]); j++; } return ops; }
function autLines(t){ if(t==null) return null; const L=String(t).split("\n"); if(L.length&&L[L.length-1]==="") L.pop(); return L; }
function autTs(L,t){ const d=lxDate(L,t), off=Math.round((d.getTime()-t)/60000), s=off<0?"-":"+", a=Math.abs(off);
  return d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())+" "+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())+":"+p2(d.getUTCSeconds())+"."+String(t%1000).padStart(3,"0")+"000000 "+s+p2(Math.floor(a/60))+p2(a%60); }
function autMt(net,dv,p){ const L=lxOf(dv), rt=lxRt(net,dv.id); return (rt.mt&&rt.mt[p])||(L.fmt&&L.fmt[p])||(L.mt&&L.mt[p])||Date.now(); }
/* 1 つのファイルの差分（行の配列）。同じなら [] */
function autDiffFiles(net,dv,pa,pb,na,nb,o){ const A=autLines(lxRead(net,dv,pa)), B=autLines(lxRead(net,dv,pb)); const ops=autLcs(A,B); if(!ops.some(function(x){ return x[0]!=="="; })) return [];
  const out=[];
  if(o.u){ const L=lxOf(dv); out.push("--- "+na+"\t"+autTs(L,autMt(net,dv,pa)),"+++ "+nb+"\t"+autTs(L,autMt(net,dv,pb))); const C=3;
    const chg=[]; ops.forEach(function(x,k){ if(x[0]!=="=") chg.push(k); });
    let k=0; while(k<chg.length){ let s=Math.max(0,chg[k]-C), e=chg[k]; while(k<chg.length&&chg[k]<=e+2*C){ e=chg[k]; k++; } e=Math.min(ops.length-1,e+C);
      const seg=ops.slice(s,e+1); let a0=null, b0=null, an=0, bn=0;
      seg.forEach(function(x){ if(x[0]!=="+"){ if(a0==null) a0=x[1]; an++; } if(x[0]!=="-"){ if(b0==null) b0=x[2]; bn++; } });
      if(a0==null) a0=seg[0][1]; if(b0==null) b0=seg[0][2];
      const rng=function(st,n){ return n===1?String(st+1):n===0?String(st)+",0":(st+1)+","+n; };
      out.push("@@ -"+rng(a0,an)+" +"+rng(b0,bn)+" @@"); seg.forEach(function(x){ out.push(x[0]==="="?" "+A[x[1]]:x[0]==="-"?"-"+A[x[1]]:"+"+B[x[2]]); }); } return out; }
  /* 通常の形：1,2c1,2 / 3a4 / 5d4 */
  let i=0; while(i<ops.length){ if(ops[i][0]==="="){ i++; continue; } const s=i; while(i<ops.length&&ops[i][0]!=="=") i++; const seg=ops.slice(s,i), del=seg.filter(function(x){ return x[0]==="-"; }), add=seg.filter(function(x){ return x[0]==="+"; });
    const ra=del.length?(del[0][1]+1)+(del.length>1?","+(del[del.length-1][1]+1):""):String(seg[0][1]), rb=add.length?(add[0][2]+1)+(add.length>1?","+(add[add.length-1][2]+1):""):String(seg[0][2]);
    out.push(ra+(del.length&&add.length?"c":del.length?"d":"a")+rb); del.forEach(function(x){ out.push("< "+A[x[1]]); }); if(del.length&&add.length) out.push("---"); add.forEach(function(x){ out.push("> "+B[x[2]]); }); }
  return out; }
lxCmd("diff",function(sh,a,io){ const o={u:false,r:false,q:false}, F=[];
  (a||[]).forEach(function(x){ if(x==="-u"||x==="--unified") o.u=true; else if(x==="-r"||x==="--recursive") o.r=true; else if(x==="-q"||x==="--brief") o.q=true; else if(/^-[urqN]+$/.test(x)){ if(x.indexOf("u")>=0) o.u=true; if(x.indexOf("r")>=0) o.r=true; if(x.indexOf("q")>=0) o.q=true; } else if(/^--color/.test(x)||x==="-N"||x==="--new-file") {} else F.push(x); });
  if(F.length!==2){ io.err(F.length<2?"diff: missing operand after '"+(F[0]||"diff")+"'":"diff: extra operand '"+F[2]+"'"); io.err("diff: Try 'diff --help' for more information."); return 2; }
  const net=sh.net, dv=sh.dv, pa=sh.path(F[0]), pb=sh.path(F[1]);
  const ex=function(p,n){ if(!lxExists(net,dv,p)){ io.err("diff: "+n+": No such file or directory"); return false; } return true; }; if(!ex(pa,F[0])||!ex(pb,F[1])) return 2;
  const da=lxIsDir(net,dv,pa), db=lxIsDir(net,dv,pb);
  if(!da&&!db){ const d=autDiffFiles(net,dv,pa,pb,F[0],F[1],o); if(!d.length) return 0; if(o.q) io.out("Files "+F[0]+" and "+F[1]+" differ"); else io.out(d); return 1; }
  if(da!==db){ const dir=da?pa:pb, f=da?pb:pa, nm=f.split("/").pop(), p2_=dir.replace(/\/$/,"")+"/"+nm; if(!lxExists(net,dv,p2_)){ io.err("diff: "+(da?F[0]:F[1]).replace(/\/$/,"")+"/"+nm+": No such file or directory"); return 2; }
    const d=da?autDiffFiles(net,dv,p2_,pb,F[0].replace(/\/$/,"")+"/"+nm,F[1],o):autDiffFiles(net,dv,pa,p2_,F[0],F[1].replace(/\/$/,"")+"/"+nm,o); if(!d.length) return 0; io.out(o.q?["Files differ"]:d); return 1; }
  let rc=0; const walk=function(A,Bp,na,nb){ const LA=lxList(net,dv,A), LB=lxList(net,dv,Bp), names=Object.keys(LA).concat(Object.keys(LB).filter(function(x){ return !(x in LA); })).sort();
    names.forEach(function(n){ const xa=A.replace(/\/$/,"")+"/"+n, xb=Bp.replace(/\/$/,"")+"/"+n, sa=na.replace(/\/$/,"")+"/"+n, sb=nb.replace(/\/$/,"")+"/"+n;
      if(!(n in LB)){ io.out("Only in "+na.replace(/\/$/,"")+": "+n); rc=1; return; } if(!(n in LA)){ io.out("Only in "+nb.replace(/\/$/,"")+": "+n); rc=1; return; }
      const ia=LA[n]==="d", ib=LB[n]==="d";
      if(ia&&ib){ if(o.r) walk(xa,xb,sa,sb); else io.out("Common subdirectories: "+sa+" and "+sb); return; }
      if(ia!==ib){ io.out("File "+(ia?sa:sb)+" is a directory while file "+(ia?sb:sa)+" is a regular file"); rc=1; return; }
      const d=autDiffFiles(net,dv,xa,xb,sa,sb,o); if(!d.length) return; rc=1;
      if(o.q){ io.out("Files "+sa+" and "+sb+" differ"); return; } io.out("diff "+(o.r||o.u?"-"+(o.r?"r":"")+(o.u?"u":"")+" ":"")+sa+" "+sb); io.out(d); }); };
  walk(pa,pb,F[0],F[1]); return rc; });

/* ---------- Ansible：delegate_to: localhost ---------- */
(function(){ const m0=ansModule; ansModule=async function(ctx,h,M,A,T){ let dl=T&&T.delegate_to; if(dl!=null){ try{ dl=String(ansT(dl,ctx.vars(h))); }catch(e){ dl=String(dl); } }
  /* テンプレートの変数が未定義：本物はそのホストのタスクだけ失敗し、ほかのホストは続ける */
  const run=async function(){ try{ return await m0.call(this,ctx,h,M,A,T); }catch(e){ const m=String(e&&e.message||e); if(/is undefined/.test(m)&&/(ios_config|template)$/.test(M.fq||"")){ const v=m.replace(/^ERROR!\s*/,""); return {failed:true,changed:false,msg:"AnsibleUndefinedVariable: "+v+". "+v}; } throw e; } };
  if(!dl||!/^(localhost|127\.0\.0\.1)$/.test(dl.trim())) return await run.call(this);
  const H0=ctx.H[h]; ctx.H[h]=Object.assign({},H0,{conn:"local",name:"localhost"}); try{ return await run.call(this); } finally { ctx.H[h]=H0; } }; })();
/* ios_config：全体の設定（親のない行）の「no …」は、running-config にその行がなければ足りないものとして送る
   （no ip domain lookup のように、IOS は no の形で running-config に書く）。インターフェースの中の no shutdown などは今までどおり */
(function(){ const c0=ansCfgMissing; ansCfgMissing=function(run,parents,lines,match){ if(match==="none"||(parents&&parents.length)) return c0.apply(this,arguments);
  const top=ansCfgTree(run).kids.map(function(k){ return k.txt; });
  const pos=lines.filter(function(l){ return !/^no /.test(ansNorm(l)); }), neg=lines.filter(function(l){ return /^no /.test(ansNorm(l)); });
  const miss=pos.length?c0.call(this,run,parents,pos,match):[];
  neg.forEach(function(l){ const n=ansNorm(l), b=n.slice(3); if(top.indexOf(n)<0||top.some(function(x){ return x===b||x.indexOf(b+" ")===0; })) miss.push(l); });
  return lines.filter(function(l){ return miss.indexOf(l)>=0; }); }; })();

/* Jinja2（Ansible の template・ios_config の src）：{% if %}・{% for %} の中で、外側の for の変数（例：p.shutdown）を使えるようにする。
   もとの実装は、if の条件と for の一覧を、テンプレートを読んだときに外側の変数だけで決めていた */
function ansJinja(text,V){ const parts=String(text).split(/(\{%-?[\s\S]*?-?%\})/), toks=parts.map(function(p){ const m=/^\{%-?\s*([\s\S]*?)\s*-?%\}$/.exec(p); return m?{tag:m[1]}:{text:p}; });
  let i=0; const block=function(stop){ const out=[]; while(i<toks.length){ const t=toks[i]; if(t.tag!=null){ const w=t.tag.split(/\s+/)[0]; if(stop.indexOf(w)>=0) return out; i++;
        if(w==="for"){ const m=/^for\s+(\w+)(?:\s*,\s*(\w+))?\s+in\s+(.+)$/.exec(t.tag); if(!m) throw AnsErr("template error: bad for"); const body=block(["endfor"]); if(!toks[i]) throw AnsErr("template error: missing endfor"); i++; out.push({loop:m,body:body}); continue; }
        if(w==="if"){ const br=[{c:t.tag.replace(/^if\s+/,""),body:block(["elif","else","endif"])}]; for(;;){ const e=toks[i]; i++; if(!e||e.tag==null) throw AnsErr("template error: missing endif"); const w2=e.tag.split(/\s+/)[0]; if(w2==="endif") break; if(w2==="elif") br.push({c:e.tag.replace(/^elif\s+/,""),body:block(["elif","else","endif"])}); else br.push({c:null,body:block(["endif"])}); }
          out.push({ifs:br}); continue; }
        if(w==="set"){ const m=/^set\s+(\w+)\s*=\s*(.+)$/.exec(t.tag); if(m) out.push({set:m}); continue; }
        throw AnsErr("template error: unknown tag '"+w+"'"); }
      out.push({text:t.text}); i++; } return out; };
  const tree=block([]);
  const render=function(nodes,VV){ return nodes.map(function(n){
      if(n.text!=null) return n.text.replace(/\{\{([\s\S]*?)\}\}/g,function(z,e){ const r=ansEval(e,VV); if(r===ANS_UNDEF) throw AnsErr("'"+e.trim()+"' is undefined"); return ansStr(r); });
      if(n.set){ VV[n.set[1]]=ansEval(n.set[2],VV); return ""; }
      if(n.ifs){ const hit=n.ifs.find(function(b){ return b.c==null||ansTruthy(ansEval(b.c,VV)); }); return hit?render(hit.body,VV):""; }
      const m=n.loop; let L=ansEval(m[3],VV); if(L===ANS_UNDEF) throw AnsErr("'"+m[3]+"' is undefined");
      const items=Array.isArray(L)?L:Object.keys(L||{}).map(function(k){ return m[2]?[k,L[k]]:k; });
      return items.map(function(it,ix){ const V2=Object.assign({},VV,{loop:{index:ix+1,index0:ix,first:ix===0,last:ix===items.length-1,length:items.length}}); if(m[2]){ V2[m[1]]=it[0]; V2[m[2]]=it[1]; } else V2[m[1]]=it; return render(n.body,V2); }).join(""); }).join(""); };
  return render(tree,Object.assign({},V)); }
