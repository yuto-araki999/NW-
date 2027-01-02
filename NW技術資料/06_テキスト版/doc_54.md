# 資料54 サーバとOS側のネットワーク

経路と複数NIC・チーミング・OSのFW・ADとDNS・名前解決・性能・確認コマンド・サーバ担当との分担

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 15枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: 「pingは通るのにアプリがだめ」の原因の多くは、サーバのOSの中にある。NW担当も最低限を見られるように

- **GWは1つだけ**: 複数NICのサーバは、デフォルトGWを1つにし、残りは静的経路
- **束ね方を相手と合わせる**: 方式の不一致は、半分だけ失敗する分かりにくい障害になる
- **OSのFWも通り道**: NWのFWで許可しても、OSで拒否されれば届かない
- **ADはDNSで動く**: PCとサーバのDNS参照先を間違えると、ログインできない
- **接続数にも上限**: 送信元ポートの枯渇は、帯域に余裕があっても起きる
- **コマンドの対応表を持つ**: WindowsとLinuxで同じことを確認できるように

## スライド3: 通信がOSの中を通る道

**要旨**: どこで止まるかを知っていれば、サーバ担当に「何を見てほしいか」を具体的に頼める

【流れ図】
1. **1 物理NIC**: リンク、速度、エラー
2. **2 チーム / bond**: 束ね方、使用中のNIC
3. **3 VLAN / IP**: タグ、アドレス、マスク
4. **4 経路表**: どのNICから出るか (強調)
5. **5 OSのFW**: 許可の規則、プロファイル (強調)
6. **6 待ち受け**: ポート、IPの範囲
7. **7 アプリ**: 応答、証明書、認証

| 層 | NW機器での見え方 | OSで見るもの |
| --- | --- | --- |
| 物理 | リンクup、CRCなし | NICのドライバ、オフロード、速度 |
| L2 | MACが学習されている | チームの状態、VLANのタグ |
| L3 | ARPが解決している | IP、マスク、GW、経路の優先度 |
| L4 | SYNが届き、応答がない / RSTが返る | **応答なし = FW**、**RST = 待ち受けなし** が多い |
| L7 | 通信は成立、アプリがエラー | アプリのログ、証明書、認証 |

- **見分け方の基本**: パケットをサーバの直前で取り、SYNに対する反応を見る。これで「NWか、OSか、アプリか」が決まる
- **仮想サーバは1段増える**: 物理NICと仮想サーバの間に、仮想スイッチとその設定がある

**※ 用語**: オフロード = 計算や分割を、NICに代わりにさせること / CRC / FCS = 壊れていないかを確かめる検査の値

## スライド4: 複数NICと経路: デフォルトGWは1つ

**要旨**: 業務・管理・バックアップでNICを分けたサーバに、GWを2つ設定すると不安定になる

【構成図】
- 箱: サーバ、業務LAN GWはここだけ、管理LAN 静的経路、バックアップ 静的経路
- 線: サーバ — 業務LAN GWはここだけ
- 線: サーバ — 管理LAN 静的経路
- 線: サーバ — バックアップ 静的経路

```text
! Windows (管理者のPowerShell)
New-NetRoute -InterfaceAlias "BACKUP"
  -DestinationPrefix 10.60.0.0/16
  -NextHop 10.50.0.1
Get-NetRoute -AddressFamily IPv4
!
! Linux (NetworkManager)
nmcli con mod BACKUP
  +ipv4.routes "10.60.0.0/16 10.50.0.1"
  ipv4.never-default yes
nmcli con up BACKUP
ip route get 10.60.1.10
```

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| 時々つながらない | GWが2つあり、メトリックで切り替わる | 片方のGWを消し、静的経路へ |
| 行きと戻りの経路が違い、FWで切れる | 別NICから応答している | 経路を整理。Linuxは送信元別の経路表も使える |
| Linuxで応答しない | rp_filter (戻り経路の検査) が破棄 | 経路を直す。緩和 (2) は理由を記録 |
| AD・DNSに管理用IPが載る | 全NICがDNSに登録される | 管理・バックアップNICのDNS登録を無効に |

**※ 用語**: メトリック = 経路の遠さを表す数

## スライド5: チーミングとbonding: 方式の対応を合わせる

**要旨**: サーバとスイッチの両方で決まる。片方だけ束ねると、通信が半分消える

