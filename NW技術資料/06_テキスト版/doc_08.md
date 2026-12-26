# 資料08 ARPとNDP

アドレス解決・タイマー・GARP・Proxy ARP・攻撃と防御・IPv6近隣探索・切り分け

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 13枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 同じセグメントの通信は、必ずアドレス解決から始まる。「経路は正しいのに届かない」の半分はここ

- **IPをMACに変換**: IPv4はARP、IPv6はNDP(ICMPv6)
- **相手は「次に渡す機器」**: 別セグメント宛ならゲートウェイのMACを調べる
- **キャッシュが古いと届かない**: 装置交換・IP移動の直後に起きる
- **GARPで知らせる**: 切替時に「このIPは私」と周囲へ通知する
- **認証がない**: なりすまし対策はDAI、IPv6はND検査で行う
- **タイマーの差に注意**: ARP 4時間とMAC 300秒の差がフラッディングを生む

## スライド3: ARPの動作: ブロードキャストで聞き、ユニキャストで答える

**要旨**: 最初の1パケットの前に必ず行われる。応答は表に覚えて再利用する

【やり取りの図: 登場者 = PC-A 10.1.1.10、L2スイッチ、GW 10.1.1.1】
1. (PC-A 10.1.1.10の中) 宛先10.2.1.20は別セグメント → GWのMACが必要
2. PC-A 10.1.1.10 → GW 10.1.1.1: ARP Request: 10.1.1.1は誰? (宛先MAC ff:ff:ff:ff:ff:ff)
3. GW 10.1.1.1 → PC-A 10.1.1.10: ARP Reply: 私です。00:11:22:33:44:01
4. (PC-A 10.1.1.10の中) ARP表に登録
5. PC-A 10.1.1.10 → GW 10.1.1.1: データ送信 (宛先MAC=GW、宛先IP=10.2.1.20)

- **Ethernetに直接載る**: EtherType 0x0806。IPヘッダがないためルータを越えない
- **受けた側も覚える**: Requestの送信元情報から、相手のIPとMACを登録する
- **聞く相手の判定**: 自分のマスクで計算。マスクが誤っていると、別セグメントの相手に直接ARPを出して失敗する
- **宛先不在**: 応答がなければ数回再送。上位には「到達不能」と返る

【パケットの図: 左から順】
- ARPの中身: [種別 1=要求 2=応答] [送信元MAC] [送信元IP] [宛先MAC 要求時は0] [宛先IP 知りたい相手]

## スライド4: 表とタイマー: 端末・ルータ・スイッチで寿命が違う

**要旨**: ARP表(IP↔MAC)とMACアドレス表(MAC↔ポート)は別物。両方がそろって届く

| 機器 | 表 | 既定の目安 (版で違う) | 確認 |
| --- | --- | --- | --- |
| Windows | ARP | 15〜45秒で再確認 (到達可能時間) | arp -a、Get-NetNeighbor |
| Linux | ARP | 15〜45秒で再確認。未使用分は後で削除 | ip neigh |
| Cisco L3 | ARP | **4時間** | show ip arp |
| スイッチ | MAC | **300秒** | show mac address-table |
| HSRP/VRRP | 仮想MAC | 装置が維持 | show standby |

【構成図】
- 箱: 端末、L2SW MAC表 300秒、L3SW ARP表 4時間
- 線: 端末 — L2SW MAC表 300秒
- 線: L2SW MAC表 300秒 — L3SW ARP表 4時間

- **差で起きる問題**: 端末が黙っているとMAC表だけ先に消える。L3SWはMACを知っているので送るが、L2SWは出口を知らず全ポートへ流す
- **対処**: arp timeout 270 でARPを先に切らし、再確認の応答でMACを学習させる
- **保守時**: 装置を交換したら clear arp、または新装置からGARPを出す

## スライド5: GARP・ARPプローブ: 切替と重複検知の仕組み

**要旨**: 聞かれていないのに知らせるARP。冗長構成の切替時間を左右する

