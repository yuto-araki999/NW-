# 振り直した Markdown（out/renum/md）→ Docs に流し込む Markdown と chip の表（out/renum/tabs/<tab id>.md・.blocks.json）
import re, json, sys, os
R = '/home/claude/lab/out/renum/'
TABS = {'00_はじめに.md': 'df1d3d74-26fe', '99_解答例（全お題）.md': 'a3571d36-f523'}
INTRO, ANS = 'df1d3d74-26fe', 'a3571d36-f523'
SENT = '進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は はじめに タブ、設定の答えは 解答例 タブにあります。'


def esc_line(l):
    """コードの外の * と <メール> を文字のまま出す（Docs の取り込みで斜体・リンクにされて消えるため）"""
    parts = re.split(r'(`[^`]*`)', l)
    for j in range(0, len(parts), 2):
        t = re.sub(r'(?<![\\*])\*(?!\*)', r'\\*', parts[j])
        t = re.sub(r'<(?=[^<>\s]+@[^<>\s]+>|https?:)', r'\\<', t)
        parts[j] = t
    return ''.join(parts)


def esc(md):
    out = []; code = False
    for l in md.split('\n'):
        if l.startswith('```'):
            code = not code; out.append(l); continue
        out.append(l if code else esc_line(l))
    return '\n'.join(out)


def build(md, refs, drop_h1=False):
    """refs：埋め込みの順の widget ノード id の一覧"""
    md = esc(md)
    if drop_h1:
        md = md.split('\n', 1)[1].lstrip('\n')
    B = {}; i = [0]
    def emb(m):
        k = 'e%d' % (i[0] + 1)
        B[k] = {'type': 'embed', 'ref': 'node/' + refs[i[0]], 'caption': m.group(1)}
        i[0] += 1
        return '<?claude block %s?>' % k
    md = re.sub(r'&#91;embedded content: (.*?)\\\]', emb, md)
    assert i[0] == len(refs), (i[0], len(refs))
    if SENT in md:
        B['t_intro'] = {'type': 'mention', 'ref': 'file/' + INTRO}
        B['t_ans'] = {'type': 'mention', 'ref': 'file/' + ANS}
        md = md.replace(SENT, '進め方・アドレス設計・共通の値・障害対応の進め方と報告書のひな形は <?claude block t_intro?> タブ、設定の答えは <?claude block t_ans?> タブにあります。')
    return md, B


if __name__ == '__main__':
    f, tid = sys.argv[1], sys.argv[2]
    refs = sys.argv[3].split(',') if len(sys.argv) > 3 and sys.argv[3] else []
    md, B = build(open(R + 'md/' + f, encoding='utf8').read(), refs, drop_h1=(len(sys.argv) > 4 and sys.argv[4] == 'noh1'))
    open(R + 'tabs/' + tid + '.md', 'w', encoding='utf8').write(md)
    json.dump(B, open(R + 'tabs/' + tid + '.blocks.json', 'w', encoding='utf8'), ensure_ascii=False)
    print(len(md), list(B))