| OS・方式 | スイッチ側 | 分散 | 使いどころ |
| --- | --- | --- | --- |
| Linux mode 1 (active-backup) | **束ねない** | なし (1本だけ使用) | 最も単純。迷ったらこれ |
| Linux mode 4 (802.3ad) | LACP active | 通信ごと | 帯域が必要なサーバ |
| Windows LBFO | 方式による | 方式による | 物理サーバの用途のみ |
| **Windows SET** (Hyper-V) | **束ねない** (スイッチ非依存のみ) | 仮想サーバごと / 動的 | Hyper-Vの標準 |
| ESXi 標準スイッチ (ポートID) | 束ねない | 仮想サーバごと | 既定。単純で確実 |
| ESXi 分散スイッチ (LACP) | LACP active | 通信ごと | 帯域が必要な場合 |
| iSCSI / NVMe/TCP | 束ねない | マルチパスで分散 | ストレージは束ねない |

- **LBFOとHyper-V**: Windows Server 2022以降、LBFOのチームをHyper-Vの仮想スイッチに接続する構成は使えない。SETへ移す
- **SETはLACP不可**: スイッチ側にLACPが残っていると通信できない。移行時は両側を同時に変える

- **どちらでも別の筐体へ**: 2本を同じスイッチにつなぐと、そのスイッチの更新で止まる
- **1本の上限**: 束ねても、1つの通信は1本分の速度。バックアップが速くならない理由

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド6: 設定例: Linuxのbond + VLAN、WindowsのSET

**要旨**: スイッチ側の設定とセットで残す。片方だけの手順書は事故のもと

**Linux (字下げは前の行の続き)**

```text
# LACP bond
nmcli con add type bond con-name bond0
  ifname bond0 bond.options
  "mode=802.3ad,miimon=100,lacp_rate=fast,
  xmit_hash_policy=layer3+4"
nmcli con add type ethernet
  ifname ens1f0 master bond0
nmcli con add type ethernet
  ifname ens2f0 master bond0
# VLAN 130 (タグ付き)
nmcli con add type vlan con-name v130
  ifname bond0.130 dev bond0 id 130
  ipv4.method manual
  ipv4.addresses 10.20.130.20/24
  ipv4.gateway 10.20.130.1
cat /proc/net/bonding/bond0
```

**Windows (Hyper-V)**

```text
# SETの仮想スイッチ
New-VMSwitch -Name "SET01"
  -NetAdapterName "NIC1","NIC2"
  -EnableEmbeddedTeaming $true
  -AllowManagementOS $true
# 管理用の仮想NICにVLANを付ける
Set-VMNetworkAdapterVlan
  -ManagementOS -VMNetworkAdapterName
  "SET01" -Access -VlanId 130
# 確認
Get-VMSwitchTeam
Get-NetAdapter
Get-NetAdapterStatistics
```

- **スイッチ側 (LACP)**: channel-group … mode active + トランク。edge trunk / portfast trunk を付ける

- **スイッチ側 (SET)**: 各ポートを独立したトランクに。同じ許可VLAN。Port-channelにしない

**※ 用語**: EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド7: OSのファイアウォール: NWのFWとの役割分担

**要旨**: 横移動を止める最後の壁。止めるのではなく、管理して使う

| 観点 | NWのFW | OSのFW |
| --- | --- | --- |
| 守る範囲 | セグメント間 | **同じセグメント内も** |
| 規則の単位 | IP、アプリ、利用者 | プログラム、サービス、IP |
| 管理者 | NW・セキュリティ担当 | サーバ担当 (GPO、構成管理) |
| 見えない通信 | 同じVLAN内 | — |

```text
# Windows
Get-NetConnectionProfile
Get-NetFirewallProfile
New-NetFirewallRule -DisplayName "APP8443"
  -Direction Inbound -Protocol TCP
  -LocalPort 8443
  -RemoteAddress 10.20.0.0/16
  -Action Allow
# Linux (firewalld)
firewall-cmd --permanent --add-rich-rule=
  'rule family=ipv4 source
  address=10.20.0.0/16
  port port=8443 protocol=tcp accept'
firewall-cmd --reload
```

- **Windowsのプロファイル**: ドメイン / プライベート / パブリックの3つ。ドメインコントローラに届かないと「パブリック」になり、急に接続を拒否し始める
- **pingだけで判断しない**: Windowsは既定でpingに応答しない設定が多い。ポートへの接続で確認する

