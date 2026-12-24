"""ほかのチャットのページ（lab.html・wlan.html）のお題の番号を、新しい番号にする（12/24 夕方、利用者の許可あり）。
   この 2 つは、振り直す前のサンドボックスを土台にした古い写しなので、統合サンドボックスと同じ add_renum.js を
   boot の前に差しこむ（テンプレートの名前・説明・枝番・申告・メモを開いたときに新しい番号にし、新しい番号の順に並べる）。
   テンプレートの準備のログ（azLog の「お題 N」）は文字のまま新しい番号にする。2 回当てても同じ（印で判定）。
   使い方：python3 tools/renum_pages.py 入力.html 出力.html"""
import sys, os, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import renum
HERE = os.path.dirname(os.path.abspath(__file__))
MARK = '/* renum_pages：お題の番号を新しい番号にする（add_renum.js の写し） */'
BOOT = '/* ---------------- boot ---------------- */'
src, dst = sys.argv[1], sys.argv[2]
s = open(src, encoding='utf8').read()
if MARK not in s:
    assert s.count(BOOT) == 1, 'boot の印が 1 つではない'
    js = open(os.path.join(HERE, '..', 'add_renum.js'), encoding='utf8').read().rstrip('\n')
    s = s.replace(BOOT, MARK + '\n' + js + '\n\n' + BOOT)
    n = 0
    def f(m):
        global n
        t = renum.tr_text(m.group(0), code=True)
        if t != m.group(0): n += 1
        return t
    s = re.sub(r'azLog\(N,"テンプレートの準備（お題 [^"]*"', f, s)
    print('azLog', n)
open(dst, 'w', encoding='utf8').write(s)
print(dst, len(s))
