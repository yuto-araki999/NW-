#!/usr/bin/env python3
"""Unified sandbox v2 (multi-file artifact):
  index.html = network sandbox WITHOUT the ACI / SD-WAN build labs (net_orig) + kind switcher
  lab.html   = network engine WITH the labs (net_df3d), run in lab mode (#k=aci / #k=sdwan):
               own storage key and own cloud subtree per lab, only that lab's template
  srv.html / aws.html / jp1.html = the other sandboxes as they are
Output: u2/
"""
import os, shutil

OUT = 'u2'
os.makedirs(OUT, exist_ok=True)

def rep(t, a, b, cnt=1):
    n = t.count(a)
    assert n == cnt, (a[:90], n)
    return t.replace(a, b)

# ====================================================================== lab.html
lab = open('net_df3d.html', encoding='utf-8').read()
LAB_HEAD = r'''"use strict";
/* ---- unified sandbox: lab mode (this page runs inside the unified sandbox as the ACI or SD-WAN tab) ---- */
const SBK=(function(){ try{ const m=/[#&?]k=(aci|sdwan|sda)\b/.exec(location.hash+"&"+location.search); return m?m[1]:"aci"; }catch(e){ return "aci"; } })();
const SBK_TPL=SBK==="sdwan"?"sdwlabnew":SBK==="sda"?"sdalabnew":"acilabnew";
const SBK_NAME=SBK==="sdwan"?"SD-WAN 構築ラボ":SBK==="sda"?"SD-Access 構築ラボ":"ACI 構築ラボ";
/* the capabilities (db・user・downloads) are granted to the unified sandbox page, so use the parent page's runtime */
/* objects handed to the parent's runtime must be made in the parent's realm (plain-JSON check) */
const SBJ=function(o){ try{ const P=window.parent; if(P&&P!==window&&P.JSON) return P.JSON.parse(JSON.stringify(o)); }catch(e){} return o; };
const SBCL=function(){ try{ const pc=window.parent&&window.parent!==window?window.parent.claude:null; if(pc&&typeof pc.use==="function") return pc; }catch(e){} return window.claude; };
/* cloud copy of this lab lives in its own subtree: data/users/<uid>/sb/<lab>/ (cfg-* and ws), apart from the network tab */
const SBBASE=function(uid){ return "data/users/"+uid+"/sb/"+SBK; };
'''
lab = rep(lab, '(function(){\n"use strict";\n', '(function(){\n' + LAB_HEAD, 1)
lab = rep(lab, 'const LS_KEY="nw-sandbox-v1";', 'const LS_KEY="nw-sandbox-v1-"+SBK;')
_HOT = 'const HOT=window.claude&&window.claude.hot;'
_head, _body = lab.split(LAB_HEAD, 1)
assert _body.count(_HOT) == 1
_n = _body.count('window.claude') - 2
_body = _body.replace(_HOT, '@@HOT@@').replace('window.claude', 'SBCL()').replace('@@HOT@@', _HOT)
_body = _body.replace('.save({filename:fn,data:txt})', '.save(SBJ({filename:fn,data:txt}))')
assert _body.count('.save(SBJ(') == 3
import re as _re
_body, _k = _re.subn(r'(cfgRef\(id\)|wsRef\(\))\.set\((\{[^{}]*\})\)', lambda m: m.group(1) + '.set(SBJ(' + m.group(2) + '))', _body)
assert _k == 2, _k
lab = _head + LAB_HEAD + _body
print('window.claude -> SBCL():', _n)
lab = rep(lab, 'function cfgRef(id){ return sync.db.collection("data/users/"+sync.uid).doc("cfg-"+id); }', 'function cfgRef(id){ return sync.db.collection(SBBASE(sync.uid)).doc("cfg-"+id); }')
lab = rep(lab, 'function wsRef(){ return sync.db.doc("data/users/"+sync.uid+"/ws"); }', 'function wsRef(){ return sync.db.doc(SBBASE(sync.uid)+"/ws"); }')
lab = rep(lab, 'return db.collection("data/users/"+uid).get().then(function(snap){', 'return db.collection(SBBASE(uid)).get().then(function(snap){')
assert '"data/users/"+' not in lab.split('const SBBASE=',1)[1].split('\n',1)[1]
lab = rep(lab, 'const T=TEMPLATES.find(function(t){ return t.id==="sso"; }); loadData(buildTemplate(T),{id:null,name:T.name}); return; }',
          'const T=TEMPLATES.find(function(t){ return t.id===SBK_TPL; }); loadData(buildTemplate(T),{id:null,name:T.name}); return; }')
