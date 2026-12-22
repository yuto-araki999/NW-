#!/usr/bin/env python3
"""資料(PPTX)の中のコード・コマンドの例を、シリーズごとに 1 つの Markdown(コード別紙)にまとめる。

  python3 gen_code_appendix.py <PPTX のあるフォルダ(docs)>

できるもの: docs/01_ACI/ACI_コード別紙.md など(GitHub で開くとスマホでも読みやすい)
"""
import glob, os, re, sys
from pptx import Presentation

E = 914400
SERIES = [
    ('01_ACI', 'ACI_コード別紙.md', 'Cisco ACI 入門', 'ACI入門*.pptx'),
    ('02_SD-WAN', 'SD-WAN_コード別紙.md', 'Cisco SD-WAN 入門', 'SD-WAN入門*.pptx'),
    ('03_SD-Access', 'SD-Access_コード別紙.md', 'Cisco SD-Access 入門', 'SD-Access_資料*.pptx'),
    ('08_無線LAN', '無線LAN_コード別紙.md', 'Cisco 無線 LAN 入門', '無線LAN_資料*.pptx'),
]

def is_code(sh):
    if not sh.has_text_frame:
        return False
    fns = [r.font.name for p in sh.text_frame.paragraphs for r in p.runs if r.text.strip()]
    return bool(fns) and all(f and 'Courier' in f for f in fns)

def label_of(slide, code):
    """コードの枠の上にある小さな見出し"""
    best = None
    for s in slide.shapes:
        if s is code or not s.has_text_frame or is_code(s) or s.is_placeholder:
            continue
        if abs(s.left - code.left) < 0.3 * E and 0 <= code.top - s.top < 0.6 * E and s.text_frame.text.strip():
            best = s
    return best.text_frame.text.strip() if best is not None else ''

def title_of(slide):
    for ph in slide.placeholders:
        if ph.placeholder_format.idx == 100:
            return ph.text_frame.text.strip()
    return ''

def main(root):
    for folder, out_name, series, pat in SERIES:
        decks = sorted(glob.glob(os.path.join(root, folder, pat)))
        if not decks:
            continue
        lines = [f'# {series} コード別紙', '',
                 '資料のスライドにあるコード・コマンド・出力の例を、スマホでも読みやすいように 1 か所にまとめたものです。',
                 '見出しの「p.」は、資料(PPTX・PDF)のページ番号です。',
                 'パスワードや鍵はラボ用の架空の値です。本物の値は書かないでください。', '']
        total = 0
        for f in decks:
            prs = Presentation(f)
            name = os.path.splitext(os.path.basename(f))[0]
            items = []
            for i, sl in enumerate(prs.slides, 1):
                codes = sorted([s for s in sl.shapes if is_code(s)], key=lambda s: (s.top, s.left))
                for c in codes:
                    text = '\n'.join(''.join(r.text for r in p.runs) for p in c.text_frame.paragraphs).rstrip()
                    items.append((i, title_of(sl), label_of(sl, c), text))
            if not items:
                continue
            lines += [f'## {name}', '']
            for i, t, lab, code in items:
                head = f'### p.{i} {t}' + (f' ― {lab}' if lab else '')
                lines += [head, '', '```', code.replace('```', "'''"), '```', '']
                total += 1
        out = os.path.join(root, folder, out_name)
        open(out, 'w', encoding='utf-8').write('\n'.join(lines))
        print(out, total, 'blocks')

if __name__ == '__main__':
    main(sys.argv[1])
