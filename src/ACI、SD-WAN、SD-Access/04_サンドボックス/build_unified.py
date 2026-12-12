#!/usr/bin/env python3
"""Build the unified sandbox: network (df3d, with ACI / SD-WAN labs) + server / AWS / JP1 sub-apps.
Usage: python3 build_unified.py  -> unified.html
"""
import json

net = open('net_df3d.html', encoding='utf-8').read()
subs = {k: open(f'{k}.html', encoding='utf-8').read() for k in ('srv', 'aws', 'jp1')}

def rep(t, a, b, cnt=1):
    n = t.count(a)
    assert n == cnt, (a[:80], n)
    return t.replace(a, b)

# ---- title / brand ----
net = rep(net, '<title>ネットワーク サンドボックス</title>', '<title>統合サンドボックス</title>')
net = rep(net, '<div class="brand" aria-label="ネットワーク サンドボックス">', '<div class="brand" aria-label="統合サンドボックス">')
net = rep(net, '      <b>ネットワーク サンドボックス</b>\n    </div>\n',
          '      <b>統合サンドボックス</b>\n    </div>\n'
          '    <div class="kindsw" role="tablist" aria-label="サンドボックスの種類" data-kindsw></div>\n')
net = rep(net, '<div class="brand" aria-label="統合サンドボックス">', '<div class="brand" aria-label="統合サンドボックス" title="統合サンドボックス">')

# ---- CSS (appended to the first <style>) ----
CSS = r'''
/* ---------- kind switcher (unified sandbox) ---------- */
.kindsw{display:inline-grid;grid-auto-flow:column;grid-auto-columns:1fr;gap:3px;padding:3px;background:var(--sunken);border-radius:10px;flex:none}
.kindsw button{border:0;background:transparent;border-radius:8px;padding:5px 12px;font-size:13px;font-weight:500;white-space:nowrap;color:var(--muted);display:flex;align-items:center;justify-content:center;gap:6px}
.kindsw button svg{width:15px;height:15px;flex:none}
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
@media (max-width: 1499px){
  .bar .brand b,#kindHost .kbar .brand b{display:none}
  .kindsw button{padding:5px 11px}
  .kindsw button svg{display:none}
}
@media (max-width: 899px){
  .bar .kindsw,#kindHost .kindsw{order:0;flex:1 1 100%;width:100%}
  .kindsw button{padding:7px 6px}
  .kindsw button svg{display:none}
  #kindHost .kbar{padding-block:8px}
  #kindHost .kbar .brand{display:none}
}
'''
net = rep(net, '@media (prefers-reduced-motion: reduce){ *{transition:none!important;animation:none!important} }\n</style>',
          '@media (prefers-reduced-motion: reduce){ *{transition:none!important;animation:none!important} }\n' + CSS + '</style>')

# ---- overlay markup + embedded apps, right after <div class="app"> closes: insert before main <script> ----
BRAND_SVG = net.split('<div class="brand" aria-label="統合サンドボックス" title="統合サンドボックス">', 1)[1].split('<b>', 1)[0].strip()
assert BRAND_SVG.startswith('<svg') and BRAND_SVG.endswith('</svg>'), BRAND_SVG[:60]

def emb(k):
    s = json.dumps(subs[k], ensure_ascii=False)
    s = s.replace('<', '\\u003c').replace('>', '\\u003e').replace('&', '\\u0026')
    s = s.replace('\u2028', '\\u2028').replace('\u2029', '\\u2029')
    assert '</script' not in s.lower()
    return f'<script type="application/json" id="kindApp-{k}">{s}</script>\n'

OVERLAY = (
    '<div id="kindHost" hidden>\n'
    '  <div class="kbar">\n'
    f'    <div class="brand" aria-label="統合サンドボックス" title="統合サンドボックス">{BRAND_SVG}<b>統合サンドボックス</b></div>\n'
    '    <div class="kindsw" role="tablist" aria-label="サンドボックスの種類" data-kindsw></div>\n'
    '  </div>\n'
    '  <div class="kframes" id="kindFrames"></div>\n'
    '</div>\n'
    + ''.join(emb(k) for k in ('srv', 'aws', 'jp1'))
)

