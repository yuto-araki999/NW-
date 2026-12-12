p='p2.js'; s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a[:70]
    s=s.replace(a,b)
rep('title: "内部構造\\nディレクトリ・ストレージ・DB",','title: "サーバーの内部構造",')
rep('subtitle: "電源を入れてから動くまで、ファイルの置き場所、ディスクの束ね方、データベースの中身を順にほどく",','subtitle: "ディレクトリ・ストレージ・DB ── 電源を入れてから動くまで、ファイルの置き場所、ディスクの束ね方、データベースの中身を順にほどく",')
old_tree_start = s.index('  // ツリー')
old_tree_end = s.index('  D.code(s, "$ ls /')
s = s[:old_tree_start] + '''  // ツリー
  D.box(s, 0.6, 1.9, 1.0, 0.6, "/", { fill: "text2", color: "bg1", bold: true, size: 22 });
  const tree = [
    ["/etc", "設定", "accent1"], ["/var", "変化するデータ", "accent2"], ["/home", "一般ユーザー", "accent5"], ["/root", "rootの家", "accent5"],
    ["/usr", "プログラム", "accent3"], ["/opt", "追加ソフト", "accent3"], ["/boot", "カーネル・GRUB", "accent4"],
    ["/tmp", "一時ファイル", "accent3"], ["/srv", "公開データ", "accent3"], ["/mnt", "一時マウント", "accent3"],
    ["/dev", "デバイス", "text2"], ["/proc", "カーネル情報", "text2"], ["/sys", "デバイス情報", "text2"], ["/run", "実行時情報", "text2"],
  ];
  const trunks = [1.1, 4.25];
  D.line(s, 1.6, 2.2, 4.25, 2.2, { color: "accent3", width: 1, arrow: false });
  tree.forEach(([d, t, c], i) => {
    const col = Math.floor(i / 7), row = i % 7;
    const tx = trunks[col], x = tx + 0.3, y = 2.65 + row * 0.6;
    D.line(s, tx, y + 0.24, x, y + 0.24, { color: "accent3", width: 1, arrow: false });
    D.chip(s, x, y, 0.95, 0.48, d, c, { size: 13 });
    D.text(s, t, { x: x + 1.0, y, w: 1.6, h: 0.48, size: 12, valign: "middle", margin: 0 });
  });
  D.line(s, trunks[0], 2.5, trunks[0], 2.65 + 6 * 0.6 + 0.24, { color: "accent3", width: 1, arrow: false });
  D.line(s, trunks[1], 2.2, trunks[1], 2.65 + 6 * 0.6 + 0.24, { color: "accent3", width: 1, arrow: false });
''' + s[old_tree_end:]
rep('''  await D.cards(s, [
    { title: "色の意味", body: "{{設定}}・変化するデータ・ユーザー・プログラム・起動・仮想（カーネルが作るもの）", color: "accent1" },
    { title: "迷ったら", body: "「設定は /etc、ログとデータは /var」。この2つでトラブルの8割に届く", color: "accent2" },
  ], { x: 7.35, y: 4.6, w: 5.38, h: 2.25, cols: 1, size: 13, titleSize: 15, gapY: 0.15 });''',
'''  const legend = [["設定", "accent1"], ["変化するデータ", "accent2"], ["ユーザー", "accent5"], ["プログラム・一時", "accent3"], ["起動", "accent4"], ["仮想（カーネルが作る）", "text2"]];
  D.text(s, "色の意味", { x: 7.35, y: 4.6, w: 3, h: 0.35, size: 14, bold: true, margin: 0 });
  legend.forEach(([t, c], i) => { const x = 7.35 + (i % 2) * 2.7, y = 5.0 + Math.floor(i / 2) * 0.42; D.rect(s, x, y + 0.06, 0.28, 0.28, { fill: c, round: true, radius: 0.04 }); D.text(s, t, { x: x + 0.38, y, w: 2.3, h: 0.4, size: 13, valign: "middle", margin: 0 }); });
  await D.callout(s, "迷ったら「**設定は /etc、ログとデータは /var**」", { x: 7.35, y: 6.3, w: 5.38, h: 0.55, kind: "point", size: 13 });''')
