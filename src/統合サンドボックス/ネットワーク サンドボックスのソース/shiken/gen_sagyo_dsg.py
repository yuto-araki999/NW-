"""設計・更改の作業シート.xlsx（お題 274・275・277・278 で書きこむ作業シート）を作る（12/27 V42）。
   シート：使い方・274_評価表・275_3社の対応表・277_帯域の見積もり・278_現行調査・278_要件一覧・278_設計判断・278_移行手順・278_前後比較。
   書式は 移行作業シート.xlsx と同じ（書きこむ欄は薄い黄色、見出しは濃い青、例の行は灰色の斜体、入れる数字は青い字）"""
import sys, openpyxl
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.formatting.rule import CellIsRule
from openpyxl.comments import Comment
OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/claude/lab/out/v42x/設計・更改の作業シート.xlsx'
FN = 'Meiryo UI'
F_T = Font(name=FN, size=12, bold=True); F_N = Font(name=FN, size=10); F_B = Font(name=FN, size=10, bold=True)
F_H = Font(name=FN, size=10, bold=True, color='FFFFFF'); F_EX = Font(name=FN, size=10, italic=True, color='7F7F7F')
F_IN = Font(name=FN, size=10, color='0000FF'); F_R = Font(name=FN, size=10, bold=True, color='C00000')
P_H = PatternFill('solid', fgColor='1F4E79'); P_IN = PatternFill('solid', fgColor='FFF8E1'); P_EX = PatternFill('solid', fgColor='F2F2F2')
P_SUB = PatternFill('solid', fgColor='DDEBF7'); P_OK = PatternFill('solid', fgColor='E2EFDA'); P_NG = PatternFill('solid', fgColor='FCE4D6')
TH = Side(style='thin', color='A6A6A6'); BD = Border(left=TH, right=TH, top=TH, bottom=TH)
WR = Alignment(wrap_text=True, vertical='top'); CT = Alignment(horizontal='center', vertical='top', wrap_text=True)
L = openpyxl.utils.get_column_letter
wb = openpyxl.Workbook()

def title(ws, t, note, ncol, h=48):
    ws['A1'] = t; ws['A1'].font = F_T
    ws['A2'] = note; ws['A2'].font = F_N; ws['A2'].alignment = WR
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=ncol); ws.row_dimensions[2].height = h
def hdr(ws, row, cols, widths=True):
    for i, (name, w) in enumerate(cols, 1):
        c = ws.cell(row=row, column=i, value=name); c.font = F_H; c.fill = P_H; c.border = BD; c.alignment = CT
        if widths and w: ws.column_dimensions[L(i)].width = w
    ws.row_dimensions[row].height = 30
def sub(ws, row, text, ncol):
    c = ws.cell(row=row, column=1, value=text); c.font = F_B; c.fill = P_SUB; c.border = BD
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncol)
def ex_row(ws, row, vals, h=48):
    for i, v in enumerate(vals, 1):
        c = ws.cell(row=row, column=i, value=v); c.font = F_EX; c.fill = P_EX; c.border = BD; c.alignment = WR
    ws.row_dimensions[row].height = h
def in_rows(ws, r0, n, ncol, fixed=None, formulas=None, nocol=True, h=30):
    fixed = fixed or {}; formulas = formulas or {}
    for k in range(n):
        r = r0 + k
        for col in range(1, ncol + 1):
            c = ws.cell(row=r, column=col); c.border = BD; c.alignment = WR; c.font = F_N
            if col == 1 and nocol: c.value = k + 1; c.alignment = CT
            elif col in formulas: c.value = formulas[col].format(r=r); c.alignment = CT; c.font = F_B
            elif col in fixed and k < len(fixed[col]) and fixed[col][k] is not None: c.value = fixed[col][k]; c.font = F_B if col == 2 else F_N
            else: c.fill = P_IN
        ws.row_dimensions[r].height = h
def dv_list(ws, rng, items):
    d = DataValidation(type='list', formula1='"%s"' % ','.join(items), allow_blank=True); d.add(rng); ws.add_data_validation(d)
def page(ws, freeze):
    ws.freeze_panes = freeze; ws.page_setup.orientation = 'landscape'; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
def cell(ws, a, v, font=F_N, fill=None, al=WR, num=None):
    c = ws[a]; c.value = v; c.font = font; c.border = BD; c.alignment = al
    if fill: c.fill = fill
    if num: c.number_format = num
    return c