KIND_JS = r'''<script>
/* Unified sandbox: switch between the network sandbox (this page) and the server / AWS / JP1 sandboxes
   (embedded as same-origin srcdoc iframes, created on first use and kept alive). */
(function(){
  var KEY="sb-kind";
  var KINDS=[
    {id:"net",label:"ネットワーク",title:"ネットワーク（Cisco・ACI・SD-WAN ほか）",ic:'<path d="M3 5.5h10v5H3z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><path d="M5.5 8h.01M8 8h.01M10.5 8h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M8 10.5V13M5 13h6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'},
    {id:"srv",label:"サーバー",title:"サーバー構築（ラック・OS・Web/DB）",ic:'<rect x="3" y="2.5" width="10" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><rect x="3" y="9" width="10" height="4.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 4.75h.01M5.5 11.25h.01" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'},
    {id:"aws",label:"AWS",title:"AWS 構築",ic:'<path d="M4.5 12.5h7.2a2.8 2.8 0 0 0 .4-5.6A3.8 3.8 0 0 0 4.8 6.3 3.1 3.1 0 0 0 4.5 12.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>'},
    {id:"jp1",label:"JP1",title:"JP1 構築（運用管理）",ic:'<rect x="2.5" y="3" width="11" height="8" rx="1.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M4.8 8.6l1.8-2 1.6 1.3 2.6-3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 13.5h4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>'}
  ];
  var host=document.getElementById("kindHost"), frames=document.getElementById("kindFrames"), app=document.getElementById("app");
  var made={}, cur="net";
  function lsGet(){ try{ return localStorage.getItem(KEY); }catch(e){ return null; } }
  function lsSet(v){ try{ localStorage.setItem(KEY,v); }catch(e){} }
  function syncTheme(f){ try{ var d=f.contentDocument&&f.contentDocument.documentElement; if(!d) return; var t=document.documentElement.getAttribute("data-theme"); if(t) d.setAttribute("data-theme",t); else d.removeAttribute("data-theme"); }catch(e){} }
  function frameFor(k){
    if(made[k]) return made[k];
    var el=document.getElementById("kindApp-"+k), html="";
    try{ html=JSON.parse(el.textContent); }catch(e){ html="<p style='font:14px sans-serif;padding:24px'>読み込めませんでした。</p>"; }
    var ld=document.createElement("div"); ld.className="kload"; ld.textContent="読み込み中…"; frames.appendChild(ld);
    var f=document.createElement("iframe");
    var kd=KINDS.filter(function(x){ return x.id===k; })[0];
    f.title=(kd?kd.label:k)+" サンドボックス"; f.setAttribute("data-kind",k);
    f.addEventListener("load",function(){ if(ld.parentNode) ld.parentNode.removeChild(ld); syncTheme(f); });
    f.srcdoc=html; frames.appendChild(f); made[k]=f; return f;
  }
  function render(){
    var sws=document.querySelectorAll("[data-kindsw]");
    for(var i=0;i<sws.length;i++){
      var sw=sws[i];
      if(!sw.childElementCount){
        KINDS.forEach(function(kd){ var b=document.createElement("button"); b.type="button"; b.setAttribute("role","tab"); b.setAttribute("data-kind",kd.id); b.title=kd.title;
          b.innerHTML='<svg viewBox="0 0 16 16" aria-hidden="true">'+kd.ic+'</svg><span>'+kd.label+'</span>'; sw.appendChild(b); });
        sw.addEventListener("click",function(e){ var b=e.target.closest("button[data-kind]"); if(b) show(b.getAttribute("data-kind"),true); });
        sw.addEventListener("keydown",function(e){ if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight") return; e.preventDefault();
          var ix=KINDS.map(function(x){ return x.id; }).indexOf(cur); ix=(ix+(e.key==="ArrowRight"?1:KINDS.length-1))%KINDS.length; show(KINDS[ix].id,true); });
      }
      var bs=sw.querySelectorAll("button[data-kind]");
      for(var j=0;j<bs.length;j++){ var on=bs[j].getAttribute("data-kind")===cur; bs[j].setAttribute("aria-selected",on?"true":"false"); bs[j].tabIndex=on?0:-1; }
    }
  }
  function show(k,focus){
    if(!KINDS.some(function(x){ return x.id===k; })) k="net";
    cur=k; lsSet(k);
    if(k==="net"){ host.hidden=true; if(app){ app.inert=false; app.removeAttribute("aria-hidden"); } }
    else {
      var f=frameFor(k);
      for(var key in made) made[key].hidden=(key!==k);
      host.hidden=false; if(app){ app.inert=true; app.setAttribute("aria-hidden","true"); }
    }
    render();
    if(focus){ var scope=k==="net"?document.querySelector(".bar [data-kindsw]"):host.querySelector("[data-kindsw]"); var b=scope&&scope.querySelector('button[aria-selected="true"]'); if(b) b.focus(); }
    try{ window.dispatchEvent(new Event("resize")); }catch(e){}
  }
  /* network shortcuts (V/L/P/N/D, Ctrl+S …) must not fire while another sandbox is shown */
  window.addEventListener("keydown",function(e){ if(cur!=="net") e.stopImmediatePropagation(); },true);
  window.addEventListener("keyup",function(e){ if(cur!=="net") e.stopImmediatePropagation(); },true);
  try{ new MutationObserver(function(){ for(var k in made) syncTheme(made[k]); }).observe(document.documentElement,{attributes:true,attributeFilter:["data-theme"]}); }catch(e){}
  window.__KIND={show:show,cur:function(){ return cur; },frame:function(k){ return made[k]||null; }};
  show(lsGet()||"net",false);
})();
</script>
'''

# Put the overlay + kind script BEFORE the main script so the capture listeners register first.
net = rep(net, '\n<script>\n', '\n' + OVERLAY + KIND_JS + '<script>\n', 1) if net.count('\n<script>\n') == 1 else None
assert net is not None
open('unified.html', 'w', encoding='utf-8').write(net)
print('unified.html', len(net.encode('utf-8')), 'bytes')
