# -*- coding: utf-8 -*-
"""Shared Excel framework: parameter sheets (block tables with checks) and detailed procedure workbooks."""
import re, math, unicodedata
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import FormulaRule

FONT = 'Meiryo UI'
NAVY, TEAL, GRAY, LT = '0B2545', '00838F', '5B6B7A', 'EEF3F6'
YEL, BLUE, GREEN = 'FFF6D5', '0000FF', '008000'
thin = Side(style='thin', color='C9D3DC')
BORDER = Border(left=thin, right=thin, top=thin, bottom=thin)
OKFILL = PatternFill('solid', start_color='DFF0E3', end_color='DFF0E3')
NAFILL = PatternFill('solid', start_color='ECECEC', end_color='ECECEC')
REDFILL = PatternFill('solid', start_color='FCE4E4', end_color='FCE4E4')

def F(**k):
    base = dict(name=FONT, size=10); base.update(k); return Font(**base)
def fill(c):
    return PatternFill('solid', start_color=c, end_color=c)
def text_units(t):
    return sum(2 if unicodedata.east_asian_width(ch) in 'WF' else 1 for ch in str(t))
def lines_needed(t, width):
    if t is None or str(t).startswith('='):
        return 1
    usable = max(width * 0.95 - 1, 4)
    return sum(max(1, math.ceil(text_units(p) / usable)) for p in str(t).split('\n'))
def style_cell(c, font=None, fl=None, align=None, border=True, fmt=None):
    if font: c.font = font
    if fl: c.fill = fl
    c.alignment = align or Alignment(vertical='center', wrap_text=True)
    if border: c.border = BORDER
    if fmt: c.number_format = fmt
CENTER = Alignment(horizontal='center', vertical='center', wrap_text=True)

# ====================================================================== parameter sheets
def col(h, w=16, note='', kind='in', f=None, dv=None, fmt=None):
    return dict(h=h, w=w, note=note, kind=kind, f=f, dv=dv, fmt=fmt)
def chk(h, f, note='自動チェック', w=11):
    return col(h, w, note, 'chk', f)
def block(title, cols, rows, blank=8):
    return dict(title=title, cols=cols, rows=rows, blank=blank)
def psheet(SHEETS, name, title, gui, desc, tab, blocks, phase=''):
    SHEETS.append(dict(name=name, title=title, gui=gui, desc=desc, tab=tab, blocks=blocks, phase=phase))

def _cover_common(cv, meta, row):
    """project info + legend; returns next row"""
    cv.cell(row=row, column=2, value='案件情報').font = F(size=12, bold=True, color=NAVY); row += 1
    for k, v in meta['project']:
        a = cv.cell(row=row, column=2, value=k); style_cell(a, F(bold=True, color=NAVY), fill(LT))
        b = cv.cell(row=row, column=3, value=v); style_cell(b, F(color=BLUE), fill(YEL))
        cv.merge_cells(start_row=row, start_column=3, end_row=row, end_column=4)
        for cc in range(3, 5): cv.cell(row=row, column=cc).border = BORDER
        row += 1
    row += 1
    cv.cell(row=row, column=2, value='凡例(セルの色の意味)').font = F(size=12, bold=True, color=NAVY); row += 1
    for k, fl_, ft, d in meta['legend']:
        a = cv.cell(row=row, column=2, value=k); style_cell(a, ft, fl_)
        b = cv.cell(row=row, column=3, value=d); style_cell(b, F(), None)
        cv.merge_cells(start_row=row, start_column=3, end_row=row, end_column=5)
        for cc in range(3, 6): cv.cell(row=row, column=cc).border = BORDER
        cv.row_dimensions[row].height = 30; row += 1
    row += 1
    cv.cell(row=row, column=2, value=meta.get('steps_title', '記入の順番')).font = F(size=12, bold=True, color=NAVY); row += 1
    c = cv.cell(row=row, column=2, value=meta['steps']); style_cell(c, F(), fill(LT))
    cv.merge_cells(start_row=row, start_column=2, end_row=row, end_column=5)
    cv.row_dimensions[row].height = max(36, 15 * lines_needed(meta['steps'], 120)); row += 2
    return row