# ================= 使い方
u = wb.active; u.title = '使い方'
u['A1'] = '設計・更改の作業シート（お題 274〜278 設計・更改・性能）'; u['A1'].font = Font(name=FN, size=14, bold=True)
rows = [
 ('このシートについて', 'お題集の「設計・更改・性能」タブで使う作業シートです。お題 274・275・277・278 のシートがあります（276 は障害対応のお題なので、障害対応モードの記録と報告書を使います）。'),
 ('書きこむ欄', '薄い黄色の欄だけに書きます。番号・見出し・計算の欄（白）は書きかえません。青い字の数字は、お題の表の値を入れてあります。自分の値に変えてかまいません（計算の欄が自動で変わります）。'),
 ('例の行', '各表の見出しのすぐ下にある灰色の斜体の行は、書き方の例です。消してもかまいません。'),
 ('進め方', 'どのお題も「先に決めて書く（予想）→ サンドボックスで確かめる → 結果で書き直す」の順です。予想と結果が違ったところに印を付けておくと、あとで見返せます。'),
 ('答え', '書き方の例と答えは、お題集の 解答例 タブ（お題 274〜278）にあります。確かめ方は 試験項目一覧_設計・更改・性能.xlsx にあります。'),
]
hdr(u, 3, [('項目', 20), ('説明', 100)])
for i, (a, b) in enumerate(rows):
    r = 4 + i; ca = u.cell(row=r, column=1, value=a); cb = u.cell(row=r, column=2, value=b)
    ca.font = F_B; cb.font = F_N
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[r].height = 36
r = 4 + len(rows) + 1
hdr(u, r, [('シート', None), ('何を書くか', None)], widths=False)
sheets = [('274_評価表', 'お題 274：要件の重み、案 A・B・C の評価（予想と結果）、壊して比べる試験の結果、設計判断の記録、設計書のレビューの指摘。点数は自動で出る'),
          ('275_3社の対応表', 'お題 275：同じ要件を Cisco・Juniper・FortiGate で組んだときのコマンドと、つまずいたところ。3 社の違い'),
          ('277_帯域の見積もり', 'お題 277：営業所の使い方から昼のピークと夜のバックアップの帯域を出し、回線を選ぶ（自動）。QoS の設計と、測った結果'),
          ('278_現行調査', 'お題 278 段階 1：機器の一覧と問題点'),
          ('278_要件一覧', 'お題 278 段階 2：ヒアリングメモから書き出した要件'),
          ('278_設計判断', 'お題 278 段階 3・4：全社の基本設計（案と理由）と、新しいコアのパラメータ'),
          ('278_移行手順', 'お題 278 段階 6：当日の手順・確認・判定基準・切り戻し'),
          ('278_前後比較', 'お題 278 段階 5・7・8：単体試験・移行の前・移行のあと・切り戻しのあとの確認を並べる。「前と同じか」は自動で出る')]
for i, (a, b) in enumerate(sheets):
    rr = r + 1 + i; ca = u.cell(row=rr, column=1, value=a); cb = u.cell(row=rr, column=2, value=b)
    ca.font = F_B; cb.font = F_N; ca.hyperlink = "#'%s'!A1" % a
    for c in (ca, cb): c.border = BD; c.alignment = WR
    u.row_dimensions[rr].height = 36
rr += 2
u.cell(row=rr, column=1, value='色').font = F_B
for k, (fill, txt, f) in enumerate([(P_IN, '書きこむ欄', F_N), (P_IN, '入れてある数字（青い字。変えてよい）', F_IN), (P_EX, '例の行（灰色の斜体）', F_EX), (P_H, '見出し', F_N)]):
    c = u.cell(row=rr + 1 + k, column=1, value='123' if f is F_IN else None); c.fill = fill; c.border = BD; c.font = f
    d = u.cell(row=rr + 1 + k, column=2, value=txt); d.font = F_N; d.border = BD
page(u, None)

# ================= 274_評価表
e = wb.create_sheet('274_評価表')
title(e, 'お題 274 評価表（要件から設計を選ぶ）', '重みは 1〜5（必須の要件は 5）。評価は ◎（3 点）・○（2 点）・△（1 点）・×（0 点）から選びます。点数＝重み×評価の点の合計で、自動で出ます。先に「予想」を書き、壊して比べる試験のあとで「結果」を書きます。必須の要件（R4）が × の案は、点数が高くても選べません。', 11)
cols = [('番号', 7), ('要件', 46), ('重み', 7), ('案 A 予想', 9), ('案 A 結果', 9), ('案 B 予想', 9), ('案 B 結果', 9), ('案 C 予想', 9), ('案 C 結果', 9), ('理由・メモ', 40), ('必須', 7)]
hdr(e, 4, cols)
ex_row(e, 5, ['例', '機器 1 台か、ケーブル 1 本が壊れても…', 5, '◎', '◎', '◎', '◎', '○', '△', '案 C はシャーシの電源・置き場所が止まると全フロア止まる（T2）', ''], h=36)
REQ = [('R1', '機器 1 台か、ケーブル 1 本が壊れても、止まるのはそのフロアだけにしたい（できれば、どこも止まらない）', 5, ''),
       ('R2', '壊れたときは、人が何もしなくても自動で切りかわってほしい', 4, ''),
       ('R3', '来客用の無線（VLAN 99）は、どのフロアでも同じセグメントにしたい', 3, ''),
       ('R4', '来客は、社内のサーバーには入れない', 5, '必須'),
       ('R5', '運用は 2 名。設定の変更は月に数回で、覚えることは少ないほうがよい', 3, ''),
       ('R6', '予算：コアの機器は 2 台まで。フロアのスイッチに L3 のライセンスはなるべく買いたくない', 3, ''),
       ('R7', '3 年以内に 4 フロア目ができるかもしれない', 1, '')]
R0 = 6
for i, (no, t, w, m) in enumerate(REQ):
    r = R0 + i
    cell(e, 'A%d' % r, no, F_B, al=CT); cell(e, 'B%d' % r, t)
    cell(e, 'C%d' % r, w, F_IN, P_IN, CT)
    for col in 'DEFGHIJ': cell(e, '%s%d' % (col, r), None, F_N, P_IN, CT if col != 'J' else WR)
    cell(e, 'K%d' % r, m, F_R if m else F_N, al=CT)
    e.row_dimensions[r].height = 36
