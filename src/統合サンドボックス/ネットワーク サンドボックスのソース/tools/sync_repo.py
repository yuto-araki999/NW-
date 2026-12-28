#!/usr/bin/env python3
"""GitHub のリポジトリ（yuto-araki999/nw-、表示名「NW作業環境」）へ、このチャットの分を反映する。

  python3 tools/sync_repo.py --msg "コミットの説明" [--built DIR] [--deliver DIR ...] [--md 宛先=元 ...] [--push]

このチャットが受け持つ場所（ほかのチャットの場所には書かない）：
  src/統合サンドボックス/ネットワーク サンドボックスのソース/   ← lab のソース一式（ミラー：消えたファイルは消す）
  src/統合サンドボックス/統合サンドボックス（ビルド済みの HTML）/ ← --built DIR の 7 本（公開中の版を読んだもの。win.html・wlan.html は 12/22 からほかのチャットが足したもの）
  artifacts/07_お題系/                                         ← --deliver DIR（NW検証環境 と同じ並び。追加・上書きだけ）
  docs/お題/                                                   ← --md お題集/15_Azure.md=/path/to/export.md など
  docs/01_ネットワーク サンドボックスとお題集（このチャット）.txt ← --md で指定したときだけ
"""
import argparse, os, shutil, subprocess, sys, importlib.util, filecmp

LAB = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = os.environ.get("NW_REPO", "/home/claude/nw-")
SRC = os.path.join(REPO, "src", "統合サンドボックス", "ネットワーク サンドボックスのソース")
BUILT = os.path.join(REPO, "src", "統合サンドボックス", "統合サンドボックス（ビルド済みの HTML）")
ART = os.path.join(REPO, "artifacts", "07_お題系")
DOCS = os.path.join(REPO, "docs")
EXTRA = ["regen/run_all.sh", "drawio_open/関連付けを解除する.vbs", "drawio_open/drawioで開く.vbs", "drawio_open/関連付けを設定する.vbs",
         "cfn/network.yaml", "cfn/app.yaml", "snapall.sh",
         "sa/reg1.sh", "sa/reg2.sh", "sa/reg3.sh", "sa/snmp_fixed.yml", "docs_aci0/diagram.jsx", "docs_aci0/diagram71.jsx"]
BUILT_FILES = ["index.html", "lab.html", "srv.html", "aws.html", "jp1.html", "win.html", "wlan.html"]


def git(*a, check=True):
    r = subprocess.run(["git", "-C", REPO] + list(a), capture_output=True, text=True)
    if check and r.returncode != 0:
        sys.exit("git %s failed:\n%s%s" % (" ".join(a), r.stdout, r.stderr))
    return r.stdout.strip()


def source_files():
    spec = importlib.util.spec_from_file_location("backup", os.path.join(LAB, "backup.py"))
    b = importlib.util.module_from_spec(spec); spec.loader.exec_module(b)
    cwd = os.getcwd(); os.chdir(LAB)
    try:
        fs = set(b.files())
    finally:
        os.chdir(cwd)
    fs |= {f for f in EXTRA if os.path.exists(os.path.join(LAB, f))}
    fs.discard("backup_index.html")
    return sorted(fs)


def put(src, dst, changed):
    if os.path.exists(dst) and filecmp.cmp(src, dst, shallow=False):
        return
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    shutil.copy2(src, dst)
    changed.append(os.path.relpath(dst, REPO))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--msg", required=True)
    ap.add_argument("--built", help="公開中の統合サンドボックスの 7 本があるフォルダ")
    ap.add_argument("--deliver", action="append", default=[], help="NW検証環境 と同じ並びのフォルダ（何度でも）")
    ap.add_argument("--md", action="append", default=[], help="docs の下の宛先=元のファイル")
    ap.add_argument("--push", action="store_true")
    o = ap.parse_args()

    # 1. 先にリモートの変更を取り込む（ほかのチャットの更新を消さないため）
    git("fetch", "--depth=50", "origin", "main")
    if git("status", "--porcelain"):
        sys.exit("リポジトリに未コミットの変更があります。先に確かめてください。")
    git("merge", "--ff-only", "origin/main")

    changed, removed = [], []
    # 2. ソース一式（ミラー）
    fs = source_files()
    for f in fs:
        put(os.path.join(LAB, f), os.path.join(SRC, f), changed)
    keep = {os.path.normpath(os.path.join(SRC, f)) for f in fs}
    for root, dirs, files in os.walk(SRC):
        for n in files:
            p = os.path.normpath(os.path.join(root, n))
            if p not in keep:
                os.remove(p); removed.append(os.path.relpath(p, REPO))
    # 3. ビルド済みの HTML
    if o.built:
        for n in BUILT_FILES:
            p = os.path.join(o.built, n)
            if os.path.exists(p):
                put(p, os.path.join(BUILT, n), changed)
    # 4. 成果物（追加・上書きだけ。サンドボックスの HTML は入れない）
    for d in o.deliver:
        for root, dirs, files in os.walk(d):
            for n in files:
                if n.endswith(".html"):
                    continue
                p = os.path.join(root, n)
                put(p, os.path.join(ART, os.path.relpath(p, d)), changed)
    # 5. 文書の Markdown など
    for m in o.md:
        dst, src = m.split("=", 1)
        put(src, os.path.join(DOCS, dst), changed)

    if not changed and not removed:
        print("変更なし"); return
    git("add", "-A", "src/統合サンドボックス", "artifacts/07_お題系", "docs")
    git("commit", "-q", "-m", o.msg)
    print("commit", git("rev-parse", "--short", "HEAD"), "変更 %d・削除 %d" % (len(changed), len(removed)))
    for c in changed[:40]: print("  +", c)
    for c in removed[:40]: print("  -", c)
    if o.push:
        r = subprocess.run(["git", "-C", REPO, "-c", "push.negotiate=true", "push", "origin", "HEAD:main"], capture_output=True, text=True)
        print(r.stdout + r.stderr)
        if r.returncode != 0:
            sys.exit("push に失敗しました")


if __name__ == "__main__":
    main()