- **「切り分けのため無効」を残さない**: 一時的に止めたら、時刻と担当を記録し、必ず戻す。止める代わりに破棄ログを有効にする
- **複数の仕組み**: Linuxはfirewalld、nftables、コンテナの規則が重なる。nft list ruleset で全体を見る

## スライド8: Active DirectoryとDNS: 参照先を間違えない

**要旨**: ADはDNSのSRVレコードで相手を探す。DNSの設定ミスは、ログイン・印刷・共有のすべてに影響する

**PC・サーバ → DCで必要な通信**

| 用途 | ポート |
| --- | --- |
| DNS | TCP/UDP 53 |
| Kerberos (認証) | TCP/UDP 88、464 |
| 時刻同期 | UDP 123 |
| RPC | TCP 135 + **49152〜65535** |
| LDAP / LDAPS | TCP/UDP 389 / TCP 636 |
| グローバルカタログ | TCP 3268 / 3269 |
| SMB (ポリシー配布) | TCP 445 |

- **DNSはDCだけを指定**: 予備として公開DNS (8.8.8.8など) を書くと、時々社内の名前が引けなくなる。DCを2台書く
- **社外の名前**: DCのDNSから、転送先 (社内のリゾルバやISP) へ問い合わせる
- **時刻は5分以内**: ずれるとKerberosが失敗する。DCの時刻の元を必ず確認
- **RPCの範囲**: FWをまたぐ場合、49152〜65535を開けるか、DC側で範囲を固定する

```text
nslookup -type=SRV _ldap._tcp.dc._msdcs.corp.example.jp
nltest /dsgetdc:corp.example.jp
nltest /dsgetsite
w32tm /query /status
Test-NetConnection dc01 -Port 389
dcdiag /test:dns          # DC上で
```

- **確認の順番**: ①DNSの参照先 ②SRVが引けるか ③DCの各ポート ④時刻 ⑤サイト
- **症状の例**: ログインに数分、「ドメインに接続できません」、共有だけ使えない

## スライド9: ADのサイト: 拠点のPCを近いDCへ向ける

**要旨**: NW担当がサブネットを追加したら、ADへの登録も必要。忘れると遠くのDCで認証する

【構成図】
- 箱: 本社DC ×2、WAN、大阪DC、本社PC 10.20.0.0/16、大阪PC 10.40.0.0/16、未登録 10.41.0.0/16
- 線: 本社DC ×2 — WAN
- 線: WAN — 大阪DC
- 線: 本社PC 10.20.0.0/16 → 本社DC ×2
- 線: 大阪PC 10.40.0.0/16 → 大阪DC
- 線: 未登録 10.41.0.0/16 → 本社DC ×2

- **仕組み**: PCは自分のIPから所属サイトを教わり、同じサイトのDCを使う。サブネットが登録されていないと、どのDCになるか分からない
- **影響**: ログインの遅さ、WANの帯域消費、遠隔DCの負荷
- **作業の決まり**: IP割当台帳にサブネットを追加するとき、「ADサイト登録」の欄を必須にする

| 拠点の規模 | DCの配置 | 理由 |
| --- | --- | --- |
| 50人未満、回線が安定 | 置かない | 認証の通信は小さい。回線の冗長を優先 |
| 50〜300人 | 置くか、読み取り専用DC | 回線断のときもログインと名前解決が必要か |
| 300人以上、工場 | 2台 | 停止時の影響が大きい |
| クラウド中心 | クラウドID + 本社DC | 端末管理がクラウドなら依存が減る |

## スライド10: 名前解決の順番: nslookupは成功、アプリは失敗

**要旨**: nslookupやdigは、OSの本当の手順を通らない。OSと同じ道で確かめる

【流れ図】
1. **1 hosts**: 手で書いた古い値が残りやすい (強調)
2. **2 キャッシュ**: TTLが切れるまで古い値
3. **3 DNS**: 接続ごとのサーバと接尾辞
4. **4 その他**: mDNS、LLMNR

| 確認したいこと | Windows | Linux |
| --- | --- | --- |
| OSと同じ手順で引く | Resolve-DnsName sv01 | getent hosts sv01 |
| DNSだけに聞く | nslookup sv01 10.254.0.53 | dig @10.254.0.53 sv01 |
| 今の参照先 | Get-DnsClientServerAddress | resolvectl status |
| キャッシュの表示 | ipconfig /displaydns | resolvectl statistics |
| キャッシュの消去 | ipconfig /flushdns | resolvectl flush-caches |
| hosts | C:\Windows\System32\drivers\etc\hosts | /etc/hosts |