RL = R0 + len(REQ) - 1
e['C%d' % R0].comment = Comment('重みはお題のメモの例（R1〜R7：5・4・3・5・3・3・1）。自分の重みに変えてよい', 'お題集')
dv_list(e, 'D%d:I%d' % (R0, RL), ['◎', '○', '△', '×'])
dw = DataValidation(type='whole', operator='between', formula1='0', formula2='5', allow_blank=True); dw.add('C%d:C%d' % (R0, RL)); e.add_data_validation(dw)
rt = RL + 1
cell(e, 'A%d' % rt, '合計', F_B, P_SUB, CT); cell(e, 'B%d' % rt, '点数（重み × ◎3・○2・△1・×0 の合計）', F_B, P_SUB)
cell(e, 'C%d' % rt, '=SUM(C%d:C%d)*3' % (R0, RL), F_B, P_SUB, CT); e['C%d' % rt].comment = Comment('いちばん高い点（全部 ◎ のとき）', 'お題集')
for col in 'DEFGHI':
    cell(e, '%s%d' % (col, rt), '=SUMPRODUCT($C${0}:$C${1},({2}{0}:{2}{1}="◎")*3+({2}{0}:{2}{1}="○")*2+({2}{0}:{2}{1}="△")*1)'.format(R0, RL, col), F_B, P_SUB, CT)
cell(e, 'J%d' % rt, '左の C 列は、いちばん高い点', F_N, P_SUB); cell(e, 'K%d' % rt, None, F_N, P_SUB)
r4 = R0 + 3
rm = rt + 1
cell(e, 'A%d' % rm, '必須', F_B, P_SUB, CT); cell(e, 'B%d' % rm, '必須の要件（R4）を満たすか（× なら選べない）', F_B, P_SUB); cell(e, 'C%d' % rm, None, F_N, P_SUB)
for col in 'DEFGHI':
    cell(e, '%s%d' % (col, rm), '=IF(%s%d="","",IF(%s%d="×","選べない","OK"))' % (col, r4, col, r4), F_B, P_SUB, CT)
cell(e, 'J%d' % rm, None, F_N, P_SUB); cell(e, 'K%d' % rm, None, F_N, P_SUB)
e.conditional_formatting.add('D%d:I%d' % (rm, rm), CellIsRule(operator='equal', formula=['"選べない"'], fill=P_NG, font=F_R))
# 試験の結果
t0 = rm + 2
sub(e, t0, '壊して比べる試験の結果（PC1〜PC3 → SV1 の ping。○ 全部届く／一部 一部だけ届く／× 届かない）', 11)
hdr(e, t0 + 1, [('番号', None), ('試験', None), ('', None), ('案 A', None), ('', None), ('案 B', None), ('', None), ('案 C', None), ('', None), ('気づいたこと', None), ('', None)], widths=False)
for a, b in (('C', 'C'), ('D', 'E'), ('F', 'G'), ('H', 'I'), ('J', 'K')): e.merge_cells('%s%d:%s%d' % (a if a != 'C' else 'B', t0 + 1, b, t0 + 1)) if a != 'C' else None
ex_row(e, t0 + 2, ['例', 'T1 フロア 1 の上りを 1 本抜く', '', '○', '', '○', '', '○', '', '案 A はブロックしていた Gi0/2 がフォワーディングに', ''], h=36)
TESTS = ['T0 ふだん（来客 → SV1 も見る）', 'T1 フロア 1 の上りを 1 本抜く', 'T2 コアを 1 台止める（案 C は Sup の切りかえ → 電源オフ）', 'T3 フロアのスイッチを止める', 'T4 来客どうし（GUEST1 → GUEST3）']
for i, t in enumerate(TESTS):
    r = t0 + 3 + i
    cell(e, 'A%d' % r, 'T%d' % i, F_B, al=CT); cell(e, 'B%d' % r, t); e.merge_cells('B%d:C%d' % (r, r))
    for a, b in (('D', 'E'), ('F', 'G'), ('H', 'I'), ('J', 'K')):
        cell(e, '%s%d' % (a, r), None, F_N, P_IN, CT if a != 'J' else WR); e['%s%d' % (b, r)].border = BD; e.merge_cells('%s%d:%s%d' % (a, r, b, r))
    e.row_dimensions[r].height = 30
for a in ('D', 'F', 'H'): dv_list(e, '%s%d:%s%d' % (a, t0 + 3, a, t0 + 7), ['○', '一部', '×'])
# 設計判断の記録
d0 = t0 + 9
sub(e, d0, '設計判断の記録', 11)
DEC = ['選んだ案', '選んだ理由（点数と、決め手になった要件）', '選ばなかった案の理由（2 つとも）', '残るリスクと対策', '見直す条件（どうなったら選び直すか）']
for i, t in enumerate(DEC):
    r = d0 + 1 + i
    cell(e, 'A%d' % r, t, F_B, P_SUB); e.merge_cells('A%d:C%d' % (r, r))
    cell(e, 'D%d' % r, None, F_N, P_IN); e.merge_cells('D%d:K%d' % (r, r)); e.row_dimensions[r].height = 42
