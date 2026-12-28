#!/usr/bin/env python3
"""正本（Docs・Sheets）からエクスポートしたファイルを、リポジトリの同じファイルと比べて、変わったときだけ置きかえる。

使い方：
  python3 比べて置く.py md   <エクスポートした .md>   <リポジトリの .md>
  python3 比べて置く.py xlsx <エクスポートした .xlsx> <リポジトリの .xlsx>
  python3 比べて置く.py pdf  <エクスポートした .pdf>  <リポジトリの .pdf>   （md が変わったときだけ呼ぶ。いつも置きかえる）

結果は 1 行で CHANGED（置きかえた）・SAME（同じなので何もしない）・NEW（リポジトリになかったので置いた）。
"""
import os
import shutil
import sys


def norm_md(p):
    with open(p, encoding="utf-8") as f:
        lines = [l.rstrip() for l in f.read().replace("\r\n", "\n").split("\n")]
    while lines and not lines[-1]:
        lines.pop()
    return lines


def cells(p):
    import openpyxl
    wb = openpyxl.load_workbook(p)
    return {ws.title: [tuple(c.value for c in r) for r in ws.iter_rows()] for ws in wb}


def main():
    if len(sys.argv) != 4 or sys.argv[1] not in ("md", "xlsx", "pdf"):
        sys.exit(__doc__)
    kind, src, dst = sys.argv[1:]
    if not os.path.exists(dst):
        os.makedirs(os.path.dirname(dst) or ".", exist_ok=True)
        shutil.copyfile(src, dst)
        print("NEW", dst)
        return
    if kind == "md":
        same = norm_md(src) == norm_md(dst)
    elif kind == "xlsx":
        same = cells(src) == cells(dst)
    else:
        same = False
    if same:
        print("SAME", dst)
    else:
        shutil.copyfile(src, dst)
        print("CHANGED", dst)


if __name__ == "__main__":
    main()
