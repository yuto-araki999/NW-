#!/usr/bin/env python3
"""統合サンドボックス（別チャットの artifact）の「ネットワーク」タブ（index.html）を、こちらの最新の sandbox.html に載せ替える。

相手の index.html ＝ ネットワーク サンドボックスのある版 ＋ 統合のための追加（題名・ブランド、種類の切り替えの CSS・ボタン・iframe の入れ物・
サーバー／AWS／JP1 のクラウド同期と切り替えのスクリプト）。こちらの sandbox.html と行で比べ、
  ・相手にしかない行のうち、こちらのソースの古い行（base_v38.html・add_*.js、build.py のパッチを当てる前の形）→ こちらの行を使う
  ・それ以外の相手の行（統合の追加・変更）→ 相手の行を残す
  ・こちらが変えた行と相手が変えた行がぶつかる → 止めて知らせる
python3 tools/make_integrated.py 相手のindex.html 出力.html"""
import sys, os, re, glob, difflib

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, HERE)
from build import PATCHES  # noqa: E402

theirs_p, out_p = sys.argv[1], sys.argv[2]
ours = open(os.path.join(HERE, "sandbox.html"), encoding="utf-8").read().split("\n")
theirs = open(theirs_p, encoding="utf-8").read().split("\n")
# 公開のときに付く外枠（1 行目の <!doctype html><html><head>… と最後の </body></html>）は外す
if theirs and theirs[0].startswith("<!doctype html><html><head><meta charset=utf8>"):
    theirs = theirs[1:]
while theirs and theirs[-1].strip() in ("", "</body></html>"):
    theirs.pop()

base = set()
for f in [os.path.join(HERE, "base_v38.html")] + glob.glob(os.path.join(HERE, "add_*.js")) + glob.glob(os.path.join(HERE, "old_src", "*.js")):  # old_src＝直す前の add_*.js（相手のページに残る古い行を「こちらの古い行」と見分ける）
    for l in open(f, encoding="utf-8", errors="replace"):
        base.add(l.rstrip("\n").strip())
ours_set = set(l.strip() for l in ours)


def patched(l):
    for old, new in PATCHES:
        if "\n" not in old and old in l:
            l = l.replace(old, new)
    return l


def stale(l):
    """相手の行が、こちらで書き換える前の古い行か"""
    s = l.strip()
    return s in base or patched(l).strip() in ours_set


out, conflicts, kept = [], [], []
sm = difflib.SequenceMatcher(None, theirs, ours, autojunk=False)
for op, i1, i2, j1, j2 in sm.get_opcodes():
    T, O = theirs[i1:i2], ours[j1:j2]
    if op in ("equal", "insert"):
        out += O
    elif op == "delete":
        # 相手だけが足した行（こちらの同じ場所に対応する行がない）＝統合の追加。そのまま残す
        out += T; kept += T
    else:  # replace
        big = [l for l in T if len(l.strip()) > 3]
        st = [stale(l) for l in big]
        if big and all(st):
            out += O                      # 相手の古い行 → こちらの新しい行
        elif not any(st):
            ours_changed = [l for l in O if len(l.strip()) > 3 and l.strip() not in base]
            if not ours_changed:
                out += T; kept += T       # 相手だけが変えた（題名・ブランドなど）
            else:
                conflicts.append((i1 + 1, j1 + 1, T[:3], O[:3]))
                out += O + T; kept += T
        else:
            conflicts.append((i1 + 1, j1 + 1, T[:3], O[:3]))
            out += O + [l for l in T if not stale(l)]
open(out_p, "w", encoding="utf-8").write("\n".join(out) + "\n")
print("出力", out_p, len(out), "行（こちら", len(ours), "行＋相手の追加・変更", len(kept), "行）")
for c in conflicts:
    print("要確認（両方が変えた）: 相手 %d 行目／こちら %d 行目" % (c[0], c[1]))
    for l in c[2]: print("   相手:", l[:160])
    for l in c[3]: print("   こちら:", l[:160])
