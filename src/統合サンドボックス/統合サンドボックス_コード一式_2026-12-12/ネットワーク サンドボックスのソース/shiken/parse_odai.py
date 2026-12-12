"""お題集のタブ（Docs の markdown export）から、お題ごとの本文・確認項目を取り出す。
出力：shiken/odai.json（番号・題・分類・種類・元のお題・本文（確認の節を除く）・試験項目）"""
import re, json, os
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "..", "out", "odaisplit")
FILES = ["main.md", "sv1.md", "fp.md", "sv2.md", "sv3.md", "aws.md", "jp1.md", "wl.md", "lb.md", "auto.md", "az.md"]
CAT = {}
def put(cat, nums):
    for n in nums: CAT[n] = cat
put("LAN", [1, 7, 8, 19, 28, 36, 63, 66, 14, 23, 26, 31, 41, 44, 51, 65])
put("WAN", [2, 6, 20, 25, 29, 30, 35, 37, 39, 48, 54, 62, 15, 27, 32, 33, 40, 42, 45, 46, 47, 49, 50, 52, 53, 56, 64])
put("SEC", [3, 67, 68, 69, 73, 75, 76, 77, 99, 100, 101, 102, 16, 70, 71, 72, 74, 78, 103, 104, 105, 106])
put("ACI", [10, 21, 22, 79, 80, 81, 82, 24, 83, 84, 85, 86])
put("SDN", [12, 13, 18])
put("OPS", [5, 38, 55, 58, 59, 17, 34, 43, 57, 60, 61])
put("SV", list(range(87, 99)) + [107, 114] + list(range(121, 139)))
put("VIRT", [9, 108, 109, 110, 111, 112, 113, 115, 116, 117, 118, 119, 120])
put("AWS", [4] + list(range(139, 161)))
put("JP1", list(range(161, 179)))
put("WL", list(range(179, 187)))
put("LB", list(range(187, 195)))
put("AUTO", list(range(195, 203)))
put("AZ", list(range(203, 211)))
put("ALL", [11])
CATS = [("LAN", "LAN（スイッチング）", "LAN"), ("WAN", "ルーティングと WAN", "ルーティングとWAN"), ("SEC", "セキュリティ（FW・負荷分散）", "セキュリティ"),
        ("ACI", "データセンター（ACI）", "データセンターACI"), ("SDN", "SD-WAN・SD-Access", "SD-WAN・SD-Access"), ("OPS", "監視と運用", "監視と運用"),
        ("SV", "サーバー（Linux・Windows）", "サーバー"), ("VIRT", "仮想化・コンテナ・自動化", "仮想化・コンテナ・自動化"), ("AWS", "AWS", "AWS"), ("JP1", "JP1（運用管理）", "JP1"), ("WL", "無線 LAN", "無線LAN"), ("LB", "BIG-IP と Palo Alto", "BIG-IPとPaloAlto"), ("AUTO", "ネットワークの自動化", "ネットワークの自動化"), ("AZ", "Azure", "Azure"), ("ALL", "総合演習", "総合演習")]
CHECK_SECS = {"確認項目": "正常系", "セキュリティ試験": "セキュリティ", "障害試験": "故障"}


def split_item(t):
    t = t.strip()
    label = ""
    m = re.match(r"^([^：。、→]{2,24})：(.+)$", t)
    if m and not re.search(r"[a-z]{3,}\s", m.group(1)):
        label, t2 = m.group(1), m.group(2)
    else:
        t2 = t
    a, b = t2, ""
    if not re.search(r"tracert|traceroute|経路が|を通る", t2):
        # 最初の「→」で手順と期待結果に分ける。直後が「/renew」のようなコマンドの続きなら、次の「→」で分ける
        pos = [m.start() for m in re.finditer("→", t2)]
        for i in pos:
            prev, rest = t2[:i].rstrip(), t2[i + 1:].lstrip()
            if rest.startswith("/") or not rest:
                continue
            if prev.count("（") + prev.count("(") > prev.count("）") + prev.count(")"):   # かっこの中の「→」（any → 10.x など）
                continue
            if re.search(r"(\d|…|any)$", prev) and re.match(r"(\d|nat-|vpce-|pl-|igw-|tgw-)", rest):   # 経路・通信の向き（10.1 → 10.2、0.0.0.0/0 → nat-）
                continue
            a, b = t2[:i], rest
            break
    return {"label": label, "proc": a.strip(), "expect": b.strip(), "text": t}