- **サーバ移行の前日**: 旧IPのTTLを300秒などに短くし、hostsに書かれていないかを全サーバで検索する
- **LLMNRとNetBIOSは止める**: 名前の詐称による認証情報の盗難に使われる。GPOで無効化

- **IPv6が先に使われる**: AAAAがあるとIPv6を先に試す。経路がないと、数秒待ってからIPv4になる
- **ブラウザ独自のDNS**: 暗号化DNS (DoH) を使うと、社内の名前が引けないことがある

**※ 用語**: TTL = ルータを通るたびに1減る数。0で捨てられる

## スライド11: 性能: 帯域が余っているのに遅い理由

**要旨**: 待ち時間、窓の大きさ、接続数。計算で当たりを付ける

| 計算 | 式 | 結果 |
| --- | --- | --- |
| 必要な受信窓 (1Gbps、往復30ms) | 1,000M × 0.03 ÷ 8 | **3.75MB** |
| 窓が64KBのままだと | 64KB × 8 ÷ 0.03秒 | 約17Mbpsで頭打ち |
| Linuxの送信元ポート数 | 60,999 − 32,768 + 1 | 28,232個 |
| 同じ宛先へ毎秒作れる接続数 | 28,232 ÷ 60秒 (TIME_WAIT) | **約470接続/秒** |
| Windowsの送信元ポート数 | 65,535 − 49,152 + 1 | 16,384個 |

| 症状 | 見るもの | 対処 |
| --- | --- | --- |
| 遠い拠点へのコピーだけ遅い | 窓の自動調整、損失 | autotuningの状態、回線の損失を直す |
| 時々「接続できない」 | 送信元ポートの枯渇 | 接続の使い回し (Keep-Alive、プール)、宛先IPの分散 |
| CPUの1コアだけ100% | RSSが無効、1本の巨大通信 | RSSの有効化、並列化 |
| 大きい通信だけ失敗 | MTUの不一致 | ping -f -l 1472、MTUをそろえる |
| 仮想サーバだけ遅い | 仮想NICの種類、オフロード | VMXNET3等、ドライバの更新 |

```text
# Windows
netsh int tcp show global
netstat -s | findstr Retrans
Get-NetAdapterRss
# Linux
ss -ti dst 10.60.1.10
ss -s
nstat -az TcpRetransSegs
ethtool -S ens1f0 | grep -i err
```

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / TIME_WAIT = 通信が終わった後、しばらく番号を空けずに待つ状態 / オフロード = 計算や分割を、NICに代わりにさせること

## スライド12: 確認コマンドの対応表

**要旨**: NW機器と同じ感覚で、OSの状態を調べるための早見表

| 見たいこと | Windows | Linux | IOS XE |
| --- | --- | --- | --- |
| IPとGW | ipconfig /all | ip addr、ip route | show ip interface brief |
| ARP / 近隣 | Get-NetNeighbor | ip neigh | show ip arp |
| 経路表 | route print、Get-NetRoute | ip route、ip rule | show ip route |
| この宛先の経路 | Find-NetRoute -RemoteIPAddress | ip route get <IP> | show ip cef <IP> |
| 待ち受け | netstat -ano、Get-NetTCPConnection | ss -lntup | show tcp brief all |
| ポートへの接続 | Test-NetConnection <IP> -Port 443 | nc -vz <IP> 443 | telnet <IP> 443 /source-int … |
| 経路の追跡 | tracert、pathping | traceroute、mtr | traceroute |
| TLSの確認 | (OpenSSLを導入) | openssl s_client -connect <名前>:443 | — |
| パケット取得 | pktmon start --capture | tcpdump -ni any host <IP> | monitor capture … |
| NICの状態 | Get-NetAdapterStatistics | ethtool <IF>、ip -s link | show interfaces |
| ログ | イベントビューア | journalctl -u NetworkManager | show logging |

> **設計**: Windowsの標準機能 pktmon は、Wiresharkを入れられない本番サーバでも使える。pktmon etl2pcap で変換し、手元のPCで開く

**※ 用語**: pcap = 取ったパケットを保存するファイルの形式

