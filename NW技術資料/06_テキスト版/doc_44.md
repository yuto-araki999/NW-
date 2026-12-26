# 資料44 トンネリングとGRE

トンネルの原理・方式比較・GRE設定・MTU・再帰ルーティング・Keepalive・IPsec併用

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 11枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: トンネルは「包んで運ぶ」技術。下位網の到達性・MTU・再帰経路の3点を押さえれば安定する

- **2つの網を意識する**: アンダーレイ(下位)とオーバーレイ(包まれた側)を分けて設計
- **GREは何でも運べる**: マルチキャストやOSPFも通る。ただし暗号化はしない
- **ヘッダは24バイト**: IPv4上のGREでIP MTU 1476。IPsec併用なら1400に設定
- **再帰に注意**: 宛先への経路がトンネル経由になると、自分で自分を落とす
- **生死は自力で分からない**: Keepalive、BFD、動的経路で検知する
- **暗号化は別に付ける**: IPsecトンネル保護を標準にする

## スライド3: トンネルの原理: 荷物をもう一度封筒に入れる

**要旨**: 途中のルータは外側の宛先だけを見る。中身のアドレスは網に見えない

【構成図】
- 箱: 拠点LAN 10.20.0.0/16、R1 203.0.113.2、インターネット、R2 198.51.100.2、DC 10.1/16
- 線: 拠点LAN 10.20.0.0/16 — R1 203.0.113.2
- 線: R1 203.0.113.2 — インターネット
- 線: インターネット — R2 198.51.100.2
- 線: R2 198.51.100.2 — DC 10.1/16

【パケットの図: 左から順】
- LAN内: [内側IP 10.20.1.5→10.1.1.10] [データ]
- トンネル区間: [外側IP 203.0.113.2→198.51.100.2  (20B)] [GRE 4B] [内側IP 10.20.1.5→10.1.1.10] [データ]

- **アンダーレイ**: 外側IPで届ける網。インターネットやIP-VPN。ここが切れると全部切れる
- **オーバーレイ**: トンネルIFとその上の経路。拠点側からは直結に見える

- **得られること**: 途中の網に経路を教えずに済む、対応しない通信(マルチキャスト、IPv6)を運べる、論理的に直結にできる

## スライド4: トンネル方式の比較: 何を運び、何を守るかで選ぶ

**要旨**: GRE・IPsec・VXLAN・IPIPは役割が違う。重ねて使うことも多い

| 方式 | 運ぶもの | 識別子 | 追加サイズ(IPv4) | 暗号化 | 主な用途 |
| --- | --- | --- | --- | --- | --- |
| IPIP | IPv4のみ | なし | 20B | なし | 単純な中継 |
| **GRE** | L3ほぼ全て(マルチキャスト可) | key(任意) | 24B(key付き28B) | なし | 拠点間、DMVPNの土台 |
| mGRE | 同上、1対多 | key | 同上 | なし | DMVPN |
| IPsec トンネルモード | IPユニキャスト | SPI | 約50〜80B | **あり** | 標準の拠点間VPN |
| IPsec VTI | IPユニキャスト・マルチキャスト | SPI | 同上 | **あり** | GREなしで動的経路を使う |
| VXLAN | L2フレーム | VNI 24bit | 50B | なし | DC、キャンパスのファブリック |
| L2TPv3 / EoMPLS | L2フレーム | セッションID / ラベル | 可変 | なし | L2延伸 |
| WireGuard | IP | 公開鍵 | 60B | **あり** | サーバ間、遠隔接続 |
| 6in4 / 6rd | IPv6 over IPv4 | なし | 20B | なし | IPv6移行 |

> **設計**: Cisco同士の拠点間で動的ルーティングを使うなら、1対1はIPsec VTI、1対多はDMVPN(mGRE+IPsec)が第一候補。素のGREは閉域網の中か、検証・移行用途に限る

## スライド5: GREの基本設定と確認

**要旨**: トンネルIFは「送信元・宛先・IPアドレス」の3点で動く

```text
! R1
interface Loopback10
 ip address 192.0.2.1 255.255.255.255
!
interface Tunnel0
 description to DC-R2
 bandwidth 100000
 ip address 172.16.0.1 255.255.255.252
 ip mtu 1400
 ip tcp adjust-mss 1360
 keepalive 10 3
 tunnel source GigabitEthernet0/0/0
 tunnel destination 198.51.100.2
 tunnel mode gre ip
 tunnel key 100
!
! 下位網: 相手の外側IPへの経路を固定
ip route 198.51.100.2 255.255.255.255 203.0.113.1
!
router ospf 1
 network 172.16.0.0 0.0.0.3 area 0
```

