const fs=require('fs');
const src=['add_py.js','add_py_rt.js','add_py_ev.js','add_py_bi.js','add_py_lib.js'].map(f=>fs.readFileSync(__dirname+'/../'+f,'utf8')).join('\n');
eval(src+';globalThis.PY=PY;');
function mkHost(files){ const FS=Object.assign({},files||{}); const dirs=new Set(['/','/root','/tmp']); let cwd='/root'; const out=[], err=[];
  const H={ print:l=>l.forEach(x=>out.push(x)), eprint:l=>l.forEach(x=>err.push(x)), abspath:p=>{ if(!p.startsWith('/')) p=cwd.replace(/\/$/,'')+'/'+p; const parts=[]; p.split('/').forEach(x=>{ if(!x||x==='.') return; if(x==='..') parts.pop(); else parts.push(x); }); return '/'+parts.join('/'); },
    readFile:p=>FS[p]!=null?FS[p]:null, writeFile:(p,t)=>{FS[p]=t;}, isdir:p=>dirs.has(p), listdir:p=>{ const pre=p.replace(/\/$/,'')+'/'; const s=new Set(); Object.keys(FS).concat([...dirs]).forEach(k=>{ if(k.startsWith(pre)&&k!==pre){ s.add(k.slice(pre.length).split('/')[0]); } }); return [...s].sort(); },
    mkdir:(p,par)=>{ dirs.add(p); }, remove:p=>{ delete FS[p]; }, cwd:()=>cwd, chdir:p=>{cwd=p;}, env:{HOME:'/root',PATH:'/usr/bin'}, home:'/root', now:()=>Date.now(), sleep:ms=>new Promise(r=>setTimeout(r,Math.min(ms,5))), aborted:()=>false,
    input:(p,secret)=>{ out.push(p+'<input>'); return Promise.resolve('secret'); }, hasPkg:()=>true, system:async(c)=>({rc:0,out:['ran '+c],err:[]}) };
  return {H,FS,out,err}; }
async function run(code,files,argv){ const {H,FS,out,err}=mkHost(files); const rt=new PY.Runtime(H); const rc=await rt.runMain(code,'/root/t.py',argv||['/root/t.py']); return {rc,out,err,FS}; }
module.exports={run,PY};
