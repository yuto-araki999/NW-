p='p3.js'; s=open(p).read()
def rep(a,b):
    global s
    assert a in s, a[:80]
    s=s.replace(a,b)
# slide 8 zones
rep('{ y: 1.85, t: "VLAN10 サービス','{ y: 1.85, t: "VLAN10 サービス')
s=s.replace('{ y: 3.2, t: "VLAN20 DB','{ y: 3.1, t: "VLAN20 DB').replace('{ y: 4.55, t: "VLAN99 管理','{ y: 4.35, t: "VLAN99 管理').replace('{ y: 5.9, t: "VLAN100 バックアップ','{ y: 5.6, t: "VLAN100 バックアップ')
rep('D.rect(s, 4.7, z.y, 8.03, 1.15, { fill: z.c, fillT: 90, round: true, line: z.c, lineW: 0.75 });','D.rect(s, 4.7, z.y, 8.03, 1.08, { fill: z.c, fillT: 90, round: true, line: z.c, lineW: 0.75 });')
rep('z.hosts.forEach(([h, c], i) => D.box(s, 4.9 + i * 2.15, z.y + 0.48, 1.95, 0.55, h,','z.hosts.forEach(([h, c], i) => D.box(s, 4.9 + i * 2.15, z.y + 0.45, 1.95, 0.5, h,')
rep('{ x: 0.6, y: 4.1, w: 3.8, h: 2.75, kind: "point", size: 13 });','{ x: 0.6, y: 4.1, w: 3.35, h: 2.55, kind: "point", size: 13 });')
# slide 9
rep('["99", "管理（BMC・監視・踏み台）", "192.168.99.0/24", "192.168.99.1"],','["99", "管理（BMC・監視）", "192.168.99.0/24", "192.168.99.1"],')
rep('["100", "バックアップ", "192.168.100.0/24", "なし（同一セグメント内）"],','["100", "バックアップ", "192.168.100.0/24", "なし"],')
rep('], { x: 0.6, y: 1.85, w: 7.0, colW: [0.9, 2.6, 1.9, 1.6], size: 13, rowH: 0.5 });','], { x: 0.6, y: 1.85, w: 7.0, colW: [0.9, 2.4, 2.0, 1.7], size: 13, rowH: 0.46 });')
rep('], { x: 7.9, y: 1.85, w: 4.83, colW: [2.1, 2.73], size: 13, rowH: 0.5 });','], { x: 7.9, y: 1.85, w: 4.83, colW: [2.1, 2.73], size: 13, rowH: 0.42 });')
rep('D.text(s, "命名規則の例", { x: 0.6, y: 4.65,','D.text(s, "命名規則の例", { x: 0.6, y: 4.75,')
rep('D.box(s, nx, 5.05, w, 0.7, t,','D.box(s, nx, 5.15, w, 0.7, t,')
rep('if (l) D.text(s, l, { x: nx, y: 5.8, w, h: 0.3,','if (l) D.text(s, l, { x: nx, y: 5.9, w, h: 0.3,')
rep('D.text(s, "役割の例：web / ap / db / dns / ntp / mon / bk / ad", { x: 0.6, y: 6.25,','D.text(s, "役割の例：web / ap / db / dns / ntp / mon / bk / ad", { x: 0.6, y: 6.35,')
rep('{ x: 5.4, y: 4.65, w: 7.33, h: 1.0, kind: "point", size: 13 });','{ x: 5.4, y: 4.75, w: 7.33, h: 0.95, kind: "point", size: 13 });')
rep('{ x: 5.4, y: 5.85, w: 7.33, h: 1.0, kind: "info", size: 13 });','{ x: 5.4, y: 5.85, w: 7.33, h: 0.95, kind: "info", size: 13 });')
# slide 10
rep('], { x: 0.6, y: 1.85, w: 12.13, colW: [1.8, 4.2, 1.9, 4.23], size: 13, rowH: 0.47, firstColFill: "accent1", firstColT: 88 });','], { x: 0.6, y: 1.85, w: 12.13, colW: [1.8, 4.2, 1.9, 4.23], size: 13, rowH: 0.44, firstColFill: "accent1", firstColT: 88 });')
# slide 12 rack
rep('const rk = [["42  パッチパネル", "accent3", 0.35], ["41-40  L2SW × 2", "accent2", 0.55], ["39  （空き）", "bg2", 0.3], ["38-37  tky-web01", "accent1", 0.55], ["36-35  tky-web02", "accent1", 0.55], ["34  （空き）", "bg2", 0.3], ["33-32  tky-db01", "accent5", 0.55], ["31-30  tky-db02", "accent5", 0.55], ["…", "bg2", 0.3], ["2-1  UPS", "accent3", 0.55]];',
    'const rk = [["42  パッチパネル", "accent3", 0.32], ["41-40  L2SW × 2", "accent2", 0.48], ["39  （空き）", "bg2", 0.26], ["38-37  tky-web01", "accent1", 0.48], ["36-35  tky-web02", "accent1", 0.48], ["34  （空き）", "bg2", 0.26], ["33-32  tky-db01", "accent5", 0.48], ["31-30  tky-db02", "accent5", 0.48], ["…", "bg2", 0.26], ["2-1  UPS", "accent3", 0.48]];')