| 種類 | 内容 | 使う場面 |
| --- | --- | --- |
| GARP (要求形式) | 送信元IP=宛先IP=自分 | IF起動、HSRP/FWの切替、VMの移動 |
| GARP (応答形式) | 聞かれずに応答を流す | 同上。端末によって受け入れが異なる |
| ARPプローブ | 送信元IP=0.0.0.0で自分のIPを聞く | DHCP取得後の**重複確認** (RFC 5227) |
| ARPアナウンス | プローブ後に使用開始を通知 | 同上 |
| RARP (転用) | 本来はIPを調べる古い方式。今は「MACはここ」の合図 | VMwareのVM移動 (スイッチのMAC表更新) |

**HSRPの切替: MACが変わらないので端末のARPは更新不要**

【流れ図】
1. **切替発生**: 新Activeが仮想IP・仮想MACを引き継ぐ
2. **GARP送信**: 数回送る
3. **スイッチ**: MAC表のポートを書き換え (強調)
4. **端末**: IPとMACの対応は不変。何もしない

- **MACが変わる冗長方式**: 実MACを使うFWなどは、ARPの更新が必要。GARPを無視する機器は、古いARPが消えるまで不通 (Cisco既定なら最大4時間)
- **確認**: 切替後に上位ルータの show ip arp で、IPに対するMACと経過時間を見る

## スライド6: Proxy ARPとローカルProxy ARP: 代わりに答える機能

**要旨**: 設定ミスを隠してしまう副作用がある。原則は無効にし、必要な場所だけ使う

【構成図】
- 箱: 端末 10.1.1.10/16、L3SW Proxy ARP、サーバ 10.1.2.20/24
- 線: 端末 10.1.1.10/16 → L3SW Proxy ARP (10.1.2.20は?)
- 線: L3SW Proxy ARP — 端末 10.1.1.10/16
- 線: L3SW Proxy ARP → サーバ 10.1.2.20/24 (代理で転送)

| 機能 | 動作 | 使う場面 | 副作用 |
| --- | --- | --- | --- |
| Proxy ARP | 別セグメント宛のARPにルータが自分のMACで応答 | NATのプール、マスク誤りの救済 | 設定誤りに気付かない。端末のARP表が膨張 |
| ローカルProxy ARP | **同じセグメント内**の相手にも応答 | プライベートVLAN、端末間遮断 | 全通信がL3SWを通る |
| ARP抑制 (EVPN) | リーフが相手のMACを代理で回答 | VXLAN | — |
| 無線のProxy ARP | APが端末の代わりに回答 | 無線の省電力、混雑緩和 | — |

- **止める設定**: no ip proxy-arp をSVIの標準設定に。止める前に、マスクが誤っている固定IP端末を洗い出す(止めた瞬間に不通になる)

## スライド7: ARPの攻撃と防御: 認証がないことを前提に守る

**要旨**: 「私がGWです」と偽の応答を送ると、同じVLANの通信を盗み見できる

【構成図】
- 箱: 端末、GW、攻撃者
- 線: 端末 — GW (本来の経路)
- 線: 攻撃者 → 端末 (偽: GWは私)
- 線: 攻撃者 → GW (偽: 端末は私)

```text
ip dhcp snooping
ip dhcp snooping vlan 120
ip arp inspection vlan 120
ip arp inspection validate src-mac ip
!
arp access-list STATIC-HOSTS
 permit ip host 10.20.120.20 mac host 0011.2233.4420
ip arp inspection filter STATIC-HOSTS vlan 120
!
interface Port-channel1
 ip dhcp snooping trust
 ip arp inspection trust
interface range Gi1/0/1 - 44
 ip arp inspection limit rate 15
```