rep('const seg = [["Nov 22 10:15:01", 1.95, "accent6", "いつ"], ["web01", 0.8, "accent6", "どのサーバー"], ["sshd[1234]:", 1.5, "accent6", "どのプロセス[PID]"], ["Accepted publickey for admin from 192.168.10.5 port 50122", 6.8, "bg1", "何が起きた"]];',
    'const seg = [["Nov 22 10:15:01", 1.95, "accent6", "いつ"], ["web01", 1.2, "accent6", "どのサーバー"], ["sshd[1234]:", 1.6, "accent6", "どのプロセス[PID]"], ["Accepted publickey for admin from 192.168.10.5", 6.4, "bg1", "何が起きた"]];')
rep('const pws = [1.0, 0.95, 0.75, 0.75, 0.7, 1.45, 1.2];','const pws = [0.85, 0.75, 0.65, 0.65, 0.7, 1.35, 1.1];')
rep('px += pws[i] + 0.06;','px += pws[i] + 0.04;')
rep('["⑥ ファイルシステム＋マウント", "XFS を / と /var にマウント", "accent4", "df -h、findmnt"],','["⑥ FS＋マウント", "XFS を / と /var に", "accent4", "df -h、findmnt"],')
rep('''    ["構成（1.92TB SSD × 6本）", "使える容量", "耐えられる故障"],
    ["RAID 5", "1.92 × 5 ＝ 9.6TB", "1本"],
    ["RAID 6", "1.92 × 4 ＝ 7.68TB", "2本"],
    ["RAID 10", "1.92 × 3 ＝ 5.76TB", "各ミラーで1本ずつ"],
  ], { x: 0.6, y: 1.85, w: 6.4, colW: [2.6, 2.3, 1.5], size: 14, rowH: 0.5, boldFirst: true });''',
'''    ["SSD 1.92TB × 6本", "使える容量", "耐える故障"],
    ["RAID 5", "1.92 × 5 ＝ 9.6TB", "1本"],
    ["RAID 6", "1.92 × 4 ＝ 7.68TB", "2本"],
    ["RAID 10", "1.92 × 3 ＝ 5.76TB", "各ペア1本"],
  ], { x: 0.6, y: 1.85, w: 6.4, colW: [2.3, 2.5, 1.6], size: 14, rowH: 0.5, boldFirst: true });''')
rep('], { x: 0.6, y: 4.05, w: 6.4, h: 2.8, size: 13, gap: 0.22 });','], { x: 0.6, y: 4.15, w: 6.4, h: 2.7, size: 13, gap: 0.22 });')
rep('], { x: 0.6, y: 1.85, w: 6.0, colW: [1.9, 1.7, 2.4], size: 13, rowH: 0.5, boldFirst: true });','], { x: 0.6, y: 1.85, w: 6.0, colW: [1.8, 1.65, 2.55], size: 13, rowH: 0.48, boldFirst: true });')
rep('["組み合わせ", "BIOS（レガシー）", "UEFI"],','["組み合わせ", "BIOS", "UEFI"],')
rep('["必要な領域", "なし", "EFIシステムパーティション（/boot/efi）"],','["必要な領域", "なし", "EFI領域（/boot/efi）"],')
rep('await D.callout(s, "**XFS は縮小できない**。最初から大きく取りすぎず、空きをVGに残しておく", { x: 5.9, y: 6.3, w: 6.83, h: 0.55, kind: "warn", size: 13 });',
    'await D.callout(s, "**XFSは縮小できない**。空きはVGに残しておく", { x: 5.9, y: 6.3, w: 6.83, h: 0.55, kind: "warn", size: 13 });')
