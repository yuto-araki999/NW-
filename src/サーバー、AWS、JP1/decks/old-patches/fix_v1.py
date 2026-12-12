p='v1.js'; s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a[:80]
    s=s.replace(a,b)
rep('"VMは**マシンを丸ごと**、コンテナは**アプリと必要なものだけ**を切り分ける。現場ではVMの上でコンテナを動かすことも多い"','"VMは**マシンを丸ごと**、コンテナは**アプリと必要なものだけ**を切り分ける"')
rep('], { x: 0.6, y: 1.85, w: 12.13, colW: [2.5, 1.7, 2.7, 5.23], size: 13, rowH: 0.74, boldFirst: true });','], { x: 0.6, y: 1.85, w: 12.13, colW: [2.4, 1.6, 2.6, 5.53], size: 13, rowH: 0.66, boldFirst: true });')
rep('"企業の仮想化基盤で長く主流。vMotion・HA・DRSなど機能が成熟。Broadcom買収後はコア単位のサブスクリプション（VCF・VVF）"','"企業の仮想化基盤で長く主流。vMotion・HA・DRSなど機能が成熟。買収後はコア単位のサブスクリプション（VCF・VVF）"')
rep('{ x: 0.6, y: 6.05, w: 12.13, h: 0.8, kind: "warn", size: 13 });\n\n  s = D.slide("学習・検証','{ x: 0.6, y: 6.15, w: 12.13, h: 0.7, kind: "warn", size: 13 });\n\n  s = D.slide("学習・検証')
rep('"共有ストレージ（SAN ／ NFS ／ vSAN）　VMのファイルはここ"','"共有ストレージ（SAN／NFS／vSAN）＝VMのファイル置き場"')
rep('D.box(s, 3.65, 5.6, 6.0, 0.75,','D.box(s, 3.15, 5.6, 7.0, 0.75,')
# IaaS legend
rep('''  D.text(s, "■ 自分たちで管理　■ 事業者が管理", { x: 0.6, y: 1.85, w: 6, h: 0.35, size: 13, bold: true, margin: 0 });
  D.rect(s, 0.6, 1.92, 0.22, 0.22, { fill: "accent1" }); D.rect(s, 2.55, 1.92, 0.22, 0.22, { fill: "accent3" });
  D.text(s, "　", { x: 0.6, y: 1.85, w: 0.3, h: 0.35, size: 13, margin: 0 });''',
'''  D.rect(s, 0.6, 2.4, 0.3, 0.3, { fill: "accent1", round: true, radius: 0.04 }); D.text(s, "自分たちで管理", { x: 1.0, y: 2.35, w: 1.7, h: 0.4, size: 13, bold: true, valign: "middle", margin: 0 });
  D.rect(s, 0.6, 2.9, 0.3, 0.3, { fill: "accent3", fillT: 40, round: true, radius: 0.04 }); D.text(s, "事業者が管理", { x: 1.0, y: 2.85, w: 1.7, h: 0.4, size: 13, bold: true, valign: "middle", margin: 0 });''')
rep('const models = [["オンプレ", 7], ["IaaS", 3], ["PaaS", 1], ["SaaS", 0]];','const models = [["オンプレ", 7], ["IaaS", 4], ["PaaS", 2], ["SaaS", 1]];')
rep('const mine = k < own || (k === 0);','const mine = k < own;')
# HCI
rep('''    D.rect(s, x, 2.35, 1.85, 2.5, { fill: "bg2", line: "accent1", round: true });
    D.box(s, x + 0.1, 2.45, 1.65, 0.6, "VM・計算", { fill: "accent1", color: "bg1", bold: true, size: 12 });
    D.box(s, x + 0.1, 3.15, 1.65, 0.5, "ハイパーバイザー", { fill: "accent6", color: "text1", bold: true, size: 11 });
    D.box(s, x + 0.1, 3.75, 1.65, 0.95, "内蔵SSD", { fill: "accent3", color: "bg1", bold: true, size: 12 });
  });
  D.box(s, 6.85, 4.0, 5.81, 0.45, "ソフトウェアで束ねた共有ストレージ（vSAN・Nutanix など）", { fill: "accent2", fillT: 10, color: "bg1", bold: true, size: 12 });''',
'''    D.rect(s, x, 2.35, 1.85, 1.9, { fill: "bg2", line: "accent1", round: true });
    D.box(s, x + 0.1, 2.45, 1.65, 0.5, "VM・計算", { fill: "accent1", color: "bg1", bold: true, size: 12 });
    D.box(s, x + 0.1, 3.02, 1.65, 0.48, "ハイパーバイザー", { fill: "accent6", color: "text1", bold: true, size: 11 });
    D.box(s, x + 0.1, 3.57, 1.65, 0.55, "内蔵SSD", { fill: "accent3", color: "bg1", bold: true, size: 12 });
    D.line(s, x + 0.92, 4.25, x + 0.92, 4.4, { color: "accent2", width: 2, arrow: false });
  });
  D.box(s, 6.85, 4.4, 5.81, 0.45, "ソフトウェアで束ねた共有ストレージ（vSAN・Nutanix など）", { fill: "accent2", color: "bg1", bold: true, size: 12 });''')
rep('"次の **仮想編②** では、VMの正体（ファイルとプロセス）、仮想ストレージ・仮想ネットワーク・リソース管理の中身を見る"','"次の **仮想編②** では、VMの正体と、仮想ストレージ・仮想NW・リソース管理の中身を見る"')
open(p,'w').write(s); print('ok')