- **tunnel source**: IF指定が基本。冗長構成ではLoopbackを使い、どの物理IFからでも出られるようにする
- **key**: 同じ送信元・宛先で複数トンネルを区別する番号。両端一致。セキュリティ機能ではない
- **bandwidth**: OSPFのコストとQoSの計算に使われる。既定は非常に小さい値なので必ず設定
- **GREの番号**: IPプロトコル47。FWで許可が必要。NAPTは越えられない(ポートがないため)
- **確認**: # show interfaces Tunnel0 # show ip interface brief # ping 172.16.0.2 source Tunnel0

## スライド6: MTU設計: 分割を起こさない値を両端にそろえる

**要旨**: トンネル越しで「小さい通信は通るが大きい通信が止まる」を防ぐ

| 構成 | 計算 | IP MTU | MSS |
| --- | --- | --- | --- |
| GRE | 1500 − 24 | 1476 | 1436 |
| GRE + key | 1500 − 28 | 1472 | 1432 |
| GRE + IPsec (トランスポート、AES-GCM) | 1500 − 約60 | **1400** (丸め) | **1360** |
| GRE + IPsec、PPPoE上 | 1492 − 約60 | 1400 | 1360 |
| MAP-E等のIPv6カプセル上 | 1460 − 約60 | 1360〜1380 | 1320〜1340 |
| 内側がIPv6 | IP MTU −40 −20 | 1400 | 1340 |

- **ip mtu**: トンネルIFで運ぶIPパケットの上限。超えると分割、またはDF付きなら破棄してICMPを返す
- **adjust-mss**: TCPの接続確立時にMSSを書き換え、最初から大きなデータを作らせない。UDPには効かない
- **PMTUD**: tunnel path-mtu-discovery で外側にDFを写し、実際の経路に合わせて調整

【流れ図】
1. **1 測る**: ping … size X df-bit で最大を探す
2. **2 決める**: 最小値から40引いてMSS
3. **3 両端に設定**: ip mtu / adjust-mss
4. **4 試験**: 大容量コピー、HTTPS、UDP大

> **設計**: 分割(フラグメント)は動作しても、復元側のCPU負荷と損失時の再送を増やす。暗号化後の分割は特に性能が落ちるため、「暗号化の前に小さくする」ことを徹底する

## スライド7: 再帰ルーティング: トンネルが自分自身を落とす

**要旨**: 相手の外側IPへの経路がトンネル経由で学習されると、上がったり落ちたりを繰り返す

【流れ図】
1. **トンネルUP**: OSPF/BGPが経路を学習
2. **相手のIPも学習**: 198.51.100.2 がTunnel0経由に (強調)
3. **行き先が自分**: 包んだ荷物をまた包もうとする (強調)
4. **停止**: %TUN-5-RECURDOWN
5. **経路消失**: 元の経路に戻り、またUP

| 対策 | 方法 | 評価 |
| --- | --- | --- |
| 相手への固定経路 | /32の静的経路を物理側に置く | 最も簡単で確実 |
| 広告しない | 外側IPの範囲をトンネル上の経路制御に載せない | **基本方針**。prefix-listで明示 |
| VRFで分ける (FVRF) | 外側をインターネット用VRFに入れる | **最も堅い**。デフォルト経路も分離できる |
| AD値・コスト | トンネル経由を不利にする | 漏れが起きやすい |

```text
! FVRF (外側だけ別VRF)
vrf definition INET
 address-family ipv4
interface Gi0/0/0
 vrf forwarding INET
 ip address 203.0.113.2 255.255.255.0
ip route vrf INET 0.0.0.0 0.0.0.0
  203.0.113.1
interface Tunnel0
 tunnel vrf INET
 tunnel source Gi0/0/0
```

## スライド8: 死活監視と冗長化: トンネルは「宛先への経路があるだけ」で上がる

**要旨**: 相手の装置が止まっていても、IFはUPのままになる

| 検知方法 | 動作 | 注意 |
| --- | --- | --- |
| GRE Keepalive | 自分宛の返送パケットを包んで送る | IPsecトンネル保護とは併用不可の場合がある。NAT越え不可 |
| 動的ルーティングのHello | 隣接断で経路を消す | 既定では遅い(40秒)。タイマー短縮 |
| BFD | 1秒級で検知 | 対応機種・版数を確認 |
| IP SLA + track | トンネル先へping | 静的経路で運用する場合 |
| IKE DPD | IPsecの相手の生死 | IPsec併用時の標準 |