def _cover_tail(cv, meta, row):
    cv.cell(row=row, column=2, value='改版履歴').font = F(size=12, bold=True, color=NAVY); row += 1
    for i, h in enumerate(['版数', '日付', '内容', '作成・更新者']):
        style_cell(cv.cell(row=row, column=2 + i, value=h), F(bold=True, color='FFFFFF'), fill(NAVY))
    row += 1
    for rr in [meta['history']] + [['', '', '', '']] * 4:
        for i, v in enumerate(rr):
            style_cell(cv.cell(row=row, column=2 + i, value=v or None), F(color=BLUE), fill(YEL))
        row += 1
    row += 1
    c = cv.cell(row=row, column=2, value=meta['note']); style_cell(c, F(size=9, color='C8414F'), None, border=False)
    cv.merge_cells(start_row=row, start_column=2, end_row=row, end_column=5)
    cv.row_dimensions[row].height = 30
    cv.page_setup.orientation = 'portrait'; cv.page_setup.fitToWidth = 1; cv.page_setup.fitToHeight = 0
    cv.sheet_properties.pageSetUpPr.fitToPage = True

def build_param(SHEETS, meta, out, special=None):
    HDR_ROW0 = 6
    for sh in SHEETS:
        r = HDR_ROW0
        for b in sh['blocks']:
            b['title_row'] = r; b['hdr_row'] = r + 1; b['note_row'] = r + 2; b['data0'] = r + 3
            b['n'] = len(b['rows']) + b['blank']; b['data1'] = b['data0'] + b['n'] - 1
            b['letters'] = {c['h']: get_column_letter(i + 1) for i, c in enumerate(b['cols'])}
            r = b['data1'] + 3
    BYNAME = {sh['name']: sh for sh in SHEETS}
    def find(sheet_name, header):
        for b in BYNAME[sheet_name]['blocks']:
            if header in b['letters']: return b
        raise KeyError((sheet_name, header))
    def rng(s, h):
        b = find(s, h); L = b['letters'][h]; return f"'{s}'!${L}${b['data0']}:${L}${b['data1']}"
    def cellref(s, h, i, blk=None):
        sh = BYNAME[s]
        b = sh['blocks'][int(blk)] if blk is not None else find(s, h)
        return f"'{s}'!${b['letters'][h]}${b['data0'] + int(i)}"
    def render(t, b, row):
        t = re.sub(r'\{R:([^:}]+):([^}]+)\}', lambda m: rng(m.group(1), m.group(2)), t)
        t = re.sub(r'\{cell:([^:}]+):([^:}]+):(\d+)(?::(\d+))?\}', lambda m: cellref(m.group(1), m.group(2), m.group(3), m.group(4)), t)
        t = re.sub(r'\{c:([^}]+)\}', lambda m: b['letters'][m.group(1)], t)
        t = re.sub(r'\{r(\d+)\}', lambda m: str(b['data0'] + int(m.group(1))), t)
        return t.replace('{rm1}', str(row - 1)).replace('{r}', str(row))

    wb = Workbook(); wb.remove(wb.active)
    cv = wb.create_sheet('00_表紙・使い方'); cv.sheet_properties.tabColor = NAVY; cv.sheet_view.showGridLines = False
    for L, w in zip('ABCDEF', [3, 26, 34, 50, 14, 3]): cv.column_dimensions[L].width = w
    cv['B2'] = meta['title']; cv['B2'].font = F(size=20, bold=True, color=NAVY)
    cv['B3'] = meta['subtitle']; cv['B3'].font = F(size=11, color=TEAL)
    row = _cover_common(cv, meta, 5)
    cv.cell(row=row, column=2, value='シート一覧(クリックで移動)').font = F(size=12, bold=True, color=NAVY); row += 1
    for i, h in enumerate(['シート', '内容', 'GUI の場所(概要)', meta.get('phase_hdr', '手順書の Phase')]):
        style_cell(cv.cell(row=row, column=2 + i, value=h), F(bold=True, color='FFFFFF'), fill(NAVY))
    row += 1
    for sh in SHEETS:
        c = cv.cell(row=row, column=2, value=sh['name']); c.hyperlink = f"#'{sh['name']}'!A1"
        style_cell(c, F(color='0563C1', underline='single'))
        style_cell(cv.cell(row=row, column=3, value=sh['title']), F())
        style_cell(cv.cell(row=row, column=4, value=sh['gui']), F(size=9, color='595959'))
        style_cell(cv.cell(row=row, column=5, value=sh['phase']), F())
        cv.row_dimensions[row].height = 28; row += 1
    row += 1
    _cover_tail(cv, meta, row)

    for sh in SHEETS:
        ws = wb.create_sheet(sh['name']); ws.sheet_properties.tabColor = sh['tab']
        ws.sheet_view.showGridLines = False; ws.sheet_view.zoomScale = 90
        ncols = max(len(b['cols']) for b in sh['blocks'])
        widths = {}
        for b in sh['blocks']:
            for i, c in enumerate(b['cols']): widths[i] = max(widths.get(i, 0), c['w'])
        for i, w in widths.items(): ws.column_dimensions[get_column_letter(i + 1)].width = w
        last = get_column_letter(max(ncols, 4))
        ws['A1'] = sh['title']; ws['A1'].font = F(size=16, bold=True, color=NAVY)
        ws['A2'] = 'GUI:' + sh['gui']; ws['A2'].font = F(size=10, bold=True, color=TEAL)
        ws['A3'] = sh['desc']; ws['A3'].font = F(size=10, color='333333')
        ws['A3'].alignment = Alignment(wrap_text=True, vertical='top'); ws.merge_cells(f'A3:{last}3')
        tw = sum(widths.values())
        ws.row_dimensions[3].height = max(32, 15 * lines_needed(sh['desc'], tw) + 4)
        lk = ws.cell(row=4, column=1, value='← 表紙・シート一覧へ'); lk.hyperlink = "#'00_表紙・使い方'!A1"
        lk.font = F(size=9, color='0563C1', underline='single')
        ws.cell(row=4, column=3, value='黄色=記入欄(青字は記入例) / 白・黒字=自動計算 / 緑字=他シート参照 / チェック列は「OK」以外が赤').font = F(size=9, color='595959')
        for b in sh['blocks']:
            cols = b['cols']
            ws.cell(row=b['title_row'], column=1, value='■ ' + b['title']).font = F(size=12, bold=True, color=NAVY)
            for i, c in enumerate(cols):
                style_cell(ws.cell(row=b['hdr_row'], column=i + 1, value=c['h']), F(bold=True, color='FFFFFF'),
                           fill(NAVY if c['kind'] != 'chk' else GRAY), CENTER)
                style_cell(ws.cell(row=b['note_row'], column=i + 1, value=c['note'] or None), F(size=9, color='595959', italic=True), fill(LT))
            ws.row_dimensions[b['note_row']].height = max(18, 12 * max(lines_needed(c['note'], widths[i] * 1.15) for i, c in enumerate(cols)) + 5)
            ws.row_dimensions[b['hdr_row']].height = max(22, 14 * max(lines_needed(c['h'], widths[i] * 0.95) for i, c in enumerate(cols)) + 6)
            rows = list(b['rows']) + [[None] * len(cols) for _ in range(b['blank'])]
            for ri, rv in enumerate(rows):
                r = b['data0'] + ri; is_ex = ri < len(b['rows'])
                for i, c in enumerate(cols):
                    v = rv[i] if i < len(rv) else None
                    cell = ws.cell(row=r, column=i + 1); kind = c['kind']
                    if isinstance(v, str) and v.startswith('='): cell.value = render(v, b, r)
                    elif kind in ('calc', 'chk', 'ref') and c['f']: cell.value = render(c['f'], b, r)
                    elif v not in (None, ''): cell.value = v
                    isref = isinstance(v, str) and v.startswith('=') and "'!" in cell.value if isinstance(cell.value, str) else False
                    if kind == 'in':
                        style_cell(cell, (F(color=GREEN) if isref else F(color=BLUE)) if is_ex else F(), fill('FFFFFF') if isref else fill(YEL),
                                   CENTER if (c['fmt'] or c['dv'] or isinstance(v, (int, float))) else None, fmt=c['fmt'])
                    elif kind == 'label':
                        style_cell(cell, F(color=GREEN) if isref else F(bold=(i == 0), color=NAVY if i == 0 else '333333'), fill('FFFFFF'))
                    elif kind == 'ref':
                        style_cell(cell, F(color=GREEN), fill('FFFFFF'), CENTER if c['fmt'] else None, fmt=c['fmt'])
                    elif kind == 'chk':
                        style_cell(cell, F(bold=True, color=GREEN), fill('FFFFFF'), Alignment(horizontal='center', vertical='center'))
                    else:
                        style_cell(cell, F(), fill('FFFFFF'), CENTER, fmt=c['fmt'])
                nl = max(lines_needed(rv[i] if i < len(rv) else None, widths[i]) for i in range(len(cols)))
                ws.row_dimensions[r].height = max(20, 14 * nl + 5)
            for i, c in enumerate(cols):
                L = get_column_letter(i + 1); area = f'{L}{b["data0"]}:{L}{b["data1"]}'
                if c['dv']:
                    dv = DataValidation(type='list', formula1='"' + ','.join(c['dv']) + '"', allow_blank=True, showErrorMessage=False)
                    dv.promptTitle = c['h'][:32]; dv.prompt = '一覧から選択(手入力も可)'
                    ws.add_data_validation(dv); dv.add(area)
                if c['kind'] == 'chk':
                    first = f'{L}{b["data0"]}'
                    ws.conditional_formatting.add(area, FormulaRule(formula=[f'AND({first}<>"",{first}<>"OK")'], fill=REDFILL, font=Font(name=FONT, bold=True, color='C00000')))
        if special: special(ws, sh)
        b0 = sh['blocks'][0]
        ws.freeze_panes = ws.cell(row=b0['data0'], column=1) if len(sh['blocks']) == 1 else 'A5'
        ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
        ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_title_rows = '1:4'
    wb.active = 0; wb.save(out)
    return out

