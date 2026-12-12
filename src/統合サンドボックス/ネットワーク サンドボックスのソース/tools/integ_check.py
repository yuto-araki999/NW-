#!/usr/bin/env python3
"""統合サンドボックス（別チャット）と、こちらのビルドの差の確認。
相手のページ（index.html など）にあって、こちらのソース（base_v38.html・add_*.js・build.py のパッチ）のどこにもない行＝相手が足した・直した行、を出す。
python3 tools/integ_check.py 相手のhtml [...]"""
import sys, glob, os, re
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = set()
for f in [os.path.join(HERE, "base_v38.html"), os.path.join(HERE, "sandbox.html"), os.path.join(HERE, "build.py")] + glob.glob(os.path.join(HERE, "add_*.js")):
    for l in open(f, encoding="utf-8", errors="replace"):
        src.add(l.rstrip("\n").strip())
for p in sys.argv[1:]:
    lines = open(p, encoding="utf-8", errors="replace").read().split("\n")
    own = [(i + 1, l) for i, l in enumerate(lines) if l.strip() and l.strip() not in src]
    print("==", os.path.basename(p), len(lines), "行、こちらにない行", len(own))
    blk = []
    for i, l in own:
        if blk and i == blk[-1][0] + 1:
            blk.append((i, l))
        else:
            if blk: print("  %d-%d（%d 行） %s" % (blk[0][0], blk[-1][0], len(blk), blk[0][1].strip()[:150]))
            blk = [(i, l)]
    if blk: print("  %d-%d（%d 行） %s" % (blk[0][0], blk[-1][0], len(blk), blk[0][1].strip()[:150]))