rep('["NTFS", "Windows Server", "アクセス許可（ACL）・暗号化・圧縮"],','["NTFS", "Windows Server", "ACL・暗号化・圧縮"],')
rep('["ReFS", "Windows Server（大容量・仮想化）", "破損に強い。起動ドライブには不可"],','["ReFS", "Windows Server（大容量）", "破損に強い。起動用は不可"],')
rep('["XFS", "RHEL / Rocky Linux の標準", "大容量・大きなファイルに強い。縮小不可"],','["XFS", "RHEL / Rocky Linux 標準", "大容量に強い。縮小不可"],')
rep('["ext4", "Ubuntu などの標準", "実績が多い。オフラインで縮小可"],','["ext4", "Ubuntu などの標準", "実績が多い。縮小可"],')
rep('["FAT32", "EFIシステムパーティション", "UEFIが読む。単純な形式"],','["FAT32", "EFI領域（/boot/efi）", "UEFIが読む単純な形式"],')
rep('], { x: 0.6, y: 1.85, w: 6.6, colW: [1.1, 2.6, 2.9], size: 13, rowH: 0.5, boldFirst: true });','], { x: 0.6, y: 1.85, w: 6.6, colW: [1.1, 2.75, 2.75], size: 13, rowH: 0.48, boldFirst: true });')
rep('{ x: 0.6, y: 5.0, w: 6.6, h: 1.0, kind: "info", size: 13 });\n  await D.callout(s, "Windowsはマウントの代わりに','{ x: 0.6, y: 5.05, w: 6.6, h: 0.95, kind: "info", size: 13 });\n  await D.callout(s, "Windowsはマウントの代わりに')
rep('{ x: 6.85, y: 1.85, w: 5.88, h: 1.95, size: 11, title: "使用率を見る" });','{ x: 6.85, y: 1.85, w: 5.88, h: 1.75, size: 11, title: "使用率を見る" });')
rep('], { x: 6.85, y: 4.0, w: 5.88, colW: [2.9, 2.98], size: 13, rowH: 0.45 });','], { x: 6.85, y: 3.75, w: 5.88, colW: [2.9, 2.98], size: 13, rowH: 0.42 });')
rep('{ x: 6.85, y: 6.35 - 0.1, w: 5.88, h: 0.85, kind: "warn", size: 12 });','{ x: 6.85, y: 6.0, w: 5.88, h: 0.85, kind: "warn", size: 12 });')
rep('const y = 2.6 + r * 0.72;','const y = 2.55 + r * 0.62;')
rep('vals.forEach((v, i) => { const hh = 0.08 * v; D.rect(s, 1.65 + i * 0.72, y + 0.6 - hh, 0.5, hh,','vals.forEach((v, i) => { const hh = 0.07 * v; D.rect(s, 1.65 + i * 0.72, y + 0.5 - hh, 0.5, hh,')
rep('D.text(s, t, { x: 0.6, y, w: 0.9, h: 0.6, size: 14, bold: true, valign: "middle", margin: 0 });\n    vals','D.text(s, t, { x: 0.6, y, w: 0.9, h: 0.5, size: 14, bold: true, valign: "middle", margin: 0 });\n    vals')
rep('''    ["フル", "毎回すべて", "1回分で戻せる（時間と容量が大）"],
    ["差分", "前回のフル以降の変更", "フル＋最新の差分"],
    ["増分", "前回のバックアップ以降の変更", "フル＋すべての増分（取得は最速）"],
  ], { x: 0.6, y: 4.85, w: 6.3, colW: [0.9, 2.6, 2.8], size: 13, rowH: 0.48, boldFirst: true });''',
'''    ["フル", "毎回すべて", "1回分で戻せる（時間・容量大）"],
    ["差分", "前回のフル以降の変更", "フル＋最新の差分"],
    ["増分", "前回の取得以降の変更", "フル＋全増分（取得は最速）"],
  ], { x: 0.6, y: 4.55, w: 6.3, colW: [0.9, 2.5, 2.9], size: 13, rowH: 0.48, boldFirst: true });''')
