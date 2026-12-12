#!/usr/bin/env python3
"""List the lab files to back up and write backup_index.html (the backup artifact's page).
Prints a JSON map {published path: source path} for the Artifact tool's `files`."""
import os, json, html, time

HERE = os.path.dirname(os.path.abspath(__file__))
SKIP = {"sandbox.html", "sandbox_test.html", "v38.html", "backup_index.html"}
EXT = (".py", ".js", ".md", ".json", ".txt", ".html", ".css", ".csv")


def files():
    out = []
    for root, dirs, fs in os.walk(HERE):
        dirs[:] = [d for d in dirs if not d.startswith(".") and d not in ("__pycache__", "out", "tmp")]
        for f in fs:
            p = os.path.join(root, f)
            rel = os.path.relpath(p, HERE)
            if f in SKIP or not f.endswith(EXT):
                continue
            out.append(rel)
    return sorted(out)


def main():
    fs = files()
    rows = "\n".join("<tr><td><a href=\"%s\">%s</a></td><td>%d</td></tr>" % (html.escape(f), html.escape(f), os.path.getsize(os.path.join(HERE, f))) for f in fs)
    page = """<title>サンドボックス 開発用ソース</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
:root{--bg:#fff;--ink:#16202a;--muted:#5b6875;--line:#d5dce2}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){--bg:#11181f;--ink:#e3e9ee;--muted:#93a2ae;--line:#26333e}}
:root[data-theme="dark"]{--bg:#11181f;--ink:#e3e9ee;--muted:#93a2ae;--line:#26333e}
body{margin:0;background:var(--bg);color:var(--ink);font:14px/1.6 system-ui,sans-serif}
main{max-width:860px;margin:0 auto;padding:20px 16px}
table{border-collapse:collapse;width:100%%;font:12.5px ui-monospace,monospace}
td{border-bottom:1px solid var(--line);padding:4px 6px;overflow-wrap:anywhere}
td:last-child{text-align:right;color:var(--muted);white-space:nowrap}
a{color:inherit}
p{color:var(--muted)}
</style>
<main><h1>サンドボックス 開発用ソース</h1>
<p>ネットワーク サンドボックスを作るためのソース・ビルド・テスト一式の保管用です（%s 時点、%d ファイル）。作業環境が消えたときに、ここから戻します。</p>
<table>%s</table></main>
""" % (time.strftime("%Y-%m-%d %H:%M"), len(fs), rows)
    open(os.path.join(HERE, "backup_index.html"), "w", encoding="utf8").write(page)
    print(json.dumps({f: (os.path.join(HERE, f) if f.endswith((".js", ".md", ".json", ".txt", ".html", ".css", ".csv")) else {"from": os.path.join(HERE, f), "contentType": "text/plain"}) for f in fs}, ensure_ascii=False))


if __name__ == "__main__":
    main()
