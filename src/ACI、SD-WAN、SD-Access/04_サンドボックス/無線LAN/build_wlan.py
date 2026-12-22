#!/usr/bin/env python3
"""無線 LAN 構築ラボ（統合サンドボックスの「無線 LAN」タブ = wlan.html）を作る。

  python3 build_wlan.py <ネットワーク サンドボックスのソースのフォルダ>

- ネットワーク サンドボックス（別のチャットのソース）を build.py で作った sandbox.html / sandbox_test.html を土台にする
  （WLC・AP・Wi-Fi の端末・ISE の動きは、ネットワーク タブと同じものを使う）
- lab.html と同じ「ラボのモード」にする：このラボのテンプレートだけ、保存の場所は data/users/<uid>/sb/wlan/、
  クラウドの機能は親（統合サンドボックスのページ）のものを使う
- src/ の wlab_ha.js（冗長化）・wlab_web.js（Web 認証）・wlab_lab.js（進み具合・テンプレート）を差し込む
出力：out/wlan.html（公開用）、test/wlan_test.html（テスト用のフックつき）
"""
import os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'netsrc')
MODS = ['wlab_ha.js', 'wlab_web.js', 'wlab_lab.js']

def rep(t, a, b, cnt=1):
    n = t.count(a)
    assert n == cnt, (a[:90], n)
    return t.replace(a, b)

LAB_HEAD = r'''"use strict";
/* ---- unified sandbox: lab mode (this page runs inside the unified sandbox as the 無線 LAN tab) ---- */
const SBK="wlan";
const SBK_TPL="wlanlabnew";
const SBK_NAME="無線 LAN 構築ラボ";
/* the capabilities (db・user・downloads) are granted to the unified sandbox page, so use the parent page's runtime */
/* objects handed to the parent's runtime must be made in the parent's realm (plain-JSON check) */
const SBJ=function(o){ try{ const P=window.parent; if(P&&P!==window&&P.JSON) return P.JSON.parse(JSON.stringify(o)); }catch(e){} return o; };
const SBCL=function(){ try{ const pc=window.parent&&window.parent!==window?window.parent.claude:null; if(pc&&typeof pc.use==="function") return pc; }catch(e){} return window.claude; };
/* cloud copy of this lab lives in its own subtree: data/users/<uid>/sb/wlan/ (cfg-* and ws), apart from the network tab */
const SBBASE=function(uid){ return "data/users/"+uid+"/sb/"+SBK; };
'''

def make(base_html, test):
    lab = open(base_html, encoding='utf-8').read()
    lab = rep(lab, '(function(){\n"use strict";\n', '(function(){\n' + LAB_HEAD, 1)
    lab = rep(lab, 'const LS_KEY="nw-sandbox-v1";', 'const LS_KEY="nw-sandbox-v1-"+SBK;')
    hot = 'const HOT=window.claude&&window.claude.hot;'
    head, body = lab.split(LAB_HEAD, 1)
    assert body.count(hot) == 1
    body = body.replace(hot, '@@HOT@@').replace('window.claude', 'SBCL()').replace('@@HOT@@', hot)
    body = body.replace('.save({filename:fn,data:txt})', '.save(SBJ({filename:fn,data:txt}))')
    assert body.count('.save(SBJ(') == 3
    body, k = re.subn(r'(cfgRef\(id\)|wsRef\(\))\.set\((\{[^{}]*\})\)', lambda m: m.group(1) + '.set(SBJ(' + m.group(2) + '))', body)
    assert k == 2, k
    lab = head + LAB_HEAD + body
    lab = rep(lab, 'function cfgRef(id){ return sync.db.collection("data/users/"+sync.uid).doc("cfg-"+id); }', 'function cfgRef(id){ return sync.db.collection(SBBASE(sync.uid)).doc("cfg-"+id); }')
    lab = rep(lab, 'function wsRef(){ return sync.db.doc("data/users/"+sync.uid+"/ws"); }', 'function wsRef(){ return sync.db.doc(SBBASE(sync.uid)+"/ws"); }')
    lab = rep(lab, 'return db.collection("data/users/"+uid).get().then(function(snap){', 'return db.collection(SBBASE(uid)).get().then(function(snap){')
    rest = lab.split('const SBBASE=', 1)[1].split('\n', 1)[1]
    assert '"data/users/"+' not in rest, [m.start() for m in re.finditer(r'"data/users/"\+', rest)][:5]
    lab = rep(lab, 'const T=TEMPLATES.find(function(t){ return t.id==="sso"; }); loadData(buildTemplate(T),{id:null,name:T.name}); return; }',
              'const T=TEMPLATES.find(function(t){ return t.id===SBK_TPL; }); loadData(buildTemplate(T),{id:null,name:T.name}); return; }')
    code = '\n'.join(open(os.path.join(HERE, 'src', f), encoding='utf-8').read() for f in MODS)
    lab = rep(lab, '/* ---------------- boot ---------------- */',
              code + '\n/* lab mode: only this lab\'s template, own title */\n'
              '(function(){ for(let i=TEMPLATES.length-1;i>=0;i--){ if(TEMPLATES[i].id!==SBK_TPL) TEMPLATES.splice(i,1); }\n'
              '  try{ document.title=SBK_NAME; const b=document.querySelector(".bar .brand b"); if(b) b.textContent=SBK_NAME; const br=document.querySelector(".bar .brand"); if(br) br.setAttribute("aria-label",SBK_NAME); }catch(e){} })();\n'
              '/* ---------------- boot ---------------- */')
    lab = rep(lab, '<title>ネットワーク サンドボックス</title>', '<title>無線 LAN 構築ラボ</title>')
    if test:
        tail = 'if(HOT&&typeof HOT.ready==="function") HOT.ready(start); else start((HOT&&HOT.data)||{});'
        assert lab.count(tail) == 1
        hook = 'try{ window.__E=function(s){ return eval(s); }; }catch(e){}\n'
        lab = lab.replace(tail, hook + tail)
    return lab

if __name__ == '__main__':
    subprocess.run(['python3', 'build.py'], cwd=SRC, check=True, stdout=subprocess.DEVNULL)
    os.makedirs(os.path.join(HERE, 'out'), exist_ok=True); os.makedirs(os.path.join(HERE, 'test'), exist_ok=True)
    pub = make(os.path.join(SRC, 'sandbox.html'), False)
    open(os.path.join(HERE, 'out', 'wlan.html'), 'w', encoding='utf-8').write(pub)
    tst = make(os.path.join(SRC, 'sandbox_test.html'), True)
    open(os.path.join(HERE, 'test', 'wlan_test.html'), 'w', encoding='utf-8').write(tst)
    print('wlan.html', len(pub.encode()), 'wlan_test.html', len(tst.encode()))
