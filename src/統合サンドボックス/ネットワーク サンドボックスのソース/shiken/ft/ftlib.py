"""故障試験の共通部品。完成形を開き、試験を流し、結果を shiken/ft/results/<お題>.json に残す。
   T(h, no).add(label, proc, expect, run)  … run(h) が (ok, 出力) を返す。ok のものだけ試験項目一覧に載る。"""
import os, sys, json, time
LAB = "/home/claude/lab"
sys.path.insert(0, LAB)
import harness
from harness import H
OUT = os.path.join(LAB, "shiken", "ft", "results")
os.makedirs(OUT, exist_ok=True)


def open_snap(h, fn, key, tid=None):
    """スナップショットの完成形（tsSv2Base・tsSv3Base など）を開く"""
    tid = tid or "ft%s" % key
    h.js("TEMPLATES.push({id:'%s',name:'%s',saved:true,build:function(B){ %s(B,'%s'); B.net.recompute(); }}),1" % (tid, tid, fn, key))
    h.tpl(tid)


def open_tpl_build(h, src_tid, tid):
    """別のテンプレートの build だけを使う（障害を後から入れる tsLiveFn は使わない）"""
    h.js("(function(){ const T=TEMPLATES.find(function(t){ return t.id==='%s'; }); TEMPLATES.push({id:'%s',name:'%s',saved:true,build:T.build}); return 1; })()" % (src_tid, tid, tid))
    h.tpl(tid)


def run_until(script, n):
    """t1xx.py を確認 n のところまで流し、その h（と変数）を返す"""
    os.environ["STOPN"] = str(n)
    ns = {"__name__": "__main__"}
    try:
        exec(compile(open(os.path.join(LAB, script), encoding="utf8").read(), script, "exec"), ns)
    except harness.StopAt:
        pass
    finally:
        os.environ.pop("STOPN", None)
    return ns["h"], ns


def power(h, label, on):
    h.js("App.net.%s(__T.dev('%s').id), App.net.recompute(), 1" % ("powerOn" if on else "powerOff", label))


def tick(h, ms):
    """シミュレーターの時計を進める（タイマーで動くもの用）"""
    h.js("(function(){ if(window.__T&&__T.adv) __T.adv(%d); return 1; })()" % ms)


class T:
    def __init__(self, h, no):
        self.h, self.no, self.rows = h, no, []

    def add(self, label, proc, expect, ok, out, note=""):
        self.h.ok(ok, "%s %s" % (self.no, label), out[-1500:] if not ok else None)
        self.rows.append({"label": label, "proc": proc, "expect": expect, "ok": bool(ok), "out": out[-3000:], "note": note})

    def save(self):
        json.dump({"no": self.no, "rows": self.rows, "at": time.strftime("%Y-%m-%d %H:%M")}, open(os.path.join(OUT, "%s.json" % self.no), "w", encoding="utf8"), ensure_ascii=False, indent=1)


def bgp_hold_expire(h):
    """BGP のホールドタイムが過ぎたことにする（相手のリンクが落ちたのを知らない側が、180 秒待つところを飛ばす）"""
    return h.js("(function(){ const N=App.net; let n=0; N.data.devs.forEach(function(d){ const rt=N.r(d.id), L=rt&&rt.bgpLost; if(!L) return; Object.keys(L).forEach(function(ip){ if(!L[ip].expired){ clearTimeout(L[ip].tm); L[ip].expired=true; n++; } }); }); N.recompute(); if(N.onChange) N.onChange(); return n; })()")


def open_json_snap(h, path, tid="snapx"):
    """run_answers*.py が書いた out/snap/odaiNNN.json（完成形）をそのまま開く"""
    import json as _j
    S = open(path, encoding="utf8").read()
    h.pg.evaluate("(s)=>{ window.__SNAPX = JSON.parse(s); }", S)
    h.js("TEMPLATES.push({id:'%s',name:'%s',saved:true,build:function(B){ const S=JSON.parse(JSON.stringify(window.__SNAPX)), D=B.net.data; "
         "S.devs.forEach(function(d){ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); }); "
         "Object.keys(S).forEach(function(x){ if(x==='devs'||x==='links') return; if(x==='seq') D.seq=Math.max(D.seq||0,S.seq||0); else D[x]=S[x]; }); B.net.recompute(); }}),1" % (tid, tid))
    h.tpl(tid)