def parse():
    out = {}
    for f in FILES:
        s = open(os.path.join(SRC, f), encoding="utf8").read()
        parts = re.split(r"(?m)^## (お題 \d+[^\n]*)\n", s)
        for i in range(1, len(parts), 2):
            h, body = parts[i], parts[i + 1]
            n = int(re.match(r"お題 (\d+)", h).group(1))
            # お題の節は次の「## 」まで（「## 障害対応のお題の進め方」などの共通の節は after に分けて持つ）
            after = ""
            mm = re.search(r"(?m)^## ", body)
            if mm:
                body, after = body[:mm.start()], body[mm.start():]
            if "以降（サーバー編）" in h:
                continue
            title = h[len("お題 %d " % n):].strip()
            ts = "障害対応" in title
            items, kept = [], []
            cur, cur_ticket, skipping, group = None, "", False, ""
            for line in body.split("\n"):
                m = re.match(r"^### (.+)$", line)
                if m:
                    head = m.group(1).strip()
                    cur = head
                    skipping = head in CHECK_SECS
                    group = ""
                    if ts and re.match(r"\d+-\d+ ", head):
                        cur_ticket = head
                    if skipping:
                        continue
                    kept.append(line)
                    continue
                mi = re.match(r"^\s*- \[[ x]\] (.+)$", line)
                if mi:
                    if skipping:
                        it = split_item(mi.group(1)); it["kind"] = CHECK_SECS[cur]; it["ticket"] = ""
                        if group and not it["label"]: it["label"] = group
                        items.append(it); continue
                    if ts and cur_ticket:
                        it = split_item(mi.group(1)); it["kind"] = "復旧確認"; it["ticket"] = cur_ticket
                        items.append(it); continue
                if skipping and (not line.strip() or line.startswith("  ")):
                    continue
                if skipping and line.strip():
                    t0 = line.strip()
                    if len(t0) <= 30 and not t0.endswith("。"):
                        group = t0          # 「第 1 段階」のような小見出し：あとの項目の試験項目にする
                    elif items and items[-1]["kind"] == CHECK_SECS[cur]:
                        # 確認の節の地の文（注記）は、その節の直前の項目の備考として残す
                        items[-1]["note"] = (items[-1].get("note", "") + " " + t0).strip()
                    continue
                kept.append(line)
            base = []
            if ts:
                base = list(dict.fromkeys(int(x) for x in re.findall(r"お題 (\d+)", body[:1500]) if int(x) != n))[:4]
            out[n] = {"no": n, "title": title, "cat": CAT.get(n), "ts": ts, "base": base, "src": f, "body": "\n".join(kept).strip("\n"), "after": after.strip("\n"), "items": items}
    return out


if __name__ == "__main__":
    O = parse()
    json.dump({"cats": CATS, "odai": O}, open(os.path.join(HERE, "odai.json"), "w", encoding="utf8"), ensure_ascii=False, indent=1)
    from collections import Counter
    print(len(O), "odai;", Counter(o["cat"] for o in O.values()))
    print("items", sum(len(o["items"]) for o in O.values()), Counter(i["kind"] for o in O.values() for i in o["items"]))
    print("no cat", [n for n, o in O.items() if not o["cat"]], "missing", [n for n in range(1, 195) if n not in O])
    nofail = [n for n, o in O.items() if not o["ts"] and not any(i["kind"] == "故障" for i in o["items"])]
    print("build without 故障", nofail, len(nofail))
    print("ts without items", [n for n, o in O.items() if o["ts"] and not o["items"]])