# slide 13 wiring rebuild
start=s.index('  D.rect(s, 3.9, 3.1, 4.4, 2.1, { fill: "bg2", line: "accent3", round: true });')
end=s.index('  D.table(s, [["配線チェック"]')
s=s[:start]+'''  D.rect(s, 2.6, 3.1, 4.4, 2.1, { fill: "bg2", line: "accent3", round: true });
  D.text(s, "tky-web01（背面）", { x: 2.6, y: 3.15, w: 4.4, h: 0.35, size: 14, bold: true, align: "center", margin: 0 });
  D.chip(s, 2.8, 3.6, 1.2, 0.5, "PSU1", "accent4", { size: 13 }); D.chip(s, 5.6, 3.6, 1.2, 0.5, "PSU2", "accent5", { size: 13 });
  D.chip(s, 2.8, 4.4, 1.2, 0.5, "ens1f0", "accent2", { size: 12 }); D.chip(s, 4.2, 4.4, 1.2, 0.5, "BMC", "accent1", { size: 13 }); D.chip(s, 5.6, 4.4, 1.2, 0.5, "ens1f1", "accent2", { size: 12 });
  D.box(s, 0.6, 1.9, 2.4, 0.8, "PDU-A（A系電源）", { fill: "accent4", color: "bg1", bold: true, size: 13 });
  D.box(s, 6.5, 1.9, 2.4, 0.8, "PDU-B（B系電源）", { fill: "accent5", color: "bg1", bold: true, size: 13 });
  D.line(s, 3.4, 3.6, 1.8, 2.7, { color: "accent4", width: 2.5 }); D.line(s, 6.2, 3.6, 7.7, 2.7, { color: "accent5", width: 2.5 });
  D.box(s, 0.6, 5.9, 2.4, 0.8, "SW1 Gi1/0/11", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.box(s, 3.6, 5.9, 2.4, 0.8, "管理SW（VLAN99）", { fill: "accent1", color: "bg1", bold: true, size: 13 });
  D.box(s, 6.5, 5.9, 2.4, 0.8, "SW2 Gi1/0/11", { fill: "accent2", color: "bg1", bold: true, size: 13 });
  D.line(s, 3.4, 4.9, 1.8, 5.9, { color: "accent2", width: 2.5 }); D.line(s, 4.8, 4.9, 4.8, 5.9, { color: "accent1", width: 2.5 }); D.line(s, 6.2, 4.9, 7.7, 5.9, { color: "accent2", width: 2.5 });
'''+s[end:]
rep('D.table(s, [["配線チェック"], ["□ PSU1→PDU-A／PSU2→PDU-B"], ["□ 2本のNICは別スイッチ"], ["□ BMCは管理SW"], ["□ ケーブル両端にラベル"], ["□ 配線表に記録"]], { x: 9.0, y: 3.0, w: 3.73, colW: [3.73], size: 12, rowH: 0.42, hdrFill: "accent3" });',
    'D.table(s, [["配線チェック"], ["□ PSU1→PDU-A、PSU2→PDU-B"], ["□ 2本のNICは別々のスイッチ"], ["□ BMCは管理SWへ"], ["□ ケーブル両端にラベル"], ["□ 配線表に記録"], ["□ リンクLEDの点灯を確認"]], { x: 9.3, y: 1.9, w: 3.43, colW: [3.43], size: 13, rowH: 0.55, hdrFill: "accent3" });\n  await D.callout(s, "ラベル例：\\n**web01 ens1f0 ⇔ SW1 Gi1/0/11**", { x: 9.3, y: 5.9, w: 3.43, h: 0.95, kind: "tip", size: 12 });')
# slide 33
rep('], { x: 0.6, y: 1.85, w: 12.13, colW: [0.55, 1.6, 3.4, 4.88, 1.7], size: 13, rowH: 0.48 });','], { x: 0.6, y: 1.85, w: 12.13, colW: [0.55, 1.6, 3.4, 4.88, 1.7], size: 13, rowH: 0.42 });')
rep('{ x: 0.6, y: 6.25, w: 12.13, h: 0.6, kind: "warn", size: 13 });','{ x: 0.6, y: 6.25, w: 12.13, h: 0.6, kind: "warn", size: 13 });')
# slide 34
rep('], { x: 0.6, y: 1.85, w: 12.13, h: 1.65, size: 13, gap: 0.3, titleH: 0.4 });','], { x: 0.6, y: 1.85, w: 12.13, h: 1.5, size: 13, gap: 0.3, titleH: 0.4 });')
rep('["Webが見えない", "httpd停止、FW未許可、SELinux、待ち受けなし", "systemctl status httpd、firewall-cmd --list-all、ausearch -m avc"],','["Webが見えない", "httpd停止、FW未許可、SELinux", "systemctl status、firewall-cmd --list-all"],')
rep('["再起動したら設定が消えた", "--permanent 忘れ、enable 忘れ、fstab 未記載", "firewall-cmd --list-all --permanent、systemctl is-enabled"],','["再起動したら設定が消えた", "--permanent・enable 忘れ、fstab 未記載", "systemctl is-enabled、cat /etc/fstab"],')
rep('["起動しない（emergency mode）", "fstab の書き間違い", "BMCコンソールで fstab 修正 → mount -a"],','["起動しない（emergency）", "fstab の書き間違い", "BMCコンソールで fstab 修正 → mount -a"],')
rep('], { x: 0.6, y: 3.7, w: 12.13, colW: [2.8, 4.1, 5.23], size: 12, rowH: 0.45, boldFirst: true });','], { x: 0.6, y: 3.55, w: 12.13, colW: [2.8, 4.2, 5.13], size: 13, rowH: 0.43, boldFirst: true });')
open(p,'w').write(s); print('ok')