# レビュー
v0 = d0 + 7
sub(e, v0, '設計書のレビューの指摘（5 つ以上。観点：要件に合うか・障害のときの影響の範囲・セキュリティ・運用の手間・費用）', 11)
hdr(e, v0 + 1, [('番号', None), ('設計書の箇所', None), ('', None), ('指摘', None), ('', None), ('', None), ('', None), ('観点', None), ('', None), ('直し方の案', None), ('', None)], widths=False)
e.merge_cells('B%d:C%d' % (v0 + 1, v0 + 1)); e.merge_cells('D%d:G%d' % (v0 + 1, v0 + 1)); e.merge_cells('H%d:I%d' % (v0 + 1, v0 + 1)); e.merge_cells('J%d:K%d' % (v0 + 1, v0 + 1))
ex_row(e, v0 + 2, ['例', '1 構成', '', '「止まる機器はない」とあるが、シャーシ・電源・ラックは 1 つ。R1 を満たさない', '', '', '', '影響の範囲', '', 'コアを 2 台にするか、止まったときの影響を書いて了承をもらう', ''], h=42)
for a, b in (('B', 'C'), ('D', 'G'), ('H', 'I'), ('J', 'K')): e.merge_cells('%s%d:%s%d' % (a, v0 + 2, b, v0 + 2))
for i in range(8):
    r = v0 + 3 + i
    cell(e, 'A%d' % r, i + 1, F_N, al=CT)
    for a, b in (('B', 'C'), ('D', 'G'), ('H', 'I'), ('J', 'K')):
        cell(e, '%s%d' % (a, r), None, F_N, P_IN); 
        for k in range(ord(a) + 1, ord(b) + 1): e['%s%d' % (chr(k), r)].border = BD
        e.merge_cells('%s%d:%s%d' % (a, r, b, r))
    e.row_dimensions[r].height = 36
dv_list(e, 'H%d:H%d' % (v0 + 3, v0 + 10), ['要件', '影響の範囲', 'セキュリティ', '運用の手間', '費用'])
page(e, 'A5')

# ================= 275_3社の対応表
m = wb.create_sheet('275_3社の対応表')
title(m, 'お題 275 3 社の対応表（同じ要件を Cisco・Juniper・FortiGate で組む）', '項目ごとに、使ったコマンド（設定と確かめ方）を書きます。1 社ずつ組みながら書き、3 社が終わったら下の表に「違い」を 5 つ以上書き出します。つまずいたところは、次に組むときのために、何が起きて、どう気づいたかまで書きます。', 6)
cols = [('番号', 7), ('項目', 22), ('Cisco（IOS）', 38), ('Juniper（Junos）', 38), ('FortiGate（FortiOS）', 38), ('つまずいたところ・メモ', 34)]
hdr(m, 4, cols)
ex_row(m, 5, ['例', 'VRRP（設定）', 'interface Gi0/1 → vrrp 10 ip 192.168.10.1 → vrrp 10 priority 200', 'set interfaces ge-0/0/1 unit 0 family inet address 192.168.10.2/24 vrrp-group 10 virtual-address 192.168.10.1・priority 200・accept-data', 'config system interface → edit "port2" → config vrrp → edit 10 → set vrip 192.168.10.1・set priority 200', 'Juniper は accept-data がないと仮想アドレスあての ping に答えない'], h=60)
ITEMS = ['設定の入れ方・保存', 'ゾーン（FW の入れ物）', 'VRRP（設定）', 'VRRP（確かめ方）', 'NAT（LAN → インターネット）', 'IKE（フェーズ 1）', 'IPsec（フェーズ 2）', 'トンネルのインターフェース', 'VPN（確かめ方）', 'OSPF（設定）', 'OSPF（確かめ方）', 'FW ポリシー（LAN → インターネット）', 'FW ポリシー（本社 → LAN は ping だけ）', '機器あての通信（SSH・IKE・OSPF）', '経路（確かめ方）']
in_rows(m, 6, len(ITEMS), 6, fixed={2: ITEMS}, h=48)
s0 = 6 + len(ITEMS) + 1
sub(m, s0, '3 社の違い（5 つ以上）', 6)
hdr(m, s0 + 1, [('番号', None), ('観点', None), ('違い', None), ('', None), ('', None), ('現場で気をつけること', None)], widths=False)
m.merge_cells('C%d:E%d' % (s0 + 1, s0 + 1))
ex_row(m, s0 + 2, ['例', '設定が動くとき', 'Cisco は打ったとたん、Juniper は commit したとき、FortiGate は end（next）のとき', '', '', 'Juniper は commit の前に show | compare で変更を見られる。Cisco は write memory を忘れると再起動で消える'], h=42)
m.merge_cells('C%d:E%d' % (s0 + 2, s0 + 2))
for i in range(8):
    r = s0 + 3 + i
    cell(m, 'A%d' % r, i + 1, F_N, al=CT); cell(m, 'B%d' % r, None, F_N, P_IN); cell(m, 'C%d' % r, None, F_N, P_IN)
    for c in 'DE': m['%s%d' % (c, r)].border = BD
    m.merge_cells('C%d:E%d' % (r, r)); cell(m, 'F%d' % r, None, F_N, P_IN); m.row_dimensions[r].height = 36
page(m, 'A5')

