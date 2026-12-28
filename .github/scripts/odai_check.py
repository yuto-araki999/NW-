#!/usr/bin/env python3
"""お題系（このリポジトリの docs/お題・artifacts/07_お題系・src/統合サンドボックス）の軽い自動点検。

1. パラメータシートの 00_一覧.xlsx に載っているファイルが、フォルダに全部あるか（一覧にないファイルも数える）
2. 本物らしい鍵・トークン（秘密鍵の先頭行、AWS のアクセスキー、GitHub・Slack・OpenAI・Anthropic のトークン）が入っていないか
3. .xlsx が開けるか、.json が読めるか

見つかったら終了コード 1。ラボ用の架空の値（パスワードなど）は点検しない。
"""
import glob
import json
import os
import re
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
AREAS = ["docs/お題", "artifacts/07_お題系", "src/統合サンドボックス"]
PARASHI = "artifacts/07_お題系/パラメータシート"

# 本物の鍵・トークンの形。AWS のドキュメントの例（…EXAMPLE）は除く
SECRET = [
    # 先頭行だけではなく、本物の PEM のように 64 文字前後の行が 4 行以上つづくもの（サンドボックスが作る見本の鍵は 1 行の文字列なので当たらない）
    ("秘密鍵", re.compile(rb"-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----\r?\n(?:[A-Za-z0-9+/=]{60,76}\r?\n){4,}")),
    ("AWS のアクセスキー", re.compile(rb"\b(?:AKIA|ASIA)[0-9A-Z]{16}\b")),
    ("GitHub のトークン", re.compile(rb"\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}\b|\bgithub_pat_[A-Za-z0-9_]{60,}")),
    ("Slack のトークン", re.compile(rb"\bxox[abprs]-[0-9A-Za-z-]{10,}")),
    ("OpenAI のキー", re.compile(rb"\bsk-(?:proj-)?[A-Za-z0-9]{40,}")),
    ("Anthropic のキー", re.compile(rb"\bsk-ant-[A-Za-z0-9_-]{20,}")),
]
ALLOW = re.compile(rb"EXAMPLE|XXXXXXXX|0000000000000000")
TEXT_EXT = {".md", ".txt", ".json", ".py", ".js", ".html", ".yml", ".yaml", ".sh", ".csv", ".drawio", ".jsx", ".vbs", ".cfg", ".conf"}

errors = []


def files():
    for a in AREAS:
        for p in glob.glob(os.path.join(ROOT, a, "**", "*"), recursive=True):
            if os.path.isfile(p):
                yield p


def rel(p):
    return os.path.relpath(p, ROOT)


def check_list():
    import openpyxl
    p = os.path.join(ROOT, PARASHI, "00_一覧.xlsx")
    if not os.path.exists(p):
        errors.append("00_一覧.xlsx がない")
        return
    ws = openpyxl.load_workbook(p, read_only=True).worksheets[0]
    listed = set()
    head = None
    for r in ws.iter_rows(values_only=True):
        if head is None:
            if r and r[0] == "構成" and "フォルダ" in r and "ファイル" in r:
                head = (r.index("フォルダ"), r.index("ファイル"))
            continue
        folder, fn = r[head[0]], r[head[1]]
        if folder and fn:
            listed.add("%s/%s" % (folder, fn))
    on_disk = {os.path.relpath(x, os.path.join(ROOT, PARASHI)).replace(os.sep, "/")
               for x in glob.glob(os.path.join(ROOT, PARASHI, "*", "*.xlsx"))}
    missing = sorted(listed - on_disk)
    extra = sorted(on_disk - listed)
    for m in missing:
        errors.append("一覧にあるのにファイルがない：%s" % m)
    print("パラメータシート：一覧 %d 本、フォルダ %d 本、ない %d 本、一覧にないファイル %d 本" % (len(listed), len(on_disk), len(missing), len(extra)))
    for e in extra[:20]:
        print("  （一覧にないファイル）%s" % e)


def check_secrets_and_open():
    n_x = n_j = 0
    for p in files():
        ext = os.path.splitext(p)[1].lower()
        if ext in TEXT_EXT:
            data = open(p, "rb").read()
            for name, rx in SECRET:
                for m in rx.finditer(data):
                    line = data[max(0, m.start() - 40): m.end() + 40]
                    if ALLOW.search(line):
                        continue
                    errors.append("%s の形の文字列：%s（%d バイト目）" % (name, rel(p), m.start()))
            if ext == ".json":
                n_j += 1
                try:
                    json.loads(data.decode("utf-8"))
                except Exception as e:
                    errors.append("JSON が読めない：%s（%s）" % (rel(p), e))
        elif ext == ".xlsx":
            n_x += 1
            try:
                with zipfile.ZipFile(p) as z:
                    bad = z.testzip()
                    if bad:
                        raise ValueError("壊れた部品 " + bad)
                    if "xl/workbook.xml" not in z.namelist():
                        raise ValueError("xl/workbook.xml がない")
                    # 中身にも鍵の形がないか
                    for nm in z.namelist():
                        if nm.endswith(".xml"):
                            d = z.read(nm)
                            for name, rx in SECRET:
                                for m in rx.finditer(d):
                                    if not ALLOW.search(d[max(0, m.start() - 40): m.end() + 40]):
                                        errors.append("%s の形の文字列：%s の %s" % (name, rel(p), nm))
            except Exception as e:
                errors.append("xlsx が開けない：%s（%s）" % (rel(p), e))
    print("xlsx %d 本、JSON %d 本を確かめた" % (n_x, n_j))


def main():
    check_list()
    check_secrets_and_open()
    if errors:
        print("\n見つかったこと（%d 件）" % len(errors))
        for e in errors:
            print("- " + e)
        sys.exit(1)
    print("問題なし")


if __name__ == "__main__":
    main()