rep('{ x: 0.6, y: 1.85, w: 7.2, h: 5.0, size: 13, title: "MariaDB / MySQL の例" });','{ x: 0.6, y: 1.85, w: 6.9, h: 5.0, size: 13, title: "MariaDB / MySQL の例" });')
rep('''    ["DDL", "CREATE / ALTER / DROP", "表やDBを作る・変える・消す"],
    ["DML", "SELECT", "検索する"],
    ["", "INSERT / UPDATE / DELETE", "追加・更新・削除"],
    ["DCL", "GRANT / REVOKE", "権限を与える・取り上げる"],
    ["TCL", "BEGIN / COMMIT / ROLLBACK", "トランザクションの開始・確定・取消"],
  ], { x: 8.1, y: 1.85, w: 4.63, colW: [0.8, 2.2, 1.63], size: 12, rowH: 0.5, boldFirst: true });
  await D.callout(s, "**WHERE を付け忘れた UPDATE / DELETE は全行が対象**になる。本番では BEGIN してから実行し、結果を確認して COMMIT", { x: 8.1, y: 5.15, w: 4.63, h: 1.7, kind: "warn", size: 13 });''',
'''    ["DDL", "CREATE・ALTER・DROP", "作る・変える・消す"],
    ["DML", "SELECT", "検索"],
    ["", "INSERT・UPDATE・DELETE", "追加・更新・削除"],
    ["DCL", "GRANT・REVOKE", "権限の付与・取消"],
    ["TCL", "BEGIN・COMMIT・ROLLBACK", "開始・確定・取消"],
  ], { x: 7.75, y: 1.85, w: 4.98, colW: [0.75, 2.53, 1.7], size: 12, rowH: 0.5, boldFirst: true });
  await D.callout(s, "**WHERE を付け忘れた UPDATE / DELETE は全行が対象**になる。本番では BEGIN してから実行し、結果を確認して COMMIT", { x: 7.75, y: 5.15, w: 4.98, h: 1.7, kind: "warn", size: 13 });''')
rep('D.line(s, 6.0, 4.3, 6.0, 5.75, { color: "accent4", width: 2 });\n  D.line(s, 8.2, 4.3, 8.2, 5.75, { color: "accent2", width: 2, dash: "dash" });\n  D.box(s, 4.9, 5.8, 2.3, 1.05,','D.line(s, 5.6, 4.3, 5.6, 5.75, { color: "accent4", width: 2 });\n  D.line(s, 8.0, 4.3, 8.0, 5.75, { color: "accent2", width: 2, dash: "dash" });\n  D.box(s, 4.45, 5.8, 2.3, 1.05,')
rep('D.box(s, 7.45, 5.8, 2.3, 1.05, "⑤ データファイル','D.box(s, 6.85, 5.8, 2.3, 1.05, "⑤ データファイル')
rep('D.text(s, "ディスク", { x: 3.05, y: 6.15, w: 1.7, h: 0.35,','D.text(s, "ディスク", { x: 3.05, y: 6.15, w: 1.3, h: 0.35,')
rep('''複製と切り替えを組み合わせた製品**もある"], { x: 6.85, y: 4.55, w: 5.88, h: 2.3, size: 13, margin: 0, gap: 6 });''',
'''複製と切り替えを組み合わせた製品**もある"], { x: 6.85, y: 4.55, w: 5.88, h: 1.5, size: 13, margin: 0, gap: 6 });
  await D.callout(s, "使い分け：読み取りの分散や遠隔地への退避（DR）なら **レプリケーション**、自動で切り替えて止めないなら **クラスタ**。実際は組み合わせて使うことが多い", { x: 0.6, y: 6.05, w: 12.13, h: 0.8, kind: "point", size: 13 });''')
rep('"**非同期**：速いが主の故障時に直前のデータを失うことがある", "**同期・準同期**：失いにくいが書き込みが遅くなる"], { x: 0.6, y: 3.8, w: 5.9, h: 3.0, size: 13, margin: 0, gap: 6 });',
    '"**非同期**：速いが主の故障時に直前のデータを失うことがある", "**同期・準同期**：失いにくいが書き込みが遅くなる"], { x: 0.6, y: 3.8, w: 5.9, h: 2.1, size: 13, margin: 0, gap: 6 });')
open(p,'w').write(s)
print("ok")