# ================= 277_帯域の見積もり
b = wb.create_sheet('277_帯域の見積もり')
title(b, 'お題 277 帯域の見積もり（神戸営業所の WAN）', '青い字の数字は、お題の「営業所の使い方」の表の値です。変えると、帯域・回線の判定が自動で変わります。社内の決まりは「いちばん混む時間の見積もりが、契約の 7 割を超えないこと」。回線の月額はラボ用の例です。', 6, h=40)
hdr(b, 4, [('項目', 34), ('値', 12), ('単位', 10), ('式・メモ', 52), ('', 4), ('', 4)])
INP = [('電話：同時の通話の数', 10, '通話', ''), ('電話：1 通話の片方向の帯域', 87.2, 'kbps', 'G.711（20 ms）。IP・UDP・RTP のヘッダーとイーサネットを入れた値'),
       ('業務：人数', 60, '名', ''), ('業務：1 人あたりの平均（昼のいちばん混む時間）', 0.25, 'Mbps', '社内の調べ'), ('業務：同時に使う人の割合', 0.7, '', '7 割'),
       ('Web 会議：同時の会議の数', 3, '会議', ''), ('Web 会議：1 会議の片方向', 2.5, 'Mbps', ''),
       ('バックアップ：1 晩の量', 6, 'GB', '1 GB ＝ 1,000 MB ＝ 8,000 Mbit で計算'), ('バックアップ：かけてよい時間', 2, '時間', '22 時〜0 時'),
       ('社内の決まり：契約に対する上限', 0.7, '', 'いちばん混む時間の見積もり ÷ 契約 ≦ この値')]
for i, (a, v, unit, memo) in enumerate(INP):
    r = 5 + i
    cell(b, 'A%d' % r, a, F_N); cell(b, 'B%d' % r, v, F_IN, P_IN, CT, '0%' if unit == '' else ('0.0' if isinstance(v, float) else '0')); cell(b, 'C%d' % r, unit, F_N, al=CT); cell(b, 'D%d' % r, memo, F_N)
b['B9'].number_format = '0%'; b['B14'].number_format = '0%'
for a in ('B6', 'B8', 'B11'): b[a].number_format = '0.0#'
r = 5 + len(INP) + 1
sub(b, r, '計算（自動）', 4)
CAL = [('電話', '=B5*B6/1000', 'Mbps', '通話の数 × 1 通話 ÷ 1000'),
       ('業務', '=B7*B8*B9', 'Mbps', '人数 × 1 人あたり × 同時に使う割合'),
       ('Web 会議', '=B10*B11', 'Mbps', '会議の数 × 1 会議'),
       ('昼のピーク（合計）', '=SUM(B{a}:B{c})', 'Mbps', '電話 ＋ 業務 ＋ Web 会議'),
       ('7 割の決まりで要る契約', '=B{p}/B14', 'Mbps', '昼のピーク ÷ 0.7。これ以上の回線を選ぶ'),
       ('夜のバックアップ', '=B12*8000/(B13*3600)', 'Mbps', '量（Mbit）÷ 秒。ヘッダーの分で実際は少し多い'),
       ('バックアップが昼にずれこんだとき', '=B{p}+B{k}', 'Mbps', '昼のピーク ＋ バックアップ')]
rc = r + 1
for i, (a, f, unit, memo) in enumerate(CAL):
    rr = rc + i
    f = f.format(a=rc, c=rc + 2, p=rc + 3, k=rc + 5)
    cell(b, 'A%d' % rr, a, F_B if '合計' in a or '契約' in a else F_N); cell(b, 'B%d' % rr, f, F_B, None, CT, '0.0'); cell(b, 'C%d' % rr, unit, F_N, al=CT); cell(b, 'D%d' % rr, memo, F_N)
PEAK = 'B%d' % (rc + 3); BK = 'B%d' % (rc + 5); LATE = 'B%d' % (rc + 6)
r = rc + len(CAL) + 1
sub(b, r, '回線の候補と判定（自動）', 6)
hdr(b, r + 1, [('回線', None), ('速さ（Mbps）', None), ('月額（円・ラボ用の例）', None), ('昼のピークの使用率', None), ('判定', None), ('ずれこんだとき', None)], widths=False)
LN = [('10 Mbps', 10, 30000), ('20 Mbps（いまの契約）', 20, 45000), ('50 Mbps', 50, 80000), ('100 Mbps', 100, 120000)]
r1 = r + 2
for i, (a, sp, yen) in enumerate(LN):
    rr = r1 + i
    cell(b, 'A%d' % rr, a, F_N); cell(b, 'B%d' % rr, sp, F_IN, P_IN, CT, '0'); cell(b, 'C%d' % rr, yen, F_IN, P_IN, CT, '#,##0')
    cell(b, 'D%d' % rr, '=IF(B{0}=0,0,{1}/B{0})'.format(rr, PEAK), F_N, None, CT, '0%')
    cell(b, 'E%d' % rr, '=IF(D{0}<=$B$14,"○","×")'.format(rr), F_B, None, CT)
    cell(b, 'F%d' % rr, '=IF(B{0}=0,"",IF({1}/B{0}<=$B$14,"○","×"))'.format(rr, LATE), F_N, None, CT)
