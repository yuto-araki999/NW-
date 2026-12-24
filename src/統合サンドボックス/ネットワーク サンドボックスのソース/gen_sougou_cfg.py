"""総合演習（お題 255）の解答例（docs/sougou/answers_255.md）のコードブロックを、完成形のテンプレートで使う JS の表 SG_CFG にする。
   キーはコードブロックの前の段落の「機器名（…）：」の機器名（同じ機器が 2 回目からは「機器名#2」…）。出力は add_sougou_cfg.js"""
import re, json
md = open('/home/claude/lab/docs/sougou/answers_255.md', encoding='utf8').read().split('\n')
out = {}; seen = {}; inb = False; buf = []; prev = ''; key = None
for l in md:
    if l.startswith('### 考えてみよう'): break
    if l.startswith('```'):
        if not inb:
            m = re.match(r'^([A-Za-z0-9\-・]+)(?:（[^）]*）)?(?: ?の[^：]*)?：', prev.strip())
            key = m.group(1).strip() if m else None
            if prev.strip().startswith('FL-STK の特権モード'): key = 'FL-STK!priv'
            if prev.strip().startswith('ダウンロードした'): key = None
            if key:
                n = seen.get(key, 0) + 1; seen[key] = n
                if n > 1: key = key + '#' + str(n)
            buf = []
        else:
            if key: out[key] = '\n'.join(buf)
            key = None
        inb = not inb; continue
    if inb: buf.append(l)
    elif l.strip(): prev = l
js = '/* 総合演習（お題 255）の解答例のコードブロック（gen_sougou_cfg.py が docs/sougou/answers_255.md から作る。手で直さない） */\nvar SG_CFG=' + json.dumps(out, ensure_ascii=False, indent=0) + ';\n'
open('/home/claude/lab/add_sougou_cfg.js', 'w', encoding='utf8').write(js)
print(len(out)); print(list(out.keys()))