【構成図】
- 箱: 拠点 R1、回線A、回線B、DC-R1、DC-R2
- 線: 拠点 R1 — 回線A (Tu1 主)
- 線: 回線A — DC-R1
- 線: 拠点 R1 — 回線B (Tu2 副)
- 線: 回線B — DC-R2

- **主副の決め方**: OSPFならTu1のcostを10、Tu2を100。両方向で同じ値
- **装置冗長**: 拠点1本でもDC側は2台で受ける。DC内はiBGP/OSPFで連携

- **回線冗長**: Tu1とTu2の送信元を別の物理回線にし、外側の経路も回線ごとに固定する。固定しないと2本とも同じ回線を通る
- **等コスト**: 両方を使うなら状態を持つFWを挟まないか、同期できること

## スライド9: IPsecによる保護: GREを暗号化する2つの方法

**要旨**: GREは盗聴・改ざん・なりすましに無防備。インターネット越しでは必ず暗号化する

```text
crypto ikev2 proposal PROP
 encryption aes-gcm-256
 prf sha384
 group 20
crypto ikev2 policy POL
 proposal PROP
crypto ikev2 keyring KR
 peer DC
  address 198.51.100.2
  pre-shared-key <長い共有鍵>
crypto ikev2 profile IKE-PROF
 match identity remote address 198.51.100.2
 authentication remote pre-share
 authentication local pre-share
 keyring local KR
crypto ipsec transform-set TS esp-gcm 256
 mode transport
crypto ipsec profile IPSEC-PROF
 set transform-set TS
 set ikev2-profile IKE-PROF
interface Tunnel0
 tunnel protection ipsec profile IPSEC-PROF
```

| 方式 | 構成 | 向く場面 |
| --- | --- | --- |
| **GRE + トンネル保護** | GREを丸ごと暗号化。transportモード | マルチキャスト、IPv6混在、DMVPN |
| **SVTI** | tunnel mode ipsec ipv4。GREなし | 1対1のIP通信。ヘッダが小さい |
| crypto map | ACLで対象を指定 | 旧方式。新規では使わない |

> **補足**: 両端の一致が必要なもの: IKEv2の暗号・グループ、共有鍵または証明書、IPsecの方式、トンネルキー、MTU。詳細は「VPN」「暗号化」の資料を参照

## スライド10: 切り分け: 外側 → トンネル → 内側の順

**要旨**: トンネル障害の大半は、外側の到達性・フィルタ・MTUのどれか

【流れ図】
1. **1 外側の疎通**: 相手の外側IPへping (vrf指定)
2. **2 プロトコル許可**: GRE=47、ESP=50、UDP500/4500
3. **3 IF状態**: show interfaces Tunnel0
4. **4 暗号化**: show crypto ikev2 sa / ipsec sa
5. **5 内側の疎通**: トンネルIP → LAN間
6. **6 大きさ**: df-bit付きping

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| IFがdown/down | 宛先への経路なし、送信元IFがdown | 外側の経路、IF |
| up/downを繰り返す | 再帰ルーティング、Keepalive不通 | 外側経路の固定、Keepalive見直し |
| UPだがping不可 | 相手側未設定、key不一致、FW | 両端の設定比較 |
| pingは可、業務は不可 | MTU/MSS | 1400/1360 |
| OSPFがExStartで停止 | 両端のMTU不一致 | ip mtuをそろえる |
| 片方向だけ増える | show interfaces のin/out片方が0 | 途中のフィルタ、非対称 |

## スライド11: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 用途 | 運ぶ通信、暗号化の要否 | 拠点間、OSPF、暗号化あり |
| 方式 | GRE/VTI/DMVPN/VXLAN | 1対1=VTI、多拠点=DMVPN |
| アドレス | 外側、トンネルの範囲 | 172.16.0.0/24 を/30で |
| 外側の経路 | 固定、またはFVRF | FVRFを標準 |
| MTU | ip mtu / MSS | 1400 / 1360 |
| 検知 | DPD、BFD、Hello | DPD 10秒、BFD 1秒×3 |
| FW許可 | プロトコル番号 | 47 / 50 / UDP500・4500 |

**参考規格・資料**

- **RFC 2784 / 2890**: GRE / keyと順序番号
- **RFC 7348**: VXLAN
- **RFC 4459**: トンネルのMTU問題
- **Cisco**: Interface and Hardware: Tunnel設定ガイド
- **Cisco**: GREとIPsecのMTU・分割の解説