rl = r1 + len(LN) - 1
b.conditional_formatting.add('E%d:F%d' % (r1, rl), CellIsRule(operator='equal', formula=['"○"'], fill=P_OK))
b.conditional_formatting.add('E%d:F%d' % (r1, rl), CellIsRule(operator='equal', formula=['"×"'], fill=P_NG))
rs = rl + 1
cell(b, 'A%d' % rs, '決まりに合ういちばん安い回線', F_B, P_SUB); cell(b, 'B%d' % rs, '=IFERROR(INDEX(A{0}:A{1},MATCH("○",E{0}:E{1},0)),"候補にない")'.format(r1, rl), F_B, P_SUB, CT)
b.merge_cells('B%d:D%d' % (rs, rs)); b['C%d' % rs].border = BD; b['D%d' % rs].border = BD
cell(b, 'E%d' % rs, None, F_N, P_SUB); cell(b, 'F%d' % rs, None, F_N, P_SUB)
b['A%d' % rs].comment = Comment('候補は上から安い順に並べておく（いちばん上の ○ が選ばれる）', 'お題集')
# QoS
q0 = rs + 2
sub(b, q0, 'QoS の設計（BR-RTR の出口）', 6)
hdr(b, q0 + 1, [('クラス', None), ('何を入れるか', None), ('印（DSCP）', None), ('帯域・速さ', None), ('方式', None), ('理由', None)], widths=False)
ex_row(b, q0 + 2, ['例：VOICE', '電話の音声（RTP）', 'EF', '1000 kbps', 'priority', '10 通話 × 87.2 kbps ≒ 0.9 Mbps に余裕をみて'], h=36)
QN = ['（音声）', '（呼び出し）', 'class-default', '親（全体）']
in_rows(b, q0 + 3, 4, 6, fixed={1: QN}, nocol=False, h=30)
for i in range(4): b['A%d' % (q0 + 3 + i)].fill = P_IN
# 測った結果
m0 = q0 + 8
sub(b, m0, '測った結果（QoS の前とあと）', 6)
hdr(b, m0 + 1, [('確認', None), ('コマンド', None), ('', None), ('QoS の前', None), ('QoS のあと', None), ('気づいたこと', None)], widths=False)
b.merge_cells('B%d:C%d' % (m0 + 1, m0 + 1))
ex_row(b, m0 + 2, ['例：1 本の TCP', 'BR-BULK：iperf3 -c 10.20.0.10 -t 5', '', '約 17 Mbps', '約 18 Mbps', 'TCP は捨てられると速さを落とす'], h=36)
b.merge_cells('B%d:C%d' % (m0 + 2, m0 + 2))
MEAS = [('1 本の TCP', 'BR-BULK：iperf3 -c 10.20.0.10 -t 5'), ('混んでいるときの電話（loss・jitter・MOS）', 'BR-BULK：iperf3 … -t 60 -P 4 & → BR-PC1：call 10.20.0.21'), ('閉域網で捨てた数', 'CARRIER：show policy-map interface GigabitEthernet0/1'), ('BR-RTR で捨てた数（クラスごと）', 'BR-RTR：show policy-map interface GigabitEthernet0/0')]
for i, (a, c_) in enumerate(MEAS):
    rr = m0 + 3 + i
    cell(b, 'A%d' % rr, a, F_B); cell(b, 'B%d' % rr, c_, F_N); b['C%d' % rr].border = BD; b.merge_cells('B%d:C%d' % (rr, rr))
    for col in 'DEF': cell(b, '%s%d' % (col, rr), None, F_N, P_IN)
    b.row_dimensions[rr].height = 36
b.column_dimensions['E'].width = 16; b.column_dimensions['F'].width = 40
page(b, 'A5')

# ================= 278_現行調査
g = wb.create_sheet('278_現行調査')
title(g, 'お題 278 段階 1 現行調査', '資料（5 年前の構成図）より、機器の show の結果を正とします。上の表に機器の一覧、下の表に問題点を書きます。問題点は 6 つ以上あります。分類は「すぐ困る」（監査・事故につながる）と「更改で直す」などから選びます。', 7)
hdr(g, 4, [('番号', 7), ('ホスト名', 16), ('機種', 22), ('ソフトウェア', 18), ('役割', 36), ('管理アドレス', 18), ('調べたコマンド', 30)])
ex_row(g, 5, ['例', 'HQ-RTR', 'IOS のルーター', '（show version）', '本社と支店の WAN。経路はすべて static', '10.40.255.2', 'show version・show ip interface brief・show ip route'], h=36)
in_rows(g, 6, 8, 7)
p0 = 15
sub(g, p0, '問題点', 7)
hdr(g, p0 + 1, [('番号', None), ('見つけたこと', None), ('', None), ('見つけ方（コマンド）', None), ('分類', None), ('どうするか', None), ('', None)], widths=False)
g.merge_cells('B%d:C%d' % (p0 + 1, p0 + 1)); g.merge_cells('F%d:G%d' % (p0 + 1, p0 + 1))
ex_row(g, p0 + 2, ['例', 'VLAN 10 の STP のルートがフロアのスイッチ（FL1-SW、priority 4096）', '', 'FL1-SW：show spanning-tree vlan 10', '移行の前に直す', '移行の前に FL1-SW の priority を外す', ''], h=36)
g.merge_cells('B%d:C%d' % (p0 + 2, p0 + 2)); g.merge_cells('F%d:G%d' % (p0 + 2, p0 + 2))
for i in range(10):
    rr = p0 + 3 + i
    cell(g, 'A%d' % rr, 'P%d' % (i + 1), F_N, al=CT)
    cell(g, 'B%d' % rr, None, F_N, P_IN); g['C%d' % rr].border = BD; g.merge_cells('B%d:C%d' % (rr, rr))
    cell(g, 'D%d' % rr, None, F_N, P_IN); cell(g, 'E%d' % rr, None, F_N, P_IN, CT)
    cell(g, 'F%d' % rr, None, F_N, P_IN); g['G%d' % rr].border = BD; g.merge_cells('F%d:G%d' % (rr, rr)); g.row_dimensions[rr].height = 36