# ====================================================================== detailed procedures
PCOLS = [('No', 7), ('作業', 20), ('画面・場所', 30), ('項目・ボタン・コマンド', 28), ('設定値・入力', 26), ('操作', 8),
         ('期待する結果・確認', 34), ('パラメータ参照', 19), ('実施', 7), ('実施者', 9), ('実施日', 10), ('備考', 16)]
NC = len(PCOLS)
OPS = ['入力', '選択', 'チェック', 'クリック', 'コマンド', '確認', '起動']

def S(no, title, where=''):  # section
    return ('S', no, title, where)
def N(text, kind='ポイント'):  # note
    return ('N', kind, text)
def T(task, where, item, value, op, expect='', ref=''):  # step
    return ('T', task, where, item, value, op, expect, ref)

def build_proc(PHASES, meta, out, extra=None):
    wb = Workbook(); wb.remove(wb.active)
    cv = wb.create_sheet('00_表紙・使い方'); cv.sheet_properties.tabColor = NAVY; cv.sheet_view.showGridLines = False
    for L, w in zip('ABCDEFGH', [3, 24, 40, 34, 10, 10, 10, 3]): cv.column_dimensions[L].width = w
    cv['B2'] = meta['title']; cv['B2'].font = F(size=20, bold=True, color=NAVY)
    cv['B3'] = meta['subtitle']; cv['B3'].font = F(size=11, color=TEAL)
    row = _cover_common(cv, meta, 5)
    # progress table (filled after phase sheets are laid out)
    cv.cell(row=row, column=2, value='Phase 一覧と進み具合(シート名をクリックで移動)').font = F(size=12, bold=True, color=NAVY); row += 1
    hdr = ['シート', '内容', '完了条件', '手順数', '済', '進捗']
    for i, h in enumerate(hdr):
        style_cell(cv.cell(row=row, column=2 + i, value=h), F(bold=True, color='FFFFFF'), fill(NAVY), CENTER)
    row += 1
    prog_rows = []
    for ph in PHASES:
        prog_rows.append(row); row += 1
    tot_row = row; row += 2
    tail_row = row

    first_data = 7
    for pi, ph in enumerate(PHASES):
        ws = wb.create_sheet(ph['name']); ws.sheet_properties.tabColor = ph.get('tab', TEAL)
        ws.sheet_view.showGridLines = False; ws.sheet_view.zoomScale = 90
        for i, (h, w) in enumerate(PCOLS): ws.column_dimensions[get_column_letter(i + 1)].width = w
        ws['A1'] = ph['title']; ws['A1'].font = F(size=16, bold=True, color=NAVY)
        ws['A2'] = '前提:' + ph.get('pre', '-'); ws['A2'].font = F(size=10, color='333333')
        ws['A3'] = '完了条件:' + ph['done']; ws['A3'].font = F(size=10, bold=True, color=TEAL)
        for r_ in (2, 3):
            ws.merge_cells(start_row=r_, start_column=1, end_row=r_, end_column=8)
            ws.cell(row=r_, column=1).alignment = Alignment(wrap_text=True, vertical='top')
            ws.row_dimensions[r_].height = max(18, 15 * lines_needed(ws.cell(row=r_, column=1).value, 150) + 3)
        lk = ws.cell(row=4, column=1, value='← 表紙・進み具合へ'); lk.hyperlink = "#'00_表紙・使い方'!A1"
        lk.font = F(size=9, color='0563C1', underline='single')
        ws.cell(row=4, column=3, value='1 行 = 1 操作。上から順に実施し、「実施」を「済」にします(黄色の列だけ記入)。設定値の太字はそのまま入力する値です。').font = F(size=9, color='595959')
        for i, (h, w) in enumerate(PCOLS):
            style_cell(ws.cell(row=6, column=i + 1, value=h), F(bold=True, color='FFFFFF'), fill(NAVY if i < 8 else TEAL), CENTER)
        ws.row_dimensions[6].height = 24
        r = first_data; sec = ''; k = 0
        for it in ph['rows']:
            if it[0] == 'S':
                _, sec, title, where = it; k = 0
                txt = f'{sec}  {title}' + (f'    ― {where}' if where else '')
                c = ws.cell(row=r, column=1, value=txt)
                ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=NC)
                for cc in range(1, NC + 1):
                    style_cell(ws.cell(row=r, column=cc), F(bold=True, color=NAVY, size=11), fill('DCE8F0'))
                ws.row_dimensions[r].height = max(22, 15 * lines_needed(txt, 200) + 6)
            elif it[0] == 'N':
                _, kind, text = it
                ws.cell(row=r, column=2, value=kind)
                ws.cell(row=r, column=3, value=text)
                ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=NC)
                col_ = 'FDF1DC' if kind in ('注意', '重要') else 'F4F7F9'
                for cc in range(1, NC + 1):
                    style_cell(ws.cell(row=r, column=cc), F(size=9.5, color='7A4B00' if kind in ('注意', '重要') else '333333', bold=(cc == 2)), fill(col_))
                ws.row_dimensions[r].height = max(20, 14 * lines_needed(text, 170) + 6)
            else:
                _, task, where, item, value, op, expect, ref = it
                k += 1
                vals = [f'{sec}-{k}', task, where, item, value, op, expect, ref, '未', None, None, None]
                for i, v in enumerate(vals):
                    c = ws.cell(row=r, column=i + 1, value=v if v not in ('',) else None)
                    if i == 0: style_cell(c, F(color=GRAY), None, CENTER)
                    elif i == 4: style_cell(c, F(bold=True, color='0B3D6B', name='Consolas' if (isinstance(v, str) and v.isascii() and len(v) > 0) else FONT), None)
                    elif i == 5: style_cell(c, F(), None, CENTER)
                    elif i == 7: style_cell(c, F(size=9, color=GREEN), None)
                    elif i >= 8: style_cell(c, F(color=BLUE), fill(YEL), CENTER if i in (8, 10) else None)
                    elif i == 3: style_cell(c, F(bold=True), None)
                    else: style_cell(c, F(), None)
                nl = max(lines_needed(v, PCOLS[i][1]) for i, v in enumerate(vals))
                ws.row_dimensions[r].height = max(20, 14 * nl + 6)
            r += 1
        last = r - 1
        ph['range'] = (first_data, last)
        # validation & formatting
        dv = DataValidation(type='list', formula1='"未,済,対象外"', allow_blank=True, showErrorMessage=False)
        ws.add_data_validation(dv); dv.add(f'I{first_data}:I{last}')
        dv2 = DataValidation(type='list', formula1='"' + ','.join(OPS) + '"', allow_blank=True, showErrorMessage=False)
        ws.add_data_validation(dv2); dv2.add(f'F{first_data}:F{last}')
        ws.conditional_formatting.add(f'A{first_data}:H{last}', FormulaRule(formula=[f'$I{first_data}="済"'], fill=OKFILL))
        ws.conditional_formatting.add(f'A{first_data}:H{last}', FormulaRule(formula=[f'$I{first_data}="対象外"'], fill=NAFILL, font=Font(name=FONT, color='808080')))
        ws.conditional_formatting.add(f'I{first_data}:I{last}', FormulaRule(formula=[f'I{first_data}="済"'], fill=OKFILL, font=Font(name=FONT, bold=True, color=GREEN)))
        # progress on sheet
        ws['J1'] = '進み具合'; ws['J1'].font = F(size=9, color='595959')
        ws['K1'] = f'=COUNTIF(I{first_data}:I{last},"済")&" / "&(COUNTA(I{first_data}:I{last})-COUNTIF(I{first_data}:I{last},"対象外"))'
        ws['K1'].font = F(size=12, bold=True, color=NAVY)
        ws.freeze_panes = f'A{first_data}'
        ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
        ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_title_rows = '6:6'
        ws.auto_filter.ref = f'A6:{get_column_letter(NC)}{last}'
    # cover progress rows
    for ph, pr in zip(PHASES, prog_rows):
        a, b = ph['range']; s = f"'{ph['name']}'!$I${a}:$I${b}"
        c = cv.cell(row=pr, column=2, value=ph['name']); c.hyperlink = f"#'{ph['name']}'!A1"
        style_cell(c, F(color='0563C1', underline='single'))
        style_cell(cv.cell(row=pr, column=3, value=ph['title']), F())
        style_cell(cv.cell(row=pr, column=4, value=ph['done']), F(size=9, color='595959'))
        style_cell(cv.cell(row=pr, column=5, value=f'=COUNTA({s})-COUNTIF({s},"対象外")'), F(), None, CENTER)
        style_cell(cv.cell(row=pr, column=6, value=f'=COUNTIF({s},"済")'), F(), None, CENTER)
        style_cell(cv.cell(row=pr, column=7, value=f'=IF(E{pr}=0,0,F{pr}/E{pr})'), F(bold=True), None, CENTER, fmt='0%')
        cv.row_dimensions[pr].height = max(28, 13 * lines_needed(ph['done'], 34) + 6)
    style_cell(cv.cell(row=tot_row, column=4, value='合計'), F(bold=True, color=NAVY), fill(LT), CENTER)
    style_cell(cv.cell(row=tot_row, column=5, value=f'=SUM(E{prog_rows[0]}:E{prog_rows[-1]})'), F(bold=True), fill(LT), CENTER)
    style_cell(cv.cell(row=tot_row, column=6, value=f'=SUM(F{prog_rows[0]}:F{prog_rows[-1]})'), F(bold=True), fill(LT), CENTER)
    style_cell(cv.cell(row=tot_row, column=7, value=f'=IF(E{tot_row}=0,0,F{tot_row}/E{tot_row})'), F(bold=True), fill(LT), CENTER, fmt='0%')
    cv.conditional_formatting.add(f'G{prog_rows[0]}:G{tot_row}', FormulaRule(formula=[f'G{prog_rows[0]}>=1'], fill=OKFILL, font=Font(name=FONT, bold=True, color=GREEN)))
    _cover_tail(cv, meta, tail_row)
    if extra: extra(wb)
    wb.active = 0; wb.save(out)
    return out