- **DAIの判定**: DHCP Snoopingの表(IP・MAC・ポート)と照合し、合わないARPを破棄
- **固定IP端末**: 表にないので ARP ACL で登録。漏れると通信できない
- **レート制限**: 超えるとerr-disable。スキャンツールやプリンタ検索で誤作動することがある。15pps既定
- **確認**: show ip arp inspection statistics vlan 120
- **暗号化が本筋**: TLSやSSHなら、盗聴されても中身は守られる

## スライド8: NDP: IPv6ではICMPv6の5種類で行う

**要旨**: アドレス解決だけでなく、ルータの発見・自動設定・重複確認もまとめて担当する

| 種別 | 名称 | 役割 | ARPでの相当 |
| --- | --- | --- | --- |
| 133 | RS (ルータ要請) | ルータはいますか | — |
| 134 | RA (ルータ広告) | GW、プレフィックス、フラグ、MTU | DHCPの一部 |
| 135 | NS (近隣要請) | このIPのMACは? | ARP Request |
| 136 | NA (近隣広告) | 私です | ARP Reply / GARP |
| 137 | リダイレクト | もっと近い出口があります | ICMP Redirect |

- **ブロードキャストを使わない**: 要請ノードマルチキャスト ff02::1:ff + 下位24ビット 宛に送り、関係する端末だけが受け取る
- **DAD**: アドレスを使う前に自分宛のNSを出し、返事がなければ使用。重複なら使えない

**近隣キャッシュの状態**

【流れ図】
1. **INCOMPLETE**: 解決中
2. **REACHABLE**: 確認済み (約30秒)
3. **STALE**: 古い。使えるが次回確認
4. **DELAY**: 5秒様子を見る
5. **PROBE**: NSで再確認
6. **削除**: 応答なし (強調)

> **設計**: IPv6の次ホップは相手のリンクローカルアドレス(fe80::)。ICMPv6の133〜137を止めると、IPv6は同じセグメント内でも通信できない

## スライド9: IPv6の保護と大きなサブネットの問題

**要旨**: /64は約1,844京個。存在しない宛先を次々に送られるだけで近隣表があふれる

| 脅威 | 内容 | 対策 |
| --- | --- | --- |
| 不正なRA | 偽のGWを配る。誤接続のルータでも起きる | **RA Guard** (端末ポート全て) |
| NA詐称 | ARP詐称と同じ | IPv6 Snooping、ND検査 |
| 不正なDHCPv6 | 偽のDNSを配る | DHCPv6 Guard |
| 近隣表の枯渇 | /64全体へのスキャン | 機器間は/127、ND表の上限と未解決の制限、境界で遮断 |
| 拡張ヘッダでの回避 | RA Guardを分割で通り抜ける | RFC 6980対応、unknownを破棄 |
| IPv6を使っていない網 | 端末は既定で有効。偽RAで乗っ取り | RA Guardを入れ、IPv6をFWで拒否 |

```text
ipv6 nd raguard policy HOST
 device-role host
ipv6 dhcp guard policy HOST
 device-role client
!
device-tracking policy HOST
 security-level guard
!
interface range Gi1/0/1 - 44
 ipv6 nd raguard attach-policy HOST
 ipv6 dhcp guard attach-policy HOST
 device-tracking attach-policy HOST
# show device-tracking database
```

## スライド10: 大規模VLAN・無線・移行での設計

**要旨**: ARPはブロードキャスト。端末が増えると、全端末のCPUと無線の時間を消費する

| 場面 | 起きること | 設計 |
| --- | --- | --- |
| 大きいVLAN (/22超) | ARPの総量が増え、L3SWのCPUとARP表を圧迫 | /23以下、またはARP抑制のある方式(EVPN、無線) |
| 無線LAN | 低速で全端末に届くため電波を占有 | APのProxy ARP、ブロードキャスト抑制 |
| 停電復旧 | 全端末が一斉にARP・DHCP | CoPPの上限に余裕、段階復電 |
| GWの装置更改 | 旧装置のMACが残る | 仮想MACを維持、またはGARP+上位のclear arp |
| IPの付け替え | 旧サーバのMACが残る | 新サーバからGARP、上位のARPを消去 |
| ARP表の上限 | 機種の上限超過で一部の端末が不通 | 端末数×(v4+v6)で見積もり、70%以下 |