dv_list(g, 'E%d:E%d' % (p0 + 3, p0 + 12), ['すぐ困る', '移行の前に直す', '移行のときに直す', '更改で直す', '持ってこない'])
rc = p0 + 14
cell(g, 'A%d' % rc, '件数', F_B, P_SUB, CT); cell(g, 'B%d' % rc, '=COUNTA(B%d:B%d)' % (p0 + 3, p0 + 12), F_B, P_SUB, CT)
cell(g, 'C%d' % rc, '件（6 つ以上）', F_N, P_SUB)
page(g, 'A5')

# ================= 278_要件一覧
y = wb.create_sheet('278_要件一覧')
title(y, 'お題 278 段階 2 要件一覧', 'ヒアリングメモから、機能の要件（F）と、それ以外の要件（N：可用性・性能・セキュリティ・運用・拡張）、移行の条件（T）を書き出します。1 行に 1 つ。「確かめ方」には、満たしたことをどう確かめるか（試験・数字）を書きます。', 6)
hdr(y, 4, [('番号', 8), ('種類', 14), ('要件', 52), ('出どころ', 18), ('確かめ方', 40), ('メモ', 24)])
ex_row(y, 5, ['F1', '機能', 'フロアの VLAN（10・20）とアドレスは今のまま使う', '総務', '移行の前とあとで、PC のアドレスとゲートウェイが同じ', '席替えが年 2 回'], h=36)
in_rows(y, 6, 14, 6, nocol=False)
dv_list(y, 'B6:B19', ['機能', '可用性', '性能', 'セキュリティ', '運用', '拡張', '移行'])
page(y, 'A5')

# ================= 278_設計判断
k = wb.create_sheet('278_設計判断')
title(k, 'お題 278 段階 3・4 設計判断とパラメータ', '上の表は全社の基本設計です。項目ごとに案を 2 つ以上出し、決めたことと理由、選ばなかった案の理由、見直す条件を書きます。下の表は、本社の新しいコア（NEW-CORE1・NEW-CORE2）のパラメータです（テンプレートで確かめた値を書く）。', 7)
hdr(k, 4, [('番号', 7), ('項目', 18), ('案 1', 30), ('案 2', 30), ('決めたこと', 30), ('理由・選ばなかった案の理由', 40), ('見直す条件', 26)])
ex_row(k, 5, ['例', 'ルーティング', 'すべて static（今のまま）', 'OSPF（拠点ごとのエリア）', 'OSPF', '拠点が増えても、その拠点だけ足せばよい（N4）。static は機器を全部直す', '拠点が 10 を超えたら SD-WAN も考える'], h=48)
ITM = ['拠点のつなぎ方', 'アドレス', 'ルーティング', '本社の LAN', 'セキュリティ', '運用', '移行の方針']
in_rows(k, 6, len(ITM), 7, fixed={2: ITM}, h=48)
q = 6 + len(ITM) + 1
sub(k, q, 'パラメータ（本社の新しいコア）', 7)
hdr(k, q + 1, [('番号', None), ('項目', None), ('NEW-CORE1', None), ('NEW-CORE2', None), ('確かめるコマンド', None), ('メモ', None), ('', None)], widths=False)
k.merge_cells('F%d:G%d' % (q + 1, q + 1))
ex_row(k, q + 2, ['例', 'ホスト名', 'NEW-CORE1', 'NEW-CORE2', 'show running-config | include hostname', '', ''], h=30)
k.merge_cells('F%d:G%d' % (q + 2, q + 2))
PRM = ['VLAN と名前', 'Vlan10 のアドレス', 'Vlan20 のアドレス', 'Vlan100 のアドレス', 'HSRP のグループ・仮想アドレス', 'HSRP の優先度・preempt', 'STP のモード・優先度', 'OSPF のルーター ID', 'HQ-RTR へのリンク（ポート・アドレス）', 'フロアのスイッチへのポート', 'SV1 へのポート', '機器へのログイン（SSH・AAA）', 'NTP・syslog']
for i, t in enumerate(PRM):
    rr = q + 3 + i
    cell(k, 'A%d' % rr, i + 1, F_N, al=CT); cell(k, 'B%d' % rr, t, F_B)
    for col in 'CDE': cell(k, '%s%d' % (col, rr), None, F_N, P_IN)
    cell(k, 'F%d' % rr, None, F_N, P_IN); k['G%d' % rr].border = BD; k.merge_cells('F%d:G%d' % (rr, rr)); k.row_dimensions[rr].height = 30
page(k, 'A5')

# ================= 278_移行手順
t = wb.create_sheet('278_移行手順')
title(t, 'お題 278 段階 6 移行手順書', '当日の作業を、1 手ずつ「作業 → 確認（次へ進む条件）」で書きます。判定の時刻と、切り戻しを始める最後の時刻を先に決めます。当日は「結果」（OK・NG）と「時刻」を書きます。下の表に判定基準と切り戻しの手順を書きます。', 9)
hdr(t, 4, [('番号', 7), ('予定の時刻', 10), ('作業', 40), ('機器', 14), ('コマンド（要点）', 34), ('確認（次へ進む条件）', 34), ('結果', 8), ('時刻', 8), ('備考', 20)])
ex_row(t, 5, ['例', '19:30', '関係者に開始の連絡。全機器の show running-config を保存', '全機器', 'show running-config', '保存できた', 'OK', '19:32', ''], h=36)
in_rows(t, 6, 16, 9)
dv_list(t, 'G6:G21', ['OK', 'NG', '飛ばした'])
t.conditional_formatting.add('G6:G21', CellIsRule(operator='equal', formula=['"NG"'], fill=P_NG, font=F_R))
j0 = 23
sub(t, j0, '判定基準（全部満たしたら移行を続ける。1 つでも満たさなければ切り戻し）', 9)
for i in range(5):
    rr = j0 + 1 + i
    cell(t, 'A%d' % rr, i + 1, F_N, al=CT); cell(t, 'B%d' % rr, None, F_N, P_IN)
    for c in 'CDEFGHI': t['%s%d' % (c, rr)].border = BD
    t.merge_cells('B%d:I%d' % (rr, rr)); t.row_dimensions[rr].height = 24
