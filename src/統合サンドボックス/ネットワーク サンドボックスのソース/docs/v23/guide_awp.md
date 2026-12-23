## アライドテレシス x230（お題 234・235）で使うコマンド

アライドテレシス CentreCOM AT-x230-18GT（AlliedWare Plus）のコンソールで使うコマンドです。`awplus>` は非特権のモード、`awplus#` は特権のモード（show・ping・copy）、`awplus(config)#` はグローバル コンフィグ モード、`awplus(config-if)#` はインタフェース、`awplus(config-vlan)#` は VLAN の作成（vlan database）です。コマンドは入れたとたんに動き、copy running-config startup-config で保存します。シミュレーターではコンソールのログインを省略しています（SSH・telnet ではパスワードを聞きます）。

基本：

| コマンド | すること |
| --- | --- |
| enable・disable | 特権のモードに入る・もどる |
| configure terminal | グローバル コンフィグ モードに入る。「Enter configuration commands, one per line.  End with CNTL/Z.」 |
| exit・end | 1 つ上のモードにもどる・特権のモードまでもどる |
| do show … | 設定モードのまま show を使う |
| copy running-config startup-config | 設定を保存する（write memory・write file も同じ）。「Building configuration...」「[OK]」 |
| reboot・reload | 再起動する。保存した設定（startup-config）で起動する |
| no コマンド | 設定を消す（例：no ip route 0.0.0.0/0 10.1.99.254） |
| hostname F3-SW・clock timezone JST plus 9:00 | ホスト名・時刻（日本） |
| username netadmin privilege 15 password パスワード | 管理ユーザーを作る。show running-config では password 8 （hash）で出る |
| no username manager | 工場出荷のユーザー manager（パスワード friend）を消す |

VLAN とポート：

| コマンド | すること |
| --- | --- |
| vlan database → vlan 10 name SALES | VLAN を作る（Cisco の vlan 10 → name SALES）。vlan 10,20 のようにまとめても作れる |
| interface port1.0.1 | ポートの設定に入る。port1.0.1-1.0.8 のように範囲、port1.0.1,port1.0.3 のように列挙もできる |
| switchport access vlan 10 | アクセスポートの VLAN（工場出荷はすべて vlan1 のアクセスポート） |
| switchport mode trunk | トランクにする。**タグ付きの VLAN はどれも入っていない**ので、allowed vlan add で足す |
| switchport trunk allowed vlan add 10,20,30,99 | トランクにタグ付きで通す VLAN を足す。remove で外す、all ですべて、none でなし、except で「…以外」 |
| switchport trunk native vlan 99 | トランクのタグなしの VLAN（初期は 1）。none でタグなしを通さない。**allowed vlan add にネイティブ VLAN を書くと none になる** |
| switchport mode access | アクセスにもどす。**所属 VLAN は vlan1 にもどる**（access vlan をもう一度入れる） |
| description 文字 | ポートの説明 |
| shutdown・no shutdown | ポートを止める・使う |
| spanning-tree portfast | PC をつなぐポートで、すぐに通信できるようにする（スパニングツリーは初期設定の RSTP） |

束ねる（リンクアグリゲーション）：

| コマンド | すること |
| --- | --- |
| channel-group 1 mode active | LACP で束ねる → po1 ができる（passive は相手が active のときだけ）。束ねるポートは同じ VLAN の設定であること |
| static-channel-group 1 | LACP を使わずに束ねる → sa1（Cisco の mode on） |
| interface po1 | 束ねたインタフェースの設定。VLAN の設定はここに入れる（メンバーのポートにも入る） |

管理：

| コマンド | すること |
| --- | --- |
| interface vlan99 → ip address 10.1.99.31/24 | 管理のアドレス（/長さで書く。255.255.255.0 の形は受けつけない） |
| ip route 0.0.0.0/0 10.1.99.1 | デフォルトルート（Cisco の L2 スイッチの ip default-gateway にあたる） |
| crypto key generate hostkey rsa | SSH の鍵を作る（「WARNING: The SSH server must now be enabled with "service ssh"」） |
| service ssh・no service telnet | SSH を使う・telnet を止める（工場出荷は telnet が有効、SSH は無効） |

調べる：

| コマンド | わかること |
| --- | --- |
| show running-config・show startup-config | いまの設定・保存した設定。同じ設定のポートは port1.0.1-1.0.8 のようにまとめて出る |
| show running-config interface po1 | 1 つのインタフェースの設定 |
| show vlan all（show vlan brief） | VLAN ごとのポート。(u) はタグなし、(t) はタグ付き。束ねたポートは po1 で出る |
| show interface switchport | ポートごとのモード（access・trunk）、Default Vlan（タグなしの VLAN）、Configured Vlans |
| show interface brief | ポートの状態（admin up・running・down） |
| show etherchannel | 束ねたインタフェースとメンバー（Member）の一覧 |
| show etherchannel summary | メンバーごとの状態（synchronized＝束ねて使っている、disabled＝使っていない） |
| show ip interface | アドレスと状態 |
| show ip route | 経路（S* が default、C が直接つながっている） |
| ping あて先 | ping（5 回）。結果は「5 packets transmitted, 5 received, 0% packet loss」の形 |

よくある表示：

| 表示 | 意味 |
| --- | --- |
| % Invalid input detected at '^' marker. | `awplus#` のまま設定しようとした（configure terminal を忘れた）か、つづりがちがう。^ の場所がおかしいところ |
| % Incomplete command. | コマンドの続き（VLAN の番号など）が足りない |
| VLAN 1 の po1(u) | po1 のタグなしの VLAN（ネイティブ VLAN）が 1 |
| Default Vlan : none・Acceptable frame types : vlan-tagged only | ネイティブ VLAN が none。タグなしの通信（AP の管理など）が通らない（変更課題） |
| Default Vlan : 1（access のポートで） | access vlan の設定が消えて vlan1 にもどっている（お題 235-5） |
| Link: port1.0.17 … disabled | そのポートは束ねて使われていない（相手が止まっている・LACP の設定がない）（お題 235-4） |
| S*      0.0.0.0/0 [1/0] via 10.1.99.254, vlan99 | デフォルトルートのあて先。古いゲートウェイのままだと、別のネットワークから届かない（お題 235-2） |
| Generating host key (1024 bits rsa) … WARNING: The SSH server must now be enabled with "service ssh" | SSH の鍵ができた。service ssh を入れて使う |
| Permission denied, please try again. | SSH のパスワードがちがう |
| % Connection refused by remote host | telnet が止まっている（no service telnet） |