SDA_CODE = '\n'.join(open(f, encoding='utf-8').read() for f in ('/home/claude/sda/sdal_isis.js', '/home/claude/sda/sdal_lab.js'))
lab = rep(lab, '/* ---------------- boot ---------------- */',
          SDA_CODE + '\n/* lab mode: only this lab\'s template, own title */\n'
          '(function(){ for(let i=TEMPLATES.length-1;i>=0;i--){ if(TEMPLATES[i].id!==SBK_TPL) TEMPLATES.splice(i,1); }\n'
          '  try{ document.title=SBK_NAME; const b=document.querySelector(".bar .brand b"); if(b) b.textContent=SBK_NAME; const br=document.querySelector(".bar .brand"); if(br) br.setAttribute("aria-label",SBK_NAME); }catch(e){} })();\n'
          '/* ---------------- boot ---------------- */')
lab = rep(lab, '<title>ネットワーク サンドボックス</title>', '<title>構築ラボ</title>')
assert lab.count('acilabnew') >= 2 and lab.count('sdwlabnew') >= 2
open(f'{OUT}/lab.html', 'w', encoding='utf-8').write(lab)

for k in ('srv', 'aws', 'jp1'):
    shutil.copyfile(f'{k}.html', f'{OUT}/{k}.html')

# ====================================================================== index.html
net = open('net_orig.html', encoding='utf-8').read()
assert 'acilabnew' not in net and 'sdwlabnew' not in net
net = rep(net, '<title>ネットワーク サンドボックス</title>', '<title>統合サンドボックス</title>')
net = rep(net, '<div class="brand" aria-label="ネットワーク サンドボックス">', '<div class="brand" aria-label="統合サンドボックス" title="統合サンドボックス">')
net = rep(net, '      <b>ネットワーク サンドボックス</b>\n    </div>\n',
          '      <b>統合サンドボックス</b>\n    </div>\n'
          '    <div class="kindsw" role="tablist" aria-label="サンドボックスの種類" data-kindsw></div>\n')

CSS = r'''
/* ---------- kind switcher (unified sandbox) ---------- */
.kindsw{display:inline-flex;gap:3px;padding:3px;background:var(--sunken);border-radius:10px;flex:none;min-width:0}
.kindsw button{flex:1 1 auto;border:0;background:transparent;border-radius:8px;padding:5px 11px;font-size:13px;font-weight:500;white-space:nowrap;color:var(--muted);display:flex;align-items:center;justify-content:center;gap:6px}
.kindsw button svg{width:15px;height:15px;flex:none}
.kindsw .ksep{width:1px;align-self:stretch;margin:4px 2px;background:var(--line);flex:none}
.kindsw button[aria-selected="true"]{background:var(--surface);box-shadow:var(--shadow);color:var(--accent);font-weight:700}
@media (hover:hover){ .kindsw button:not([aria-selected="true"]):hover{color:var(--ink)} }
#kindHost{position:fixed;inset:0;z-index:1000;background:var(--bg);display:grid;grid-template-rows:auto minmax(0,1fr)}
#kindHost[hidden]{display:none}
#kindHost .kbar{display:flex;align-items:center;gap:10px 14px;flex-wrap:wrap;min-width:0;
  padding:10px max(16px,env(safe-area-inset-right,0px)) 10px max(16px,env(safe-area-inset-left,0px));border-bottom:1px solid var(--line)}
#kindHost .kframes{position:relative;min-height:0}
#kindHost iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:var(--bg)}
#kindHost iframe[hidden]{display:none}
#kindHost .kload{position:absolute;inset:0;display:grid;place-items:center;color:var(--muted);font-size:13px}
#kindHost .ksync{margin-left:auto}
@media (max-width: 899px){ #kindHost .ksync{display:none} }
@media (max-width: 1599px){
  .bar .brand b,#kindHost .kbar .brand b{display:none}
  .kindsw button{padding:5px 7px;font-size:12.5px}
  .kindsw button svg{display:none}
  .bar{column-gap:10px}
}
@media (max-width: 899px){
  .bar .kindsw,#kindHost .kindsw{order:0;flex:1 1 100%;width:100%;overflow-x:auto;scrollbar-width:none}
  .kindsw::-webkit-scrollbar{display:none}
  .kindsw button{flex:0 0 auto;padding:7px 9px;font-size:12.5px}
  .kindsw .ksep{margin:5px 0}
  #kindHost .kbar{padding-block:8px}
  #kindHost .kbar .brand{display:none}
}
'''
net = rep(net, '@media (prefers-reduced-motion: reduce){ *{transition:none!important;animation:none!important} }\n</style>',
          '@media (prefers-reduced-motion: reduce){ *{transition:none!important;animation:none!important} }\n' + CSS + '</style>')

