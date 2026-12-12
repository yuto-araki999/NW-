#!/usr/bin/env python3
"""answers_auto.py と ts_auto.py から、お題集の「解答例」タブに足す markdown を作る（docs/answers_auto.md）。
手順は run_answers_auto.py・ts_auto.py でサンドボックスに流して確かめたもの。"""
import re
from answers_auto import ANS
from ts_auto import TS

NOTE = {
 195: "考え方：Netmiko は「SSH でつなぐ → コマンドを送る → プロンプトが戻るまで待つ → 出力を返す」を代わりにやってくれるライブラリです。TextFSM（ntc-templates）で表の形の出力を辞書のリストにすると、列の位置を気にせず ver[\"serial\"] のように取り出せます。台数が増えると、つながらない機器が必ず出てきます。try / except で例外を受け止めて記録し、残りの機器を続けるのが基本です。パスワードを聞かれたら Minato#Adm1n。",
 196: "考え方：設定を「データ（何を）」と「テンプレート（どう書くか）」に分けると、機器が増えてもデータを足すだけで済み、まちがいも見つけやすくなります。いきなり入れずに --dry-run で目で確かめ、入れたら前後の差分で「何が変わったか」を残します。2 回目に（変更なし）になれば、何回流しても同じ（冪等）です。",
 197: "考え方：RESTCONF は「URL で設定の木の場所を指し、HTTP のメソッドで操作する」API です。画面の文字を読み取る Netmiko と違い、答えが JSON・XML のデータなので、Python でそのまま使えます。RESTCONF を使うユーザーは権限 15 が要り、そのために aaa new-model と aaa authorization exec default local を入れます。",
 198: "考え方：NETCONF は SSH の上で XML の RPC をやりとりする API です。subtree フィルターで欲しい所だけ読み、edit_config で書きます。candidate（下書き）を使うと、複数の変更をまとめて commit でき、途中で失敗したら discard_changes で捨てられます。lock は、ほかの人や別のスクリプトと同時に変えないためのものです。",
 199: "考え方：リソースモジュールは「どうなっていてほしいか（データ）」を渡すと、今の設定を読んで差だけをコマンドにします。merged は足す・変えるだけ、overridden はデータにないものを消します。データは Git で記録し、変更はブランチで試してマージ、まちがいは revert で取り消します。vault のパスワードは Vault#Pass1、netadmin のパスワードは vault の中です。",
}


def prompt(dev):
    return {"AUTO1": "[root@auto1]#"}.get(dev, "%s#" % dev)


def lines(dev, cmds):
    """確認のコマンドをプロンプト付きで（ssh で入った先は相手のプロンプト）"""
    out, inner = [], None
    for x in cmds:
        if not x:
            continue
        out.append("%s %s" % (prompt(inner or dev), x))
        m = re.match(r"ssh \S+@(\S+)$", x)
        if m:
            inner = m.group(1).upper()
        elif x == "exit" and inner:
            inner = None
    return out


def block(dev, cmds):
    if cmds and cmds[0] == "":
        cmds = cmds[1:]
    return "%s：\n\n```\n%s\n```\n" % (dev, "\n".join(cmds))


def main():
    md = []
    for n in sorted(ANS):
        A = ANS[n]
        md.append("<!--SEC a%d-->" % n)
        md.append("## 解答例 お題 %d %s\n" % (n, A["title"]))
        for i, s in enumerate(A["secs"], 1):
            t = re.sub(r"^[①-⑩]+\s*", "", s["t"])
            md.append("%d. %s\n" % (i, t))
            for st in s["do"]:
                md.append(block(st["dev"], st["cmds"]))
            parts = []
            for c in s["check"]:
                parts += lines(c["dev"], c["cmds"])
            if parts:
                md.append("確認：\n\n```\n%s\n```\n" % "\n".join(parts))
        if n in NOTE:
            md.append(NOTE[n] + "\n")
    md.append("<!--SEC a200-->")
    md.append("## 解答例 お題 200〜202 障害対応（ネットワークの自動化編）\n")
    md.append("| 件 | 原因 | 直し方 |\n| --- | --- | --- |")
    for t in TS:
        md.append("| %s | %s | %s |" % (t["no"], t["cause"].replace("|", "\\|"), t["fixs"].replace("|", "\\|")))
    md.append("")
    for t in TS:
        md.append("%s の直し方と確かめ方：\n" % t["no"])
        for st in t["fix"]:
            md.append(block(st[0], st[1]))
        parts = [p for v in t["verify"] for p in lines(v[0], v[1])]
        md.append("確認：\n\n```\n%s\n```\n" % "\n".join(parts))
    open("docs/answers_auto.md", "w", encoding="utf8").write("\n".join(md) + "\n")
    print(len("\n".join(md)))


if __name__ == "__main__":
    main()
