#!/usr/bin/env python3
"""レビュー対応(2026-12)を、配った PPTX に後から当てるスクリプト。

  python3 apply_review.py <入力フォルダ(docs)> <出力フォルダ>

やること
  1. 本文の言い回しの修正(SD-WAN① 帯域・ACI① 一元管理 / Enforced など)
  2. 11pt 未満の文字を 11pt に(フッター・ページ番号も)
  3. コードの文字を 12pt 以上に。入りきらないときは枠を下へ広げ、
     それでも入らないときは続きのページを作って分ける
  4. 章の終わりに確認問題(問題のページと答えのページ)を入れる
  5. 最後のページの前に出典の一覧を入れる
"""
import copy, glob, hashlib, itertools, json, os, re, sys
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.dml import MSO_THEME_COLOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.oxml.ns import qn
from lxml import etree

HERE = os.path.dirname(os.path.abspath(__file__))
DATA = json.load(open(os.path.join(HERE, 'data.json'), encoding='utf-8'))
E = 914400
MX, CW, TOP, BOT = 0.6, 12.133, 1.75, 6.8
# 色はテーマの色で指定する(ACI は青緑、SD-WAN は青など、資料ごとの色に合わせるため)
DK1, DK2, LT2, WHITE = 'TEXT_1', 'TEXT_2', 'BACKGROUND_2', 'BACKGROUND_1'
AC1, AC2, AC3 = 'ACCENT_1', 'ACCENT_2', 'ACCENT_3'
FONT = 'Meiryo UI'
CHECK_DATES = '2026年12月13日〜19日'
APPENDIX = {'ACI': 'ACI_コード別紙.md', 'SD-WAN': 'SD-WAN_コード別紙.md', 'SD-Access': 'SD-Access_コード別紙.md'}

DECKS = [
    ('ACI1', '01_ACI/ACI入門①*.pptx', 'ACI'),
    ('ACI2', '01_ACI/ACI入門②*.pptx', 'ACI'),
    ('ACI3', '01_ACI/ACI入門③*.pptx', 'ACI'),
    ('WAN1', '02_SD-WAN/SD-WAN入門①*.pptx', 'SD-WAN'),
    ('WAN2', '02_SD-WAN/SD-WAN入門②*.pptx', 'SD-WAN'),
    ('WAN3', '02_SD-WAN/SD-WAN入門③*.pptx', 'SD-WAN'),
    ('SDA1', '03_SD-Access/*資料①*.pptx', 'SD-Access'),
    ('SDA2', '03_SD-Access/*資料②*.pptx', 'SD-Access'),
    ('SDA3', '03_SD-Access/*資料③*.pptx', 'SD-Access'),
]

# (元のページ番号, 直す前の文字, 直した後の文字)。直す前の文字は 1 つの run の中にあること
TEXT_FIXES = {
    'WAN1': [
        (24, '帯域を足し算', '帯域を足し算(全体として)'),
        (24, '  安いインターネット回線で帯域を増やせる',
         '  全体として複数の回線を同時に使える(1 つの通信は選ばれた回線を通るので、速さは回線の合計にならない)'),
    ],
    'ACI1': [
        (13, '例:個別ログインが不要に', '例:スイッチごとの設定作業が不要に'),
        (15, '目的② 一元管理:管理の入口は APIC だけ', '目的② 一元管理:設定の入口は APIC'),
        (15, 'どの方法で操作しても、相手はAPIC。スイッチに個別ログインする必要はありません',
         '設定は APIC から入れます。スイッチに入って show で状態を確かめることはできます'),
        (15, '管理の入口はAPICだけ', '設定の入口はAPIC'),
        (15, '  GUI・CLI・REST APIのどれを使っても操作対象はAPIC',
         '  GUI・CLI・REST APIのどれでも、設定はAPICに入れる(スイッチでは show で確認)'),
        (15, '「どこで設定するんだっけ?」に迷わない。管理ポイントが1つになることで運用の負荷が大きく下がります',
         '「どこで設定するんだっけ?」に迷わない。設定の入口が1つになることで運用の負荷が大きく下がります'),
        (16, 'グループ(EPG)が違えば、許可(Contract)するまで通信できません',
         'VRF が Enforced(既定)なら、EPG が違うと Contract で許可するまで通信できません'),
        (16, '  EPGが違えば、許可するまで通信できない', '  VRF が Enforced(既定)なら、EPGが違うと許可するまで通信できない'),
        (16, '従来の「全部許可してACLで絞る(ブラックリスト)」から「必要なものだけ許可する(ホワイトリスト)」へ',
         'VRF を Unenforced にすると Contract なしで通信できます(資料②「VRF:Enforced と Unenforced」)。既定は「必要なものだけ許可する」ホワイトリスト型です'),
        (49, '同じEPG内は自由、異なるEPG間は Contract がなければ通信できません',
         '同じEPG内は自由、異なるEPG間は Contract が必要です(VRF が Enforced(既定)のとき)'),
        (49, 'Contractがなければ通信できない', 'Contractがなければ通信できない(VRF が Enforced のとき)'),
    ],
    'SDA1': [
        (46, '認証に成功するまで DHCP など最小限以外は通さない', '認証に成功するまで、認証のやり取り(EAP)以外は通さない'),
    ],
    'SDA2': [
        (40, 'DHCP・EAP など最小限', 'EAP(認証のやり取り)だけ。DHCP も通らない'),
    ],
}