BRAND_SVG = net.split('<div class="brand" aria-label="統合サンドボックス" title="統合サンドボックス">', 1)[1].split('<b>', 1)[0].strip()
assert BRAND_SVG.startswith('<svg') and BRAND_SVG.endswith('</svg>'), BRAND_SVG[:60]

OVERLAY = (
    '<div id="kindHost" hidden>\n'
    '  <div class="kbar">\n'
    f'    <div class="brand" aria-label="統合サンドボックス" title="統合サンドボックス">{BRAND_SVG}<b>統合サンドボックス</b></div>\n'
    '    <div class="kindsw" role="tablist" aria-label="サンドボックスの種類" data-kindsw></div>\n'
    '    <span class="sync ksync" id="kSync" data-state="checking" hidden><i></i><span id="kSyncText">確認中</span></span>\n'
    '  </div>\n'
    '  <div class="kframes" id="kindFrames"></div>\n'
    '</div>\n')

SYNC_JS = r'''<script>
/* Cloud copy for the server / AWS / JP1 sandboxes. Those pages keep their state in localStorage (same origin as this page),
   so this page copies it to the db capability (private per viewer: data/users/<uid>/sb/<kind>/) and back. */
(function(){
  var KEYS={srv:"srv-sandbox-v1",aws:"aws-sandbox-v1",jp1:"jp1-sandbox-v1"}, CH=200000;
  var S={db:null,uid:null,last:{},n:{},q:{},t:{},state:"checking"};
  var done, ready=new Promise(function(r){ done=r; });
  window.__SBSYNC={keys:KEYS,ready:ready};
  function lsG(k){ try{ return localStorage.getItem(k); }catch(e){ return null; } }
  function lsS(k,v){ try{ localStorage.setItem(k,v); return true; }catch(e){ return false; } }
  function setSt(st){ S.state=st; var e=document.getElementById("kSync"), x=document.getElementById("kSyncText"); if(!e||!x) return;
    e.dataset.state=st; x.textContent={checking:"確認中",cloud:"クラウドに保存",local:"この端末に保存",error:"同期できません"}[st]||st; }
  function b64(u8){ var s=""; for(var i=0;i<u8.length;i+=0x8000) s+=String.fromCharCode.apply(null,u8.subarray(i,i+0x8000)); return btoa(s); }
  function unb64(t){ var s=atob(t), u=new Uint8Array(s.length); for(var i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return u; }
  function pack(s){ if(typeof CompressionStream==="undefined") return Promise.resolve({enc:"raw",z:s});
    try{ var st=new Blob([s]).stream().pipeThrough(new CompressionStream("gzip")); return new Response(st).arrayBuffer().then(function(b){ return {enc:"gz",z:b64(new Uint8Array(b))}; },function(){ return {enc:"raw",z:s}; }); }
    catch(e){ return Promise.resolve({enc:"raw",z:s}); } }
  function unpack(enc,z){ if(enc!=="gz") return Promise.resolve(z); if(typeof DecompressionStream==="undefined") return Promise.reject(new Error("no gzip"));
    return new Response(new Blob([unb64(z)]).stream().pipeThrough(new DecompressionStream("gzip"))).text(); }
  function base(k){ return "data/users/"+S.uid+"/sb/"+k; }
  function q(k,fn){ S.q[k]=(S.q[k]||Promise.resolve()).then(fn).then(function(){ },function(){ setSt("error"); }); return S.q[k]; }
  function pull(k){ var key=KEYS[k];
    return S.db.collection(base(k)).get().then(function(snap){
      var docs={}; snap.docs.forEach(function(d){ docs[d.id]=d.data(); });
      var m=docs.state; S.n[k]=m&&m.n||0;
      var lts=+lsG(key+"@ts")||0, local=lsG(key);
      if(m&&typeof m.v==="string"&&(+m.ts||0)>lts){
        var parts=[]; for(var i=0;i<(+m.n||0);i++){ var c=docs["c"+i]; if(!c||c.v!==m.v||typeof c.z!=="string") return null; parts.push(c.z); }
        return unpack(m.enc,parts.join("")).then(function(s){ JSON.parse(s); lsS(key,s); lsS(key+"@ts",String(+m.ts||0)); S.last[k]=s; },function(){ });
      }
      if(local&&(!m||lsG(key+"@dirty")||(+m.ts||0)<lts)) return push(k);
      S.last[k]=local;
    }); }
  function push(k,now){ var key=KEYS[k];
    return q(k,function(){ var s=lsG(key); if(!S.db||!s||s===S.last[k]) return;
      var ts=Date.now(); lsS(key+"@ts",String(ts));
      return pack(s).then(function(p){ var parts=[]; for(var i=0;i<p.z.length;i+=CH) parts.push(p.z.slice(i,i+CH)); if(!parts.length) parts.push("");
        if(parts.length>40) return;
        var v=ts.toString(36)+Math.random().toString(36).slice(2,8), col=S.db.collection(base(k)), w=Promise.resolve();
        parts.forEach(function(z,i){ w=w.then(function(){ return col.doc("c"+i).set({v:v,z:z}); }); });
        return w.then(function(){ return S.db.doc(base(k)+"/state").set({ts:ts,v:v,n:parts.length,enc:p.enc}); }).then(function(){
          var old=S.n[k]||0, d=Promise.resolve(); for(var j=parts.length;j<old;j++) (function(j){ d=d.then(function(){ return col.doc("c"+j).delete(); }); })(j);
          S.n[k]=parts.length; S.last[k]=s; if(lsG(key)===s){ try{ localStorage.removeItem(key+"@dirty"); }catch(e){} } setSt("cloud"); return d; }); }); }); }
  function soon(k){ lsS(KEYS[k]+"@dirty","1"); if(!S.db) return; clearTimeout(S.t[k]); S.t[k]=setTimeout(function(){ push(k); },2500); }
  function flush(){ if(!S.db) return; Object.keys(KEYS).forEach(function(k){ var s=lsG(KEYS[k]); if(s&&s!==S.last[k]) push(k); }); }
  function init(){
    var C=window.claude; if(!C||typeof C.use!=="function"){ setSt("local"); done(); return; }
    var tm=setTimeout(function(){ done(); },8000);
    Promise.all([C.use("db"),C.use("user")]).then(function(r){ var db=r[0], user=r[1]; if(!db||!user){ setSt("local"); return null; }
      return user.id().then(function(uid){ if(!uid){ setSt("local"); return null; }
        S.db=db; S.uid=uid;
        return Promise.all(Object.keys(KEYS).map(function(k){ return pull(k).catch(function(){ setSt("error"); }); })).then(function(){ if(S.state==="checking") setSt("cloud"); }); }); })
      .catch(function(){ setSt("error"); }).then(function(){ clearTimeout(tm); done(); });
    window.addEventListener("storage",function(e){ for(var k in KEYS) if(e.key===KEYS[k]) soon(k); });
    setInterval(flush,15000);
    document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="hidden") flush(); });
    window.addEventListener("pagehide",flush);
  }
  setTimeout(init,0);
})();
</script>
'''
KIND_JS = r'''<script>
/* Unified sandbox: the network sandbox is this page; the ACI / SD-WAN build labs and the server / AWS / JP1 sandboxes
   are separate pages of this artifact, shown in iframes (created on first use and kept alive). */
(function(){
  var KEY="sb-kind";
  var KINDS=[
    {id:"net",label:"ネットワーク",title:"ネットワーク サンドボックス",ic:'<path d="M3 5.5h10v5H3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5.5 8h.01M8 8h.01M10.5 8h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 10.5V13M5 13h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'},
    {id:"aci",label:"ACI",title:"ACI 構築ラボ（APIC 6.1・パラメータシート準拠）",src:"lab.html#k=aci",ic:'<circle cx="4" cy="4" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="4" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="4" cy="12" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="12" cy="12" r="1.8" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M5.3 5.3l5.4 5.4M10.7 5.3l-5.4 5.4M4 5.8v4.4M12 5.8v4.4" stroke="currentColor" stroke-width="1.2"/>'},
    {id:"sdwan",label:"SD-WAN",title:"SD-WAN 構築ラボ（20.15・Configuration Group と PnP）",src:"lab.html#k=sdwan",ic:'<path d="M2.5 8a5.5 5.5 0 0 1 11 0" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="2.5" cy="10.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="13.5" cy="10.5" r="1.6" fill="none" stroke="currentColor" stroke-width="1.4"/><circle cx="8" cy="2.6" r="1.4" fill="currentColor"/>'},
    {id:"sda",label:"SD-Access",title:"SD-Access 構築ラボ（Catalyst Center 2.3.7・LAN Automation と ISE 連携）",src:"lab.html#k=sda",ic:'<rect x="2.5" y="2.5" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="9" y="2.5" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><rect x="5.75" y="9" width="4.5" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.4"/><path d="M4.75 7v2.5h6.5V7M8 9.5V9" fill="none" stroke="currentColor" stroke-width="1.2"/>'},
    {sep:true},
    {id:"srv",label:"サーバー",title:"サーバー構築（ラック・OS・Web/DB）",src:"srv.html",ic:'<rect x="3" y="2.5" width="10" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="9" width="10" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 4.75h.01M5.5 11.25h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'},
    {id:"aws",label:"AWS",title:"AWS 構築",src:"aws.html",ic:'<path d="M4.5 12.5h7.2a2.8 2.8 0 0 0 .4-5.6A3.8 3.8 0 0 0 4.8 6.3 3.1 3.1 0 0 0 4.5 12.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'},
    {id:"jp1",label:"JP1",title:"JP1 構築（運用管理）",src:"jp1.html",ic:'<rect x="2.5" y="3" width="11" height="8" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.8 8.6l1.8-2 1.6 1.3 2.6-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 13.5h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'}
  ];
  var IDS=KINDS.filter(function(x){ return x.id; }).map(function(x){ return x.id; });
  var host=document.getElementById("kindHost"), frames=document.getElementById("kindFrames"), app=document.getElementById("app");
  var made={}, cur="net";
  function kd(k){ return KINDS.filter(function(x){ return x.id===k; })[0]; }
  function lsGet(){ try{ return localStorage.getItem(KEY); }catch(e){ return null; } }
  function lsSet(v){ try{ localStorage.setItem(KEY,v); }catch(e){} }
  function syncTheme(f){ try{ var d=f.contentDocument&&f.contentDocument.documentElement; if(!d) return; var t=document.documentElement.getAttribute("data-theme"); if(t) d.setAttribute("data-theme",t); else d.removeAttribute("data-theme"); }catch(e){} }
  function frameFor(k){
    if(made[k]) return made[k];
    var K=kd(k), ld=document.createElement("div"); ld.className="kload"; ld.textContent="読み込み中…"; frames.appendChild(ld);
    var f=document.createElement("iframe");
    f.title=K.title; f.setAttribute("data-kind",k); f.setAttribute("allow","clipboard-read; clipboard-write");
    f.addEventListener("load",function(){ if(ld.parentNode) ld.parentNode.removeChild(ld); syncTheme(f); });
    frames.appendChild(f); made[k]=f;
    var go=function(){ f.src=K.src; }, S=window.__SBSYNC;
    if(S&&S.keys[k]) S.ready.then(go,go); else go();
    return f;
  }
  function render(){
    var sws=document.querySelectorAll("[data-kindsw]");
    for(var i=0;i<sws.length;i++){
      var sw=sws[i];
      if(!sw.childElementCount){
        KINDS.forEach(function(K){
          if(K.sep){ var s=document.createElement("span"); s.className="ksep"; s.setAttribute("aria-hidden","true"); sw.appendChild(s); return; }
          var b=document.createElement("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("data-kind",K.id); b.title=K.title;
          b.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true">'+K.ic+'</svg><span>'+K.label+'</span>'; sw.appendChild(b); });
        sw.addEventListener("click",function(e){ var b=e.target.closest("button[data-kind]"); if(b) show(b.getAttribute("data-kind"),true); });
        sw.addEventListener("keydown",function(e){ if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight") return; e.preventDefault();
          var ix=IDS.indexOf(cur); ix=(ix+(e.key==="ArrowRight"?1:IDS.length-1))%IDS.length; show(IDS[ix],true); });
      }
      var bs=sw.querySelectorAll("button[data-kind]");
      for(var j=0;j<bs.length;j++){ var on=bs[j].getAttribute("data-kind")===cur; bs[j].setAttribute("aria-selected",on?"true":"false"); bs[j].tabIndex=on?0:-1; }
    }
  }
  function show(k,focus){
    if(IDS.indexOf(k)<0) k="net";
    cur=k; lsSet(k);
    if(k==="net"){ host.hidden=true; if(app){ app.inert=false; app.removeAttribute("aria-hidden"); } }
    else {
      frameFor(k);
      for(var key in made) made[key].hidden=(key!==k);
      host.hidden=false; if(app){ app.inert=true; app.setAttribute("aria-hidden","true"); }
    }
    render();
    try{ var ks=document.getElementById("kSync"); if(ks) ks.hidden=!(window.__SBSYNC&&window.__SBSYNC.keys[k]); }catch(e){}
    if(focus){ var scope=k==="net"?document.querySelector(".bar [data-kindsw]"):host.querySelector("[data-kindsw]"); var b=scope&&scope.querySelector('button[aria-selected="true"]'); if(b) b.focus(); }
    try{ window.dispatchEvent(new Event("resize")); }catch(e){}
  }
  /* network shortcuts (V/L/P/N/D, Ctrl+S …) must not fire while another tab is shown */
  window.addEventListener("keydown",function(e){ if(cur!=="net") e.stopImmediatePropagation(); },true);
  window.addEventListener("keyup",function(e){ if(cur!=="net") e.stopImmediatePropagation(); },true);
  try{ new MutationObserver(function(){ for(var k in made) syncTheme(made[k]); }).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}
  window.__KIND={show:show,cur:function(){ return cur; },frame:function(k){ return made[k]||null; }};
  show(lsGet()||"net",false);
})();
</script>
'''
net = rep(net, '\n<script>\n', '\n' + OVERLAY + SYNC_JS + KIND_JS + '<script>\n', 1)
open(f'{OUT}/index.html', 'w', encoding='utf-8').write(net)
for f in sorted(os.listdir(OUT)):
    print(f, os.path.getsize(f'{OUT}/{f}'))
