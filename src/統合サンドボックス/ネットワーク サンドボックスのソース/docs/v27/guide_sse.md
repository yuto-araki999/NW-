## SASE：Cisco Secure Access（お題 242・243）で使う画面とコマンド

SSE（Secure Access のデータセンター）はクラウドのサービスなので、コンソールはありません。SSE をクリックすると、右に「Secure Access のダッシュボード」の画面が出ます（実際のダッシュボードを簡単にした画面です。項目の名前は実機に合わせていますが、並びや見た目はちがいます）。拠点のルーター（IOS）からは IKEv2 の IPsec トンネルを張り、PBR で LAN の通信をトンネルに通します。

ダッシュボードの画面（SSE）：

| タブ | できること |
| --- | --- |
| 概要 | 組織 ID・データセンター（地域と IP）・DNS のリゾルバー・インターネットへの出口・トンネル グループの状態 |
| Network Tunnel Groups | トンネル グループの追加（名前・パスフレーズ・ルーティングの IP 範囲）・保存・削除。トンネル ID（名前@組織 ID-sse.cisco.com）・データセンターの IP・状態（接続済み／未接続）・つないでいる機器。トンネル ID が合わない接続も出る |
| Internet Access のルール | ルールの追加（Block／Allow、宛先＝カテゴリ・宛先リスト・IP とポート・すべて）・上へ／下へ・止める・削除。上から順に、最初に当たったルール。いちばん下は既定のルール |
| 宛先リスト | Blocked Destinations にドメインを足す・外す |
| Activity Search | DNS の問い合わせとブロック ページの記録（Blocked／Allowed・ドメインとカテゴリ・ID・送信元・ルール） |

ブロックのときに DNS が返すアドレス：宛先リスト 146.112.61.104、コンテンツ カテゴリ 146.112.61.106（Cisco の文書の値）。ルールが当たるのは、トンネル グループの IP 範囲からトンネルを通ってきた通信だけです。

拠点のルーター（IOS）の設定：

| コマンド | すること |
| --- | --- |
| crypto ikev2 proposal sse-prop → encryption aes-gcm-256・prf sha256・group 19 20 | IKE の暗号（GCM のときは integrity を書かず prf） |
| crypto ikev2 policy sse → match address local WAN の IP・proposal sse-prop | proposal を使う条件 |
| crypto ikev2 keyring sse-kr → peer sse → address DC の IP・pre-shared-key パスフレーズ | 相手とパスフレーズ |
| crypto ikev2 profile sse-profile → match identity remote address DC の IP 255.255.255.255・identity local email トンネル ID・authentication remote pre-share・authentication local pre-share・keyring local sse-kr・dpd 10 2 periodic | 相手の見分け方と、自分の ID（トンネル ID） |
| crypto ipsec transform-set sse-ts esp-gcm 256（mode tunnel）・crypto ipsec profile sse（set transform-set・set ikev2-profile） | IPsec の暗号 |
| interface Tunnel1 → ip address・ip tcp adjust-mss 1350・tunnel source WAN の IF・tunnel mode ipsec ipv4・tunnel destination DC の IP・tunnel protection ipsec profile sse | VTI のトンネル（NAT は入れない） |
| ip access-list extended SSE-ACL（permit ip LAN any）・route-map SSE-PBR permit 10（match ip address SSE-ACL・set interface Tunnel1）・LAN の IF に ip policy route-map SSE-PBR | LAN の通信をトンネルへ（PBR） |

確かめる：

| コマンド | 見ること |
| --- | --- |
| show crypto ikev2 sa | Status が READY（Encr: AES-GCM、keysize: 256、PRF: SHA256、Hash: None） |
| show crypto ikev2 profile | Local identity: email トンネル ID・DPD |
| show crypto ikev2 proposal sse-prop | Encryption : AES-GCM-256・Integrity : none・PRF : SHA256・DH Group |
| show crypto ipsec sa | #pkts encaps・decaps（通信が通るとふえる） |
| show ip interface brief | Tunnel1 が up up |
| show ip policy・show route-map SSE-PBR | PBR が入っている IF と、Policy routing matches（ヒット数） |
| show logging | `%IKEV2-3-NEG_ABORT: Negotiation aborted due to ERROR: Auth exchange failed`（トンネル ID かパスフレーズがちがう） |

PC（Windows）：`Get-DnsClientServerAddress`（DNS が 208.67.222.222・208.67.220.220 か）・`Resolve-DnsName ドメイン`（ブロックならブロック ページのアドレス）・`Invoke-WebRequest http://ドメイン`・`Test-NetConnection アドレス -Port ポート`（IP とポートのルール）。

トンネルが落ちると、PBR の `set interface Tunnel1` は使われず、ふつうのルーティングで直接インターネットに出ます（フェイル オープン。ルールは効かない）。サンドボックスのブロック ページの中身は注記です。Web のプロキシ（SWG）・ゼロトラストのアクセス（ZTNA）・BGP のルーティングは入れていません。