c0 = j0 + 7
sub(t, c0, '切り戻しの手順（判定で NG のとき。かかる時間も書く）', 9)
hdr(t, c0 + 1, [('番号', None), ('順番', None), ('作業', None), ('機器', None), ('コマンド（要点）', None), ('確認', None), ('結果', None), ('時刻', None), ('備考', None)], widths=False)
in_rows(t, c0 + 2, 8, 9)
for i in range(8): t['B%d' % (c0 + 2 + i)].value = None
dv_list(t, 'G%d:G%d' % (c0 + 2, c0 + 9), ['OK', 'NG', '飛ばした'])
page(t, 'A5')

# ================= 278_前後比較
f = wb.create_sheet('278_前後比較')
title(f, 'お題 278 段階 5・7・8 前後比較', '同じ確認を、単体試験（新しいコアだけ）・移行の前・移行のあと・切り戻しのあとに行い、結果を並べます。ping は ○（届く）／×（届かない）を選びます。「前と同じか」は、移行の前の結果と比べて自動で出ます（show の結果は、意味が同じかを自分で判定して ○ × を書く）。', 9)
hdr(f, 4, [('番号', 7), ('確認', 26), ('どこで・コマンド', 34), ('単体試験', 16), ('移行の前', 16), ('移行のあと', 16), ('切り戻しのあと', 16), ('前と同じか（あと）', 12), ('前と同じか（戻し）', 12)])
ex_row(f, 5, ['例', 'PC1 → SV1', 'PC1：ping -n 2 10.40.100.10', '—', '○', '○', '○', '同じ', '同じ'], h=30)
CHK = [('PC1 → SV1', 'PC1：ping -n 2 10.40.100.10', '—'), ('PC2 → SV1', 'PC2：ping -n 2 10.40.100.10', '—'), ('PC1 → PC2', 'PC1：ping -n 2 10.40.20.11', '—'),
       ('BR-PC → SV1', 'BR-PC：ping -n 2 10.40.100.10', '—'), ('BR-PC → PC1', 'BR-PC：ping -n 2 10.40.10.11', '—'),
       ('HSRP の Active', 'NEW-CORE1：show standby brief', None), ('VLAN 10 の STP のルート', 'FL1-SW：show spanning-tree vlan 10', None),
       ('HQ-RTR の OSPF の隣接', 'HQ-RTR：show ip ospf neighbor', None), ('HQ-RTR の本社の経路', 'HQ-RTR：show ip route 10.40.10.0', None), ('新しいコアのログイン（SSH）', 'show ip ssh・show running-config | section line vty', None)]
for i, (a, c_, u_) in enumerate(CHK):
    rr = 6 + i
    cell(f, 'A%d' % rr, i + 1, F_N, al=CT); cell(f, 'B%d' % rr, a, F_B); cell(f, 'C%d' % rr, c_, F_N)
    cell(f, 'D%d' % rr, u_, F_N, None if u_ else P_IN, CT)
    for col in 'EFG': cell(f, '%s%d' % (col, rr), None, F_N, P_IN, CT)
    cell(f, 'H%d' % rr, '=IF(OR(E{0}="",F{0}=""),"",IF(E{0}=F{0},"同じ","違う"))'.format(rr), F_B, None, CT)
    cell(f, 'I%d' % rr, '=IF(OR(E{0}="",G{0}=""),"",IF(E{0}=G{0},"同じ","違う"))'.format(rr), F_B, None, CT)
    f.row_dimensions[rr].height = 30
dv_list(f, 'E6:G10', ['○', '×'])
f.conditional_formatting.add('H6:I15', CellIsRule(operator='equal', formula=['"違う"'], fill=P_NG, font=F_R))
f.conditional_formatting.add('H6:I15', CellIsRule(operator='equal', formula=['"同じ"'], fill=P_OK))
rs = 6 + len(CHK)
cell(f, 'A%d' % rs, '集計', F_B, P_SUB, CT); cell(f, 'B%d' % rs, '移行のあと・切り戻しのあとで「違う」の数', F_B, P_SUB); cell(f, 'C%d' % rs, None, F_N, P_SUB)
for col in 'DEFG': cell(f, '%s%d' % (col, rs), None, F_N, P_SUB)
cell(f, 'H%d' % rs, '=COUNTIF(H6:H%d,"違う")' % (rs - 1), F_B, P_SUB, CT); cell(f, 'I%d' % rs, '=COUNTIF(I6:I%d,"違う")' % (rs - 1), F_B, P_SUB, CT)
page(f, 'A5')
for ws in wb.worksheets: ws.sheet_view.zoomScale = 100
wb.active = 0
wb.save(OUT); print(OUT)