- **IPv6は1台が複数のアドレス**: リンクローカル、固定、一時アドレスで3〜5個。近隣表の必要数はIPv4の3〜5倍で見積もる

## スライド11: 調査コマンドと重複IPの追い方

**要旨**: 「IP → MAC → ポート」の順でたどれば、端末の物理的な場所が分かる

【流れ図】
1. **1 GWでARP**: show ip arp 10.20.120.57
2. **2 MACの出口**: show mac address-table address … (強調)
3. **3 次のSWへ**: トランクなら隣のスイッチで同じ確認
4. **4 ポート特定**: アクセスポートに到達
5. **5 端末特定**: 説明文、LLDP、802.1Xの利用者

```text
> arp -a   /  > arp -d *
$ ip neigh show  / $ sudo ip neigh flush dev eth0
$ sudo arping -D -I eth0 10.1.1.20   # 重複確認
# show ip arp | include 10.20.120.57
# show ip arp inspection log
# show logging | include DUPADDR
```

| 重複IPの兆候 | 確認 |
| --- | --- |
| 接続が時々切れる、別の画面が出る | ARPのMACが入れ替わる |
| %IP-4-DUPADDR | ログに相手のMACが出る |
| Windowsの「IPアドレスの競合」 | イベントログにMAC |
| pingのTTLが時々変わる | OSが違う2台が応答 |

> **設計**: MACの先頭24ビットでメーカーが分かる(OUI)。2桁目が 2・6・A・E なら端末が作った仮のMAC(ランダム化や仮想マシン)なので、メーカーからは追えない

## スライド12: 切り分け: 解決できない・古い・大量に出る

**要旨**: 症状を「表に何が入っているか」に置き換える

| ARP表の状態 | 意味 | 次に調べること |
| --- | --- | --- |
| Incomplete | 聞いたが返事がない | 相手の電源、VLAN、STP、相手のOS |
| 正しいIPに違うMAC | 古い、または重複・詐称 | clear arp、重複IPの調査 |
| エントリなし | 聞いてもいない | 経路が別のIFを向いている、マスク誤り |
| 正しいが不通 | ARPは正常 | MAC表の出口、ACL、相手のFW |
| 同じMACに多数のIP | Proxy ARP、NAT装置、詐称 | どの機器のMACかを確認 |

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| 装置交換後、一部の端末だけ不通 | 古いARP | 上位・下位の両方で消去 |
| L3SWのCPUが高い | ARPの大量発生 | CPU宛キャプチャで送信元を特定、ポート停止 |
| 片方向だけフラッディング | タイマー差、非対称経路 | arp timeout短縮、経路の対称化 |
| 固定IPの端末だけ不通 | DAIの登録漏れ | ARP ACL |
| IPv6だけ不通 | ICMPv6の遮断、RAなし | 133〜137の許可 |

## スライド13: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| タイマー | ARP・MACの値 | ARP 270秒 / MAC 300秒 |
| Proxy ARP | 有効にするIF | 既定で無効 |
| 防御 | DAI、RA Guard等の範囲 | アクセス全ポート |
| 固定IP | ARP ACLの台帳 | 複合機、制御機器 |
| 容量 | ARP/ND表の見積 | 端末×(1+4) |
| 切替 | GARPの有無、上位の更新 | FW切替後3秒以内 |
| 機器間リンク | プレフィックス | /31、/127 |

**参考規格・資料**

- **RFC 826**: ARP
- **RFC 5227**: アドレス重複の検出
- **RFC 4861 / 4862**: 近隣探索 / 自動設定
- **RFC 6105 / 6980**: RA Guard / 分割の禁止
- **RFC 6164**: IPv6の/127
- **Cisco**: First Hop Security設定ガイド