def simple_table_sheet(wb, name, title, desc, headers, rows, tab=GRAY):
    """reference sheet (troubleshooting etc.) without progress columns"""
    ws = wb.create_sheet(name); ws.sheet_properties.tabColor = tab; ws.sheet_view.showGridLines = False; ws.sheet_view.zoomScale = 90
    for i, (h, w) in enumerate(headers): ws.column_dimensions[get_column_letter(i + 1)].width = w
    ws['A1'] = title; ws['A1'].font = F(size=16, bold=True, color=NAVY)
    ws['A2'] = desc; ws['A2'].font = F(size=10, color='333333'); ws['A2'].alignment = Alignment(wrap_text=True, vertical='top')
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=len(headers))
    ws.row_dimensions[2].height = max(18, 15 * lines_needed(desc, sum(w for _, w in headers)) + 3)
    lk = ws.cell(row=3, column=1, value='← 表紙へ'); lk.hyperlink = "#'00_表紙・使い方'!A1"; lk.font = F(size=9, color='0563C1', underline='single')
    for i, (h, w) in enumerate(headers):
        style_cell(ws.cell(row=5, column=i + 1, value=h), F(bold=True, color='FFFFFF'), fill(NAVY), CENTER)
    r = 6
    for rv in rows:
        if isinstance(rv, tuple) and rv and rv[0] == 'S':
            c = ws.cell(row=r, column=1, value=rv[1]); ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=len(headers))
            for cc in range(1, len(headers) + 1): style_cell(ws.cell(row=r, column=cc), F(bold=True, color=NAVY), fill('DCE8F0'))
            ws.row_dimensions[r].height = 22; r += 1; continue
        for i, v in enumerate(rv):
            style_cell(ws.cell(row=r, column=i + 1, value=v), F(bold=(i == 0), name='Consolas' if (isinstance(v, str) and v.isascii() and i == 1 and len(v) < 60 and ' ' in v) else FONT))
        ws.row_dimensions[r].height = max(20, 14 * max(lines_needed(v, headers[i][1]) for i, v in enumerate(rv)) + 6)
        r += 1
    ws.freeze_panes = 'A6'
    ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_title_rows = '5:5'
    return ws
