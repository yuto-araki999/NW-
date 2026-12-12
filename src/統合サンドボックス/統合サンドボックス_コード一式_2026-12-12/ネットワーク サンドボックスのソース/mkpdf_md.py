# Markdown → PDF（Chromium）。使い方: python3 mkpdf_md.py 入力.md 出力.pdf "ヘッダーの題"
import sys, re, markdown, html
from playwright.sync_api import sync_playwright
src, dst, title = sys.argv[1], sys.argv[2], sys.argv[3]
md = open(src, encoding="utf-8").read()
md = re.sub(r"<!--.*?-->", "", md, flags=re.S)
body = markdown.markdown(md, extensions=["tables", "fenced_code", "sane_lists"])
css = """
@page { size: A4; margin: 16mm 15mm 18mm 15mm; }
body { font-family: 'Noto Sans CJK JP', 'Noto Sans JP', sans-serif; font-size: 10pt; line-height: 1.6; color: #1a1a1a; }
h1 { font-size: 18pt; margin: 0 0 10pt; border-bottom: 2px solid #1F4E79; padding-bottom: 4pt; }
h2 { font-size: 14pt; margin: 18pt 0 6pt; color: #1F4E79; border-left: 4px solid #1F4E79; padding-left: 6pt; page-break-after: avoid; }
h2:not(:first-of-type) { page-break-before: always; }
h3 { font-size: 11.5pt; margin: 12pt 0 4pt; page-break-after: avoid; }
p { margin: 4pt 0; }
ol, ul { margin: 4pt 0 4pt 18pt; padding: 0; }
li { margin: 2pt 0; }
pre { background: #f4f5f7; border: 1px solid #dde1e6; border-radius: 3px; padding: 6pt 8pt; font-size: 8.6pt; line-height: 1.45; white-space: pre-wrap; word-break: break-all; page-break-inside: auto; }
code { font-family: 'Noto Sans Mono CJK JP', 'DejaVu Sans Mono', monospace; font-size: 8.8pt; }
p code, li code, td code { background: #f0f1f3; padding: 0 2px; border-radius: 2px; }
table { border-collapse: collapse; width: 100%; margin: 6pt 0; font-size: 8.8pt; }
th, td { border: 1px solid #A6A6A6; padding: 3pt 5pt; vertical-align: top; text-align: left; }
th { background: #1F4E79; color: #fff; }
tr { page-break-inside: avoid; }
td:first-child { white-space: nowrap; }
"""
doc = "<!doctype html><html lang='ja'><head><meta charset='utf-8'><style>%s</style></head><body>%s</body></html>" % (css, body)
hdr = "<div style='font-size:7pt;color:#888;width:100%%;padding:0 15mm;font-family:sans-serif'>%s</div>" % html.escape(title)
ftr = "<div style='font-size:7pt;color:#888;width:100%;text-align:right;padding:0 15mm;font-family:sans-serif'><span class='pageNumber'></span> / <span class='totalPages'></span></div>"
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    pg.set_content(doc, wait_until="load")
    pg.pdf(path=dst, format="A4", print_background=True, display_header_footer=True, header_template=hdr, footer_template=ftr,
           margin={"top": "16mm", "bottom": "18mm", "left": "15mm", "right": "15mm"})
    b.close()
print("ok", dst)