# ---------------------------------------------------------------- 文字幅の目安
def em_width(s, latin=0.55):
    w = 0.0
    for c in s:
        o = ord(c)
        w += 1.0 if (o > 0x2E7F or 0xFF00 <= o <= 0xFFEF) else latin
    return w

def code_width_in(s, size):
    return sum(1.0 if ord(c) > 0x2E7F else 0.6 for c in s) * size / 72

def code_rows(lines, size, avail_w):
    rows = 0
    for ln in lines:
        w = code_width_in(ln, size)
        rows += max(1, -(-w // avail_w)) if w > 0 else 1
    return int(rows)

LH = 1.2  # Courier New の行の高さ(文字の大きさの何倍か)

# ---------------------------------------------------------------- 共通の小物
def iter_runs(shapes):
    for sh in shapes:
        if sh.shape_type == 6:  # グループ
            yield from iter_runs(sh.shapes)
            continue
        if sh.has_text_frame:
            for p in sh.text_frame.paragraphs:
                for r in p.runs:
                    yield sh, p, r
        if getattr(sh, 'has_table', False) and sh.has_table:
            for row in sh.table.rows:
                for c in row.cells:
                    for p in c.text_frame.paragraphs:
                        for r in p.runs:
                            yield sh, p, r

def is_code(sh):
    if not sh.has_text_frame:
        return False
    fns = [r.font.name for p in sh.text_frame.paragraphs for r in p.runs if r.text.strip()]
    return bool(fns) and all(f and ('Courier' in f or 'Consolas' in f or 'Mono' in f) for f in fns)

def bbox(sh):
    return sh.left / E, sh.top / E, sh.width / E, sh.height / E

def set_font(run, size=None, bold=None, color=None, face=FONT):
    f = run.font
    if size is not None:
        f.size = Pt(size)
    if bold is not None:
        f.bold = bold
    if color is not None:
        f.color.theme_color = getattr(MSO_THEME_COLOR, color)
    rPr = run._r.get_or_add_rPr()
    rPr.set('lang', 'ja-JP')
    for tag in ('a:latin', 'a:ea', 'a:cs'):
        el = rPr.find(qn(tag))
        if el is None:
            el = etree.SubElement(rPr, qn(tag))
        el.set('typeface', face)

def tb(slide, x, y, w, h, paras, anchor=MSO_ANCHOR.TOP, name=None):
    """paras: [[(text, size, bold, color, link), ...], ...]、または {'runs':…, 'space_after':pt}"""
    s = slide.shapes.add_textbox(Emu(int(x * E)), Emu(int(y * E)), Emu(int(w * E)), Emu(int(h * E)))
    if name:
        s.name = name
    tf = s.text_frame
    tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = anchor
    for i, para in enumerate(paras):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        runs, sa = (para['runs'], para.get('space_after', 0)) if isinstance(para, dict) else (para, 0)
        if sa:
            p.space_after = Pt(sa)
        for (t, size, bold, color, *rest) in runs:
            r = p.add_run()
            r.text = t
            set_font(r, size, bold, color)
            if rest and rest[0]:
                r.hyperlink.address = rest[0]
    return s

def rect(slide, x, y, w, h, fill, shape=MSO_SHAPE.RECTANGLE, name=None):
    s = slide.shapes.add_shape(shape, Emu(int(x * E)), Emu(int(y * E)), Emu(int(w * E)), Emu(int(h * E)))
    s.fill.solid()
    s.fill.fore_color.theme_color = getattr(MSO_THEME_COLOR, fill)
    s.line.fill.background()
    s.shadow.inherit = False
    if name:
        s.name = name
    if shape == MSO_SHAPE.ROUNDED_RECTANGLE:
        s.adjustments[0] = 0.18
    return s

def chip(slide, x, y, w, h, text, fill, color=WHITE, size=14):
    s = rect(slide, x, y, w, h, fill, MSO_SHAPE.ROUNDED_RECTANGLE)
    tf = s.text_frame
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = MSO_ANCHOR.MIDDLE
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER
    r = p.add_run()
    r.text = text
    set_font(r, size, True, color)
    return s

# ---------------------------------------------------------------- スライドの順番・セクション
P14 = 'http://schemas.microsoft.com/office/powerpoint/2010/main'

def sld_id_lst(prs):
    return prs.part._element.find(qn('p:sldIdLst'))

def sld_id_of(prs, slide):
    for el in sld_id_lst(prs):
        if el.get(qn('r:id')) and prs.part.related_part(el.get(qn('r:id'))) is slide.part:
            return el
    raise KeyError

def section_entries(prs):
    return prs.part._element.findall('.//{%s}sldId' % P14)

def move_after(prs, new_slide, ref_slide, before=False):
    """新しいスライドを ref_slide の直後(before=True なら直前)へ。セクションの一覧も合わせる"""
    lst = sld_id_lst(prs)
    new_el, ref_el = sld_id_of(prs, new_slide), sld_id_of(prs, ref_slide)
    lst.remove(new_el)
    idx = list(lst).index(ref_el)
    lst.insert(idx if before else idx + 1, new_el)
    new_id, ref_id = new_el.get('id'), ref_el.get('id')
    for s in section_entries(prs):  # 古い登録があれば消す
        if s.get('id') == new_id:
            s.getparent().remove(s)
    for s in section_entries(prs):
        if s.get('id') == ref_id:
            parent = s.getparent()
            ne = etree.Element('{%s}sldId' % P14)
            ne.set('id', new_id)
            i = list(parent).index(s)
            parent.insert(i if before else i + 1, ne)
            break

def insert_before(prs, new_slide, anchor_slide):
    """anchor_slide の直前へ。セクションは、直前のスライドと同じところに入れる"""
    lst = sld_id_lst(prs)
    els = list(lst)
    i = els.index(sld_id_of(prs, anchor_slide))
    pred_el = els[i - 1]
    pred = prs.part.related_part(pred_el.get(qn('r:id'))).slide
    if pred is new_slide:
        return
    move_after(prs, new_slide, pred)

def copy_slide_number(src_slide, dst_slide):
    for sh in src_slide.shapes:
        if sh.is_placeholder and sh._element.find('.//' + qn('p:ph')).get('type') == 'sldNum':
            dst_slide.shapes._spTree.append(copy.deepcopy(sh._element))
            return

def duplicate_slide(prs, src):
    new = prs.slides.add_slide(src.slide_layout)
    tree = new.shapes._spTree
    for sh in list(new.shapes):
        tree.remove(sh._element)
    rid_map = {}
    for rid, rel in src.part.rels.items():
        if 'slideLayout' in rel.reltype or 'notesSlide' in rel.reltype:
            continue
        if rel.is_external:
            rid_map[rid] = new.part.relate_to(rel.target_ref, rel.reltype, is_external=True)
        else:
            rid_map[rid] = new.part.relate_to(rel.target_part, rel.reltype)
    for el in src.shapes._spTree:
        if el.tag in (qn('p:nvGrpSpPr'), qn('p:grpSpPr')):
            continue
        ne = copy.deepcopy(el)
        for node in ne.iter():
            for attr in (qn('r:embed'), qn('r:link'), qn('r:id')):
                v = node.get(attr)
                if v in rid_map:
                    node.set(attr, rid_map[v])
        tree.append(ne)
    # 背景
    bg = src._element.cSld.find(qn('p:bg'))
    if bg is not None:
        new._element.cSld.insert(0, copy.deepcopy(bg))
    return new

def new_content_slide(prs, ref_slide, title, lead):
    layout = {l.name: l for l in prs.slide_layouts}['CONTENT']
    s = prs.slides.add_slide(layout)
    for ph in s.placeholders:
        idx = ph.placeholder_format.idx
        if idx == 100:
            ph.text_frame.text = title
            fit_title(ph)
        elif idx == 101:
            ph.text_frame.text = lead
    copy_slide_number(ref_slide, s)
    return s

def fit_title(ph):
    t = ph.text_frame.text
    size = 28 if em_width(t) <= 30.5 else 24
    for p in ph.text_frame.paragraphs:
        for r in p.runs:
            r.font.size = Pt(size)

def title_ph(slide):
    for ph in slide.placeholders:
        if ph.placeholder_format.idx == 100:
            return ph
    return None

# ---------------------------------------------------------------- 1. 言い回し
def apply_text_fixes(slides, fixes, log):
    for n, old, new in fixes:
        sl = slides[n - 1]
        hit = 0
        for sh, p, r in iter_runs(sl.shapes):
            if old in r.text and new not in r.text:
                r.text = r.text.replace(old, new)
                hit += 1
        if hit != 1:
            raise SystemExit(f'text fix not applied once (p{n}): {old!r} hits={hit}')
        log.append(f'p{n}: 「{old.strip()}」→「{new.strip()}」')

def special_fixes(key, slides, log):
    """文字を大きくすると重なる所の手直し"""
    if key == 'ACI2':
        sl = slides[66 - 1]
        for sh in sl.shapes:
            if sh.has_text_frame and sh.text_frame.text == 'provide /\nconsume':
                ps = sh.text_frame.paragraphs
                ps[0].runs[0].text = 'provide / consume'
                for p in ps[1:]:
                    p._p.getparent().remove(p._p)
                sh.width = Emu(int(1.5 * E))
                log.append('p66: 「provide / consume」を 1 行に')

# ---------------------------------------------------------------- 2. 小さい文字
def bump_small_fonts(prs, slides, log):
    cnt = 0
    for i, sl in enumerate(slides, 1):
        for sh, p, r in iter_runs(sl.shapes):
            if is_code(sh) if sh.has_text_frame else False:
                continue
            if r.font.size is not None and r.font.size.pt < 11 and r.text.strip():
                r.font.size = Pt(11)
                cnt += 1
        # ページ番号などの既定の大きさ
        for el in sl.shapes._spTree.iter(qn('a:defRPr'), qn('a:rPr'), qn('a:endParaRPr')):
            sz = el.get('sz')
            if sz and int(sz) < 1100 and not is_code_el(el):
                el.set('sz', '1100')
    # マスターとレイアウト(フッター・ページ番号)
    parts = [prs.slide_master] + list(prs.slide_layouts)
    for part in parts:
        for el in part._element.iter(qn('a:defRPr'), qn('a:rPr'), qn('a:endParaRPr')):
            sz = el.get('sz')
            if sz and int(sz) < 1100:
                el.set('sz', '1100')
    log.append(f'11pt 未満の文字 {cnt} か所を 11pt に(フッターとページ番号も 11pt)')

def is_code_el(el):
    lat = el.find(qn('a:latin'))
    return lat is not None and 'Courier' in (lat.get('typeface') or '')

# ---------------------------------------------------------------- 3. コード
CODE_MIN = 12.0

def code_groups(slide):
    shapes = list(slide.shapes)
    groups = []
    for c in shapes:
        if not is_code(c):
            continue
        cx, cy, cw, ch = bbox(c)
        box = None
        for s in shapes:
            if s is c or s.shape_type != 1:
                continue
            x, y, w, h = bbox(s)
            if x <= cx + 1e-3 and y <= cy + 1e-3 and x + w >= cx + cw - 1e-3 and y + h >= cy + ch - 1e-3:
                box = s
        label = None
        if box is not None:
            bx, by, bw, bh = bbox(box)
            for s in shapes:
                if s in (c, box) or not s.has_text_frame or is_code(s) or s.is_placeholder:
                    continue
                x, y, w, h = bbox(s)
                if bx - 1e-3 <= x and by - 1e-3 <= y and y + h <= cy + 1e-3 and x + w <= bx + bw + 1e-3:
                    label = s
        groups.append({'code': c, 'box': box, 'label': label})
    return groups

def free_bottom(slide, g):
    bx, by, bw, bh = bbox(g['box'])
    members = {id(g['code']), id(g['box']), id(g['label'])}
    limit = BOT
    for s in slide.shapes:
        if id(s) in members or s.is_placeholder:
            continue
        x, y, w, h = bbox(s)
        if x < bx + bw - 0.02 and x + w > bx + 0.02 and y >= by + bh - 0.05:
            limit = min(limit, y - 0.15)
    return limit

def para_text(p):
    return ''.join(r.text for r in p.runs)

def set_code_size(code_shape, size):
    for p in code_shape.text_frame.paragraphs:
        for r in p.runs:
            r.font.size = Pt(size)
        epr = p._p.find(qn('a:endParaRPr'))
        if epr is not None:
            epr.set('sz', str(int(size * 100)))

def resize_group(g, new_bottom):
    """枠の下端を new_bottom(インチ)にし、コードの欄も同じだけ伸ばす"""
    bx, by, bw, bh = bbox(g['box'])
    d = new_bottom - (by + bh)
    g['box'].height = Emu(int((bh + d) * E))
    g['code'].height = Emu(int((bbox(g['code'])[3] + d) * E))

def split_point(lines, cap):
    """cap 行までで、区切りのよいところ(字下げのない行・! の行の前)を探す"""
    if len(lines) <= cap:
        return len(lines)
    for k in range(cap, max(int(cap * 0.6), 1) - 1, -1):
        nxt = lines[k] if k < len(lines) else ''
        if not nxt.startswith(' ') or nxt.strip() in ('!', ''):
            return k
    return cap

def fit_lines(lines, size, avail_w, avail_h):
    """先頭から何行が入るか"""
    n, rows = 0, 0
    lh = size * LH / 72
    for ln in lines:
        r = code_rows([ln], size, avail_w)
        if (rows + r) * lh > avail_h + 1e-6:
            break
        rows += r
        n += 1
    return n

def process_code(prs, slides, log):
    added = []  # (元のスライド, 続きのスライド) を順に
    for idx, sl in enumerate(slides, 1):
        groups = code_groups(sl)
        if not groups:
            continue
        need_split = []
        for g in groups:
            c = g['code']
            sizes = [r.font.size.pt for p in c.text_frame.paragraphs for r in p.runs if r.font.size]
            cur = min(sizes) if sizes else CODE_MIN
            size = max(cur, CODE_MIN)
            lines = [para_text(p) for p in c.text_frame.paragraphs]
            cx, cy, cw, ch = bbox(c)
            if g['box'] is None:
                set_code_size(c, size)
                continue
            fb = free_bottom(sl, g)
            bx, by, bw, bh = bbox(g['box'])
            pad_bottom = (by + bh) - (cy + ch)
            max_ch = fb - pad_bottom - cy
            wide_w = bw - 0.24
            cands = [cur] if cur >= CODE_MIN else [CODE_MIN, 11.5, 11.0]
            chosen = None
            for sz in cands:
                lw = max(code_width_in(l, sz) for l in lines) + 0.03
                if lw > wide_w + 1e-6:
                    continue
                need_h = len(lines) * sz * LH / 72
                if need_h > max_ch + 1e-6:
                    continue
                chosen = (sz, lw, need_h)
                break
            if chosen:
                sz, lw, need_h = chosen
                notes = []
                if lw > cw + 1e-6:
                    c.left = Emu(int((bx + 0.12) * E))
                    c.width = Emu(int(wide_w * E))
                    notes.append('左右の余白をつめた')
                if need_h > ch + 1e-6:
                    resize_group(g, cy + need_h + pad_bottom + 0.05)
                    notes.append('枠を下へ広げた')
                if sz != cur:
                    set_code_size(c, sz)
                if sz != cur or notes:
                    log.append(f'p{idx}: コード {cur:g}pt → {sz:g}pt' + (f'({"・".join(notes)})' if notes else ''))
                continue
            size = max(cur, CODE_MIN)
            if max(code_width_in(l, size) for l in lines) > cw and max(code_width_in(l, size) for l in lines) + 0.03 <= wide_w:
                c.left = Emu(int((bx + 0.12) * E))
                c.width = Emu(int(wide_w * E))
                cx, cy, cw, ch = bbox(c)
            # 入りきらない → 分ける
            if max_ch > ch:
                resize_group(g, fb)
                cx, cy, cw, ch = bbox(c)
            cap = fit_lines(lines, size, cw, ch)
            k = split_point(lines, cap)
            set_code_size(c, size)
            need_split.append((g, lines, k, size, cur))
        if not need_split:
            continue
        # 続きのページを作る(必要なら何枚でも)
        parts_total = 1
        chunks_per_group = []
        for g, lines, k, size, cur in need_split:
            rest = lines[k:]
            avail_w = CW - 0.4 if len(need_split) == 1 else bbox(g['code'])[2]
            avail_h = BOT - (TOP + (0.45 if g['label'] is not None else 0.15)) - 0.1
            chunks = []
            while rest:
                cap = fit_lines(rest, size, avail_w, avail_h)
                kk = split_point(rest, cap)
                chunks.append(rest[:kk])
                rest = rest[kk:]
            chunks_per_group.append(chunks)
            parts_total = max(parts_total, 1 + len(chunks))
            # 元のページは k 行まで
            paras = g['code'].text_frame.paragraphs
            for p in paras[k:]:
                p._p.getparent().remove(p._p)
            log.append(f'p{idx}: コード {cur:g}pt → {size:g}pt、{len(lines)} 行を {1 + len(chunks)} ページに分けた')
        tph = title_ph(sl)
        base_title = tph.text_frame.text if tph is not None else ''
        prev = sl
        for part in range(2, parts_total + 1):
            ns = duplicate_slide(prs, sl)
            # コードの枠と見出し以外を消す
            keep = set()
            for gi, (g, lines, k, size, cur) in enumerate(need_split):
                if len(chunks_per_group[gi]) >= part - 1:
                    keep.update({g['code'].shape_id, g['box'].shape_id})
                    if g['label'] is not None:
                        keep.add(g['label'].shape_id)
            groups_new = {}
            for s in list(ns.shapes):
                if s.is_placeholder:
                    continue
                if s.shape_id not in keep:
                    s._element.getparent().remove(s._element)
                else:
                    groups_new[s.shape_id] = s
            live = [(gi, t) for gi, t in enumerate(need_split) if len(chunks_per_group[gi]) >= part - 1]
            n_live = len(live)
            for j, (gi, (g, lines, k, size, cur)) in enumerate(live):
                box = groups_new[g['box'].shape_id]
                code = groups_new[g['code'].shape_id]
                label = groups_new.get(g['label'].shape_id) if g['label'] is not None else None
                if n_live == 1 and len(need_split) == 1:
                    x, w = MX, CW
                else:
                    x, w = bbox(g['box'])[0], bbox(g['box'])[2]
                box.name = 'code-box-cont'
                box.left, box.top, box.width, box.height = Emu(int(x * E)), Emu(int(TOP * E)), Emu(int(w * E)), Emu(int((BOT - TOP) * E))
                top_code = TOP + (0.45 if label is not None else 0.15)
                code.left, code.top = Emu(int((x + 0.2) * E)), Emu(int(top_code * E))
                code.width, code.height = Emu(int((w - 0.4) * E)), Emu(int((BOT - 0.1 - top_code) * E))
                if label is not None:
                    label.left, label.top, label.width = Emu(int((x + 0.2) * E)), Emu(int((TOP + 0.12) * E)), Emu(int((w - 0.4) * E))
                    for p in label.text_frame.paragraphs:
                        if p.runs:
                            p.runs[-1].text = p.runs[-1].text + '(続き)'
                            break
                # 行を入れ替える
                chunk = chunks_per_group[gi][part - 2]
                paras = code.text_frame.paragraphs
                proto = copy.deepcopy(next(p._p for p in paras if p.runs))
                txBody = paras[0]._p.getparent()
                for p in paras:
                    txBody.remove(p._p)
                for line in chunk:
                    np_ = copy.deepcopy(proto)
                    rs = np_.findall(qn('a:r'))
                    for extra in rs[1:]:
                        np_.remove(extra)
                    rs[0].find(qn('a:t')).text = line
                    txBody.append(np_)
            ph = title_ph(ns)
            if ph is not None:
                ph.text_frame.paragraphs[0].runs[0].text = f'{base_title}({part}/{parts_total})'
                for r in ph.text_frame.paragraphs[0].runs[1:]:
                    r.text = ''
                fit_title(ph)
            move_after(prs, ns, prev)
            prev = ns
            added.append((sl, ns))
        if tph is not None:
            tph.text_frame.paragraphs[0].runs[0].text = f'{base_title}(1/{parts_total})'
            for r in tph.text_frame.paragraphs[0].runs[1:]:
                r.text = ''
            fit_title(tph)
    return added

# ---------------------------------------------------------------- 4. 確認問題
LETTERS = 'ABC'

def order_choices(q):
    perms = list(itertools.permutations(range(len(q['choices']))))
    h = int(hashlib.md5(q['q'].encode('utf-8')).hexdigest(), 16)
    perm = perms[h % len(perms)]
    choices = [q['choices'][i] for i in perm]
    ans = perm.index(0)
    return choices, ans

def quiz_slides(prs, ref_slide, sec_no, sec_title, qs):
    name = f'{sec_no} {sec_title}' if sec_no.startswith('Phase') else sec_title
    n = len(qs)
    gap = 0.18
    ch = min((BOT - TOP - gap * (n - 1)) / n, 1.75)
    # 問題
    s1 = new_content_slide(prs, ref_slide, f'確認問題 ― {name}',
                           'この章の内容を思い出して、正しいものを 1 つ選びましょう(答えは次のページ)')
    s2 = new_content_slide(prs, ref_slide, f'確認問題の答え ― {name}',
                           '答えと解説です。あいまいだったところは、この章のページに戻って確かめましょう')
    for i, q in enumerate(qs):
        y = TOP + i * (ch + gap)
        choices, ans = order_choices(q)
        # 問題のページ
        rect(s1, MX, y, CW, ch, LT2, name=f'quiz-card-{i + 1}')
        chip(s1, MX + 0.2, y + 0.16, 0.62, 0.4, f'Q{i + 1}', AC1)
        qlines = max(1, -(-em_width(q['q']) * 15 / 72 // (CW - 1.15)))
        qh = 0.32 * qlines
        tb(s1, MX + 1.0, y + 0.16, CW - 1.2, qh + 0.05, [[(q['q'], 15, True, DK2)]], name=f'quiz-q-{i + 1}')
        paras = [{'runs': [(f'{LETTERS[j]}  ', 14, True, AC1), (c, 14, False, DK1)], 'space_after': 3}
                 for j, c in enumerate(choices)]
        tb(s1, MX + 1.0, y + 0.16 + qh + 0.12, CW - 1.2, ch - qh - 0.35, paras, name=f'quiz-choices-{i + 1}')
        # 答えのページ
        rect(s2, MX, y, CW, ch, LT2, name=f'answer-card-{i + 1}')
        chip(s2, MX + 0.2, y + 0.16, 0.62, 0.4, f'Q{i + 1}', AC1)
        tb(s2, MX + 1.0, y + 0.16, CW - 1.2, ch - 0.3, [
            {'runs': [(q['q'], 13, False, AC3)], 'space_after': 4},
            {'runs': [(f'答え {LETTERS[ans]}  ', 15, True, AC1), (q['choices'][0], 15, True, DK2)], 'space_after': 4},
            {'runs': [(q['exp'], 14, False, DK1)]},
        ], name=f'answer-text-{i + 1}')
    return [s1, s2]

def insert_quizzes(prs, slides, key, log):
    data = DATA['quizzes'].get(key, [])
    by_sec = {c['sec']: c['qs'] for c in data}
    sec_slides = [(i, sl) for i, sl in enumerate(slides) if sl.slide_layout.name == 'SECTION']
    end_idx = next(i for i, sl in enumerate(slides) if sl.slide_layout.name == 'END')
    ref = slides[1]
    done = []
    for j, (i, sl) in enumerate(sec_slides):
        texts = [sh.text_frame.text for sh in sl.placeholders if sh.has_text_frame]
        ph = {p.placeholder_format.idx: p.text_frame.text for p in sl.placeholders}
        sec_no = sl.placeholders[0].text_frame.text if False else None
        # 章番号は大きな数字、章名は title
        num = title = ''
        for p in sl.placeholders:
            t = p.text_frame.text.strip()
            typ = p._element.find('.//' + qn('p:ph')).get('type')
            if typ == 'title':
                title = t
            elif not num and (re.fullmatch(r'\d{2}', t) or t.startswith('Phase')):
                num = t
        if num not in by_sec:
            continue
        nxt = sec_slides[j + 1][0] if j + 1 < len(sec_slides) else end_idx
        last = slides[nxt - 1]
        new = quiz_slides(prs, ref, num, title, by_sec[num])
        # last の後ろ(=次の章の前)へ。分けたコードの続きがあれば、その後ろ
        anchor = slides[nxt]
        for s in new:
            insert_before(prs, s, anchor)
        done.append(f'{num}({len(by_sec[num])} 問)')
    missing = set(by_sec) - {d.split('(')[0] for d in done}
    if missing:
        raise SystemExit(f'{key}: quiz sections not found {missing}')
    log.append('確認問題:' + '、'.join(done))

# ---------------------------------------------------------------- 5. 出典
def insert_sources(prs, slides, family, log):
    src = DATA['sources'][family]
    items = src['items']
    per = 4
    pages = [items[i:i + per] for i in range(0, len(items), per)]
    end = next(sl for sl in slides if sl.slide_layout.name == 'END')
    ref = slides[1]
    has_code = any(is_code(sh) for sl in slides for sh in sl.shapes if sh.has_text_frame)
    for pi, page in enumerate(pages, 1):
        t = '出典・参考資料' + (f'({pi}/{len(pages)})' if len(pages) > 1 else '')
        s = new_content_slide(prs, ref, t, f'このシリーズの対象:{src["target"]}')
        bh = 1.1
        gap = (BOT - 0.7 - TOP - bh * per) / (per - 1)
        for k, it in enumerate(page):
            y = TOP + k * (bh + gap)
            rect(s, MX, y, 0.08, bh, AC1, name=f'src-bar-{k + 1}')
            tb(s, MX + 0.25, y, CW - 0.3, bh, [
                {'runs': [(it['name'], 14, True, DK2)], 'space_after': 2},
                {'runs': [('対象の版:', 12, True, AC3), (it['ver'], 12, False, AC3)], 'space_after': 2},
                {'runs': [(it['url'], 11, False, AC1, it['url'])]},
            ], name=f'src-{k + 1}')
        note = [[(f'確認日:{CHECK_DATES}。リンク先は更新されることがあるので、使う前に最新の版を確かめてください', 12, False, AC3)]]
        if has_code:
            note.append([(f'この資料のコード・コマンドの例は、別紙「{APPENDIX[family]}」にもまとめています(スマホで読みやすい形)', 12, False, AC3)])
        tb(s, MX, BOT - 0.6, CW, 0.6, note, anchor=MSO_ANCHOR.BOTTOM, name='src-checked')
        insert_before(prs, s, end)
    log.append(f'出典:{len(items)} 件({len(pages)} ページ)')

# ---------------------------------------------------------------- main
def run(src_root, out_root):
    report = {}
    for key, pat, family in DECKS:
        files = glob.glob(os.path.join(src_root, pat))
        assert len(files) == 1, (pat, files)
        f = files[0]
        prs = Presentation(f)
        slides = list(prs.slides)
        before = len(slides)
        log = []
        apply_text_fixes(slides, TEXT_FIXES.get(key, []), log)
        bump_small_fonts(prs, slides, log)
        special_fixes(key, slides, log)
        process_code(prs, slides, log)
        insert_quizzes(prs, slides, key, log)
        insert_sources(prs, slides, family, log)
        rel = os.path.relpath(f, src_root)
        out = os.path.join(out_root, rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        prs.save(out)
        after = len(Presentation(out).slides)
        report[rel] = {'before': before, 'after': after, 'log': log}
        print(f'== {rel}: {before} → {after} ページ')
        for l in log:
            print('   ', l)
    json.dump(report, open(os.path.join(out_root, 'review_report.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

if __name__ == '__main__':
    run(sys.argv[1], sys.argv[2])
