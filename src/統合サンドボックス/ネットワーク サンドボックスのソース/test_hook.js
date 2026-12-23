/* test-only hook (build.py adds it when TEST=1): runs inside the app's closure */
window.__T=(function(){
  const T={sh:{}};
  T.ev=function(s){ return eval(s); };
  T.dev=function(lbl){ return App.net.data.devs.filter(function(d){ return d.label===lbl; })[0]||null; };
  T.shell=function(lbl,fresh){ const d=T.dev(lbl); if(!d) throw new Error("no device "+lbl); if(T.sh[d.id]&&!fresh) return T.sh[d.id];
    const s=d.lx?new LxShell(App.net,d.id):(d.ap&&typeof ApShell==="function")?new ApShell(App.net,d.id):(typeof f5Dev==="function"&&f5Dev(d))?new BigipShell(App.net,d.id):(typeof panDev==="function"&&panDev(d))?new PanShell(App.net,d.id):(typeof rtxDev==="function"&&rtxDev(d))?new RtxShell(App.net,d.id):(typeof ixDev==="function"&&ixDev(d))?new IxShell(App.net,d.id):(typeof awpDev==="function"&&awpDev(d))?new AwpShell(App.net,d.id):(typeof junDev==="function"&&junDev(d))?new JunShell(App.net,d.id):(typeof nxDev==="function"&&nxDev(d))?new NxShell(App.net,d.id):(typeof esaDev==="function"&&esaDev(d))?new EsaShell(App.net,d.id):(typeof wsaDev==="function"&&wsaDev(d))?new WsaShell(App.net,d.id):isHost(d.type)?new PcShell(App.net,d.id):new Session(App.net,d.id); T.sh[d.id]=s; return s; };
  const idle=function(s){ for(let x=s;x;x=x.remote){ if(x.busy) return false; } return true; };
  const wait=function(ms){ return new Promise(function(r){ setTimeout(r,ms); }); };
  T.run=async function(lbl,cmds,answers,fresh){ const s=T.shell(lbl,fresh); answers=(answers||[]).slice(); const start=s.buf.length;
    for(const c of [].concat(cmds)){ s.submit(c); for(let g=0;g<4000&&!idle(s);g++) await wait(5);
      let k=0; const cur=function(){ let x=s; while(x.remote) x=x.remote; return x; }; while(cur().pend&&k<8){ const a=answers.length?answers.shift():"y"; s.submit(a); for(let g=0;g<4000&&!idle(s);g++) await wait(5); k++; } }
    return s.buf.slice(start).join("\n"); };
  T.tpl=function(id){ openTemplate(id); T.sh={}; return !!App.net; };
  T.reboot=function(lbl){ const d=T.dev(lbl); App.net.reloadDev(d.id); App.net.recompute(); T.sh={}; };
  return T;
})();