## スライド13: サーバ担当との受け渡し: 決めておく項目

**要旨**: 「言った・言わない」と、片側だけの変更をなくすための1枚

| 項目 | NW側が渡すもの | サーバ側が渡すもの |
| --- | --- | --- |
| 接続 | スイッチ名、ポート、速度 | NIC名、MAC、ラックの位置 |
| 束ね方 | LACP / 独立ポート、束の番号 | 方式 (bond mode、SETなど) |
| VLAN | タグの有無、VLAN番号 | 仮想サーバごとのVLAN |
| アドレス | 範囲、GW、DNS、予約 | 固定IP、仮想IP、クラスタ用IP |
| MTU | 区間の最大値 | ジャンボの要否 |
| 通信要件 | FWの申請書式 | 宛先・ポート・方向・開始する側 |
| 切替の動作 | スイッチ1台停止時の挙動 | クラスタの切替条件と時間 |
| 変更の連絡 | 更新・停止の予定 | 増設、移動、IPの変更 |

- **クラスタのハートビート**: GWへのpingで生死を判断する製品がある。HSRPの切替やSTPの収束より長い時間に設定してもらう
- **仮想サーバの移動**: 移動先のホストのポートにも、同じVLANが許可されている必要がある
- **切替試験は合同で**: スイッチ1台を止める試験を、サーバ担当と一緒に行う。アプリが止まらないことまで確認
- **撤去の連絡**: 使われないFWの規則やVLANが残る主な原因

**※ 用語**: 収束 = 故障の後、全部の機器の経路がそろうまでの動き / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式 / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束

## スライド14: 切り分け: pingは通るのに使えない

**要旨**: NWの試験は成功している。ここから先を、どちらの担当が何を見るか

| 症状 | パケットでの見え方 | 原因の候補 | 見る担当 |
| --- | --- | --- | --- |
| 接続が待たされて失敗 | SYNだけ。応答なし | OSのFW、NWのFW、戻り経路 | NW → サーバ |
| すぐに拒否される | RSTが返る | サービス停止、待ち受けIPが127.0.0.1 | サーバ |
| 接続後に止まる | 大きいパケットが再送 | MTU、FWのMSS | NW |
| 一部の人だけ不可 | 特定の範囲だけ応答なし | サーバの経路・マスクの誤り、規則の範囲 | サーバ + NW |
| 最初だけ遅い | DNSの待ち、IPv6の失敗 | 参照先、逆引き、AAAA | サーバ |
| 名前だとだめ、IPなら可 | DNSの応答が違う | hosts、接尾辞、キャッシュ | サーバ |
| 半分だけ失敗 | 片方のNICにだけ届く | 束ね方の不一致 | 両方 |
| ログインだけ遅い | 遠いDCへの通信 | ADサイト未登録、DNS | サーバ + NW |

> **設計**: 依頼するときは「サーバの直前でSYNが届いていることを確認した。応答が出ていないので、OSのFWと待ち受けを見てほしい」のように、確認済みの事実と頼みたいことを分けて書く

**※ 用語**: MSS = TCPが1回に運ぶデータの最大量。MTUから見出しを引いた値 / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト

## スライド15: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| NIC構成 | 用途、GWを置くNIC | 業務のみGW、他は静的経路 |
| 束ね方 | OSごとの標準 | Linux=LACP、Hyper-V=SET |
| OSのFW | 管理方法、記録 | GPO / 構成管理、破棄ログ |
| DNS | 参照先、転送先 | DC 2台のみ |
| ADサイト | サブネット追加時の登録 | 台帳に必須欄 |
| MTU | 区間ごとの値 | ストレージだけ9000 |
| 分担 | 受け渡し表、合同試験 | 年1回の切替試験 |

**参考規格・資料**

- **Microsoft**: Windowsのサービスとポートの要件
- **Microsoft**: Switch Embedded Teaming (SET)
- **Microsoft**: Hyper-VでのNICチーミングのサポート方針
- **Red Hat**: NetworkManager、bondingの設定
- **Linux kernel**: ip-sysctl、bondingの文書
- **RFC 6724 / 8305**: アドレス選択 / Happy Eyeballs

**※ 用語**: Happy Eyeballs = IPv6とIPv4を少しずらして試し、早い方を使う方法 / MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト / EtherChannel / LACP = 複数の線を、1本として束ねること / その相談の約束
