# 資料38 機器の堅牢化と管理アクセス

管理経路・SSH・パスワード・不要サービス・新しい既定・設定保護・適用手順

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 15枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: NW機器は「全通信が通る場所」。管理の入口を絞り、平文をなくし、変更を記録する

- **管理の入口を1つに**: 管理用NWまたは管理VRFからだけ接続を許す
- **平文をなくす**: Telnet、HTTP、FTP/TFTP、SNMPv2cを置き換える
- **秘密の保管方式を選ぶ**: パスワードはtype 8か9。type 7は簡単に戻せる
- **使わない機能は止める**: 待ち受けるポートが攻撃の入口になる
- **既定が変わる**: IOS XE 26.1.1以降は安全でない設定が既定で使えない
- **締め出しに備える**: 別セッションとコンソールを確保してから適用

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド3: 何を守るか: 管理・制御・転送の3つの面

**要旨**: 同じ機器でも、面ごとに攻撃の方法と守り方が違う

- **管理プレーン**: 人やツールが機器に入る経路。SSH、HTTPS、SNMP、NETCONF、コンソール
- **制御プレーン**: 機器同士の会話。OSPF、BGP、STP、HSRP、ARP。CPUで処理
- **データプレーン**: 利用者の通信。ASICで転送。ACLやuRPFで守る

| 面 | 起きること | 主な対策 | 詳しい資料 |
| --- | --- | --- | --- |
| 管理 | 乗っ取り、設定の盗み見 | 接続元の制限、AAA、暗号化、操作記録 | この資料、AAA |
| 制御 | 経路の乗っ取り、CPU高負荷 | 経路認証、CoPP、passive-interface | CoPP、OSPF、BGP |
| データ | 送信元詐称、横移動 | ACL、uRPF、DHCP Snooping、DAI | ACL、LANの保護機能 |
| 物理・起動 | コンソール接続、改ざんイメージ | 施錠、署名の確認、復旧機能の扱い | この資料 |

**※ 用語**: スヌーピング = スイッチが通信をのぞいて、必要な口を覚えること / CoPP = 機器自身のCPUに届く通信の量を、制限する機能 / DAI = うそのARPを、スイッチが見つけて捨てる機能 / NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / HSRP = 2台で1つのゲートウェイのIPを守る、Ciscoの方式

## スライド4: 管理経路の設計: 利用者の通信と分ける

**要旨**: 障害時にも届くこと、利用者の端末からは届かないこと。この2つで方式を選ぶ

【構成図】
- 箱: 運用端末 踏み台、FW、管理SW、利用者PC、業務LAN、NW機器
- 線: 運用端末 踏み台 → FW
- 線: FW → 管理SW
- 線: 管理SW → NW機器 (管理ポート)
- 線: 利用者PC — 業務LAN
- 線: 業務LAN — NW機器 (管理は拒否)

| 方式 | 障害時 | 費用 | 向く場所 |
| --- | --- | --- | --- |
| **専用の管理網** (OOB) | 業務網が落ちても届く | 高 | DC、本社コア |
| **管理VRF** (管理ポート) | 経路は分離。配線は要る | 中 | DC、中規模拠点 |
| 管理VLAN+ACL | 業務網と運命を共にする | 低 | アクセスSW、小拠点 |
| モバイル回線+コンソール | 回線断でも届く | 中 | 無人拠点 |

- **踏み台を経由**: 機器が許可する接続元を踏み台だけにする。操作の録画と多要素認証は踏み台でまとめて行う
- **送信元をそろえる**: SSH、SNMP、Syslog、NTP、TACACS+の送信元をLoopbackか管理ポートに固定し、FWの規則を1つにする

- **Catalystの管理ポート**: 既定でVRF Mgmt-vrfに所属。ping や copy でもVRFの指定が必要
- **落とし穴**: 管理VLANを全拠点へ延ばすと、1か所のループで全台に入れなくなる

**※ 用語**: OOB = 本番とは別に用意した、管理専用の道 / VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド5: SSHの設定: 方式と接続元を絞る

**要旨**: 「SSHにした」だけでは不十分。古い暗号方式と、どこからでも入れる状態を残さない

**方式の制限 (字下げは前の行の続き)**

```text
ip domain name corp.example.jp
crypto key generate rsa general-keys
    label SSH-KEY modulus 3072
ip ssh rsa keypair-name SSH-KEY
ip ssh version 2
ip ssh authentication-retries 3
ip ssh source-interface Loopback0
ip ssh server algorithm encryption
    aes256-gcm aes256-ctr
ip ssh server algorithm mac
    hmac-sha2-512 hmac-sha2-256
ip ssh server algorithm hostkey
    rsa-sha2-512 rsa-sha2-256
```

**接続元の制限**

```text
ip access-list standard ACL-MGMT
 10 permit 10.254.0.0 0.0.0.255
 999 deny any log
!
line vty 0 31
 access-class ACL-MGMT in vrf-also
 transport input ssh
 exec-timeout 10 0
!
# show ip ssh
# show ssh
# show users
```

- **vtyは全部に適用**: show running-config で line vty が 0 4 と 5 15、16 31 に分かれていることが多い。1つでも漏れると入口が残る

- **vrf-also**: 管理VRFから入る場合に必要。付け忘れるとVRF経由の接続が拒否される

> **要確認**: 使える暗号方式の名前は版数で変わる。端末ソフトや監視・自動化ツールが対応しているかを、検証機で先に確認する

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること

## スライド6: パスワードの保管方式: 数字の意味を知る

**要旨**: 設定ファイルが漏れたときに、元のパスワードが分かるかどうかが違う

| type | 方式 | 戻せるか | 判断 |
| --- | --- | --- | --- |
| 0 | 平文 | そのまま読める | 使わない |
| 7 | 単純な変換 | **一瞬で戻せる** | 使わない。隠しているだけ |
| 5 | MD5 | 総当たりで破られやすい | 8か9へ置き換える |
| 6 | AES (鍵は機器内) | 戻せる。鍵が必要 | 共有鍵の保管用 (TACACS+、BGP等) |
| **8** | PBKDF2-SHA-256 | 戻せない | 推奨 |
| **9** | scrypt | 戻せない | 推奨 |

```text
! 緊急用のローカルID (1つだけ)
username emg-admin privilege 15
    algorithm-type scrypt secret <PW>
enable algorithm-type scrypt secret <PW>
!
! 共有鍵を type 6 で保管
key config-key password-encrypt <主鍵>
password encryption aes
!
# show run | include secret|password|key
```

- **緊急用IDの扱い**: TACACS+が止まったときだけ使う。機器ごとに変えるか、金庫と交換手順を決める。使ったら通知が飛ぶようにする

- **type 6の注意**: 主鍵は設定に表示されない。機器交換時は主鍵も入れ直さないと、保存した設定の共有鍵が使えない

**※ 用語**: DF = 「途中で分割しないで」の印 / HA = 2台で組み、片方が壊れても続ける構成

## スライド7: 不要サービスの停止: 待ち受けを減らす

**要旨**: 「使っていないから無害」ではない。過去の大きな被害は、使っていない機能から起きている

| 機能 | 危険 | 対処 | 止める前に確認 |
| --- | --- | --- | --- |
| Smart Install (TCP 4786) | 認証なしで設定を取られる | no vstack | 旧機種 (2960、3650/3850など) に残っていないか |
| HTTPサーバ | 平文、Web UIの脆弱性 | no ip http server | ゲストWeb認証、ISEのリダイレクト |
| HTTPSサーバ | Web UIの脆弱性 | 使わなければ no ip http secure-server | 無線制御装置、RESTCONF、管理ツール |
| Telnet | 盗み見 | transport input ssh | 古い監視・運用スクリプト |
| CDP / LLDP | 機種・版数・IPが見える | 外部向けポートで停止 | IP電話、APの給電と設定 |
| IPソースルート | 経路制限のすり抜け | no ip source-route | 通常は影響なし |
| ip redirects / proxy-arp | 経路の誘導、設定ミスの隠蔽 | SVIで no を設定 | マスク誤りの端末 |
| ip unreachables | CPU負荷、構成の推測 | 外部向けだけ制限 | **止めるとPMTUDが壊れる** |

> **設計**: 待ち受けの確認は show control-plane host open-ports (対応機種) または show tcp brief all / show udp。設定を眺めるのではなく、実際に開いているポートを見る

**※ 用語**: 経路MTU探索 = 途中の一番小さいMTUを、自動で調べる仕組み / RESTCONF = Webと同じ方法で使う、機械用の窓口 / SVI = VLANに付ける仮想のIF。interface Vlan10 のこと

## スライド8: Web UIとAPI: 使うなら接続元を絞る

**要旨**: 自動化や無線制御装置で必要な場合の守り方

```text
! HTTPSだけを許可
no ip http server
ip http secure-server
ip http tls-version TLSv1.2
ip http authentication aaa
ip http access-class ipv4 ACL-MGMT
!
! NETCONF (SSH 830)
netconf-yang
netconf-yang ssh ipv4 access-list
    name ACL-MGMT
!
# show ip http server status
# show netconf-yang sessions
```

| 用途 | 必要なもの | 絞り方 |
| --- | --- | --- |
| 画面で設定 | ip http secure-server | 踏み台だけ。使い終えたら停止 |
| RESTCONF | 同上 + restconf | 自動化サーバだけ |
| NETCONF | netconf-yang | 自動化サーバ、Catalyst Center |
| ISEのリダイレクト | HTTP/HTTPSサーバ | ACLを付けて残す |
| 無線制御装置 | HTTPS | 管理側のIFだけ |

- **実例: CVE-2023-20198**: IOS XEのWeb UIの欠陥で、認証なしに管理者IDを作られた。インターネットに画面を公開していた機器が大量に被害を受けた

- **インターネット側では必ず閉じる**: 外側IFのACLで22、80、443、830、161を機器宛に拒否。VPNで443を使う機器は、画面だけを別に制限する

**※ 用語**: NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド9: IOS XEの新しい既定: 安全でない設定が使えなくなる

**要旨**: 版数を上げると動作が変わる。更新の前に、今の設定に該当がないかを調べる

【流れ図】
1. **第1段階: 警告**: 17.18.2から。設定時と起動時にログが出る。動作は変わらない
2. **第2段階: 制限**: 26.1.1から。既定では設定できない。使うには明示の切替が必要 (強調)
3. **第3段階: 削除**: 機能そのものがなくなる。時期は機能ごとに異なる

| 状況 | 26.1.1以降の動作 |
| --- | --- |
| 新品・初期化した機器 | 安全モードで起動。制限対象の設定は拒否される |
| 制限対象の設定がある機器を更新 | 起動時に自動で **system mode insecure** が入り、今までどおり動く |
| 安全モードへ戻す | 制限対象をすべて消してから no system mode insecure |
| 制限の例 | FTPクライアント設定、SNMP v1/v2cのコミュニティ |
| 警告の例 | ip http server |

```text
# show system security mode
# show system insecure configuration
# show system insecure profile
# test system secure all
!
! ログの例
!  %SYS-4-INSECURE_CONFIG
!  %SYS-4-INSECURE_DYNAMIC_WARNING
```

> **設計**: 「更新しても動く」ため気付きにくい。困るのは機器交換のとき。新品に旧設定を入れると一部が拒否される。SNMPv3などへの置き換えを先に済ませておく

## スライド10: 平文の置き換え: 監視・転送・記録も対象

**要旨**: SSHだけ直しても、監視やバックアップの通信から設定が漏れることがある

| 今の方式 | 置き換え先 | 同時に必要な作業 |
| --- | --- | --- |
| Telnet | SSHv2 | 端末ソフト、スクリプトの修正 |
| TFTP / FTP | SCP / SFTP / HTTPS | 転送サーバ、ID、保存先の容量 |
| SNMP v1/v2c | SNMPv3 (authPriv) | 監視サーバの設定、利用者とビュー |
| HTTP | HTTPS (TLS 1.2以上) | 証明書の発行と更新 |
| Syslog (UDP) | Syslog over TLS | 受信側の証明書。まず重要機器から |
| TACACS+ (共有鍵) | TLS対応版、またはIPsec / 管理網で保護 | サーバと機器の対応版数を確認 |
| NTP (認証なし) | NTP認証、社内の親だけを参照 | 鍵の配布 |

```text
! SNMPv3 (読み取りのみ)
snmp-server view RO-V iso included
snmp-server group RO-G v3 priv
    read RO-V access ACL-MGMT
snmp-server user nms RO-G v3
    auth sha <PW1> priv aes 256 <PW2>
no snmp-server community public
!
! 設定の転送
ip scp server enable
!
# show snmp user
# show snmp community
```

- **SNMPv3の利用者は表示されない**: snmp-server user は show running-config に出ない。バックアップから復元しても戻らないため、機器交換の手順書に作り直しを書く

## スライド11: 設定の保護: 記録し、戻せるようにする

**要旨**: 侵入の発見も、作業ミスの復旧も、変更の記録と世代管理が基礎になる

**世代保存・操作記録・連続失敗の遮断**

```text
archive
 path flash:/cfg/$h-$t
 maximum 14
 write-memory
 log config
  logging enable
  hidekeys
  notify syslog contenttype plaintext
!
login block-for 120 attempts 5 within 60
login quiet-mode access-class ACL-MGMT
login on-failure log
login on-success log
```

**差分・復元**

```text
# show archive
# show archive log config all
# show archive config differences
    nvram:startup-config
    system:running-config
!
! 世代を指定して戻す
# configure replace flash:/cfg/<file>
!
! 10分以内に確定しなければ自動で戻る
# configure terminal revert timer 10
# configure confirm
```

- **login block-forの注意**: 5回失敗で全員が120秒入れなくなる。quiet-modeのACLで踏み台だけは除外する

- **外部にも保存**: 機器内の世代は故障や初期化で消える。夜間に自動で外部へ取得し、前日との差分を通知する

## スライド12: 物理・起動時の保護

**要旨**: 機器に直接触れる人は、パスワードを知らなくても入れる場合がある

| 項目 | 内容 | 判断 |
| --- | --- | --- |
| コンソール | 認証を必ず設定。exec-timeout 5 0 | 全機器。無人拠点は特に |
| 空きポート | shutdown + 未使用VLAN | 全機器 |
| パスワード復旧機能 | no service password-recovery で無効化。復旧時は**設定が消える** | 盗難の恐れがある場所だけ |
| イメージの検証 | 取得時にSHA-512を照合。機器で署名を確認 | 全作業 |
| Secure Boot | 改ざんされた起動ソフトを止める | 対応機種で標準動作 |
| 廃棄・返却 | 設定と証明書の消去 | factory-reset all の要否を手順に |
| 施錠 | ラック、EPSの鍵と入退室の記録 | 共用ビル、店舗 |

```text
line con 0
 exec-timeout 5 0
 logging synchronous
!
# verify /sha512 flash:<image>.bin
# show software authenticity running
# show platform integrity sign
!
! 廃棄・返却前 (元に戻せない)
# factory-reset all
```

> **注意**: no service password-recovery は、パスワードを忘れたときに設定を残したまま復旧する道をなくす。設定の外部バックアップがある機器に限って使う

**※ 用語**: HA = 2台で組み、片方が壊れても続ける構成

## スライド13: 適用の手順: 締め出されないために

**要旨**: 一番多い事故は、攻撃ではなく「自分が入れなくなる」こと

【流れ図】
1. **1 現状の把握**: 設定収集、開いているポート、接続元の一覧
2. **2 差分の一覧**: 標準と違う点、止めると困る機能
3. **3 検証機**: 監視、バックアップ、自動化が動くか
4. **4 記録だけ**: ACLは permit + log で数日観察 (強調)
5. **5 段階適用**: 1台 → 1拠点 → 全体
6. **6 点検**: 月1回、標準との差を自動で確認

- **作業中の3つの保険**: ①別のSSHセッションを開いたまま ②configure terminal revert timer 10 ③コンソールまたは現地の人を確保
- **ACLの順番**: 先に許可リストを作り、自分の接続元が入っていることを確認してから access-class を付ける
- **新しい接続で確認**: 今つながっているセッションは切れない。必ず**新しく**接続して確かめてから保存する

| 優先度 | 項目 |
| --- | --- |
| すぐ | 外部からの管理接続の遮断、Telnet・HTTP・Smart Install停止 |
| 1か月以内 | 接続元ACL、type 7/5の置き換え、操作記録 |
| 3か月以内 | SNMPv3、SCP、SSH方式の制限 |
| 次の更改 | 管理網の分離、証明書、Syslog TLS |

## スライド14: 切り分け: 入れない・監視が止まった

**要旨**: 堅牢化の直後に起きる不具合は、ほぼこの表に収まる

| 症状 | 原因の候補 | 確認・対処 |
| --- | --- | --- |
| SSHが即座に切れる | access-class、vrf-alsoの付け忘れ | ACLのログ、show access-lists の一致数 |
| 方式が合わず接続できない | 端末ソフトが古い | ssh -vv、端末ソフトの更新。機器側を戻すのは一時的に |
| 鍵がなくSSHが有効にならない | ドメイン名、RSA鍵が未作成 | show ip ssh、crypto key generate rsa |
| 一部の接続だけ拒否 | line vtyの設定漏れ | show run \| section line vty |
| 全員が一時的に入れない | login block-for の動作中 | show login。踏み台をquiet-modeのACLへ |
| 監視が全台で止まる | SNMPのACL、v2cの停止 | 監視サーバのIP、送信元IFの変更 |
| ゲストWeb認証が出ない | HTTPサーバの停止 | 必要な機器だけ戻し、ACLで絞る |
| 機器交換後に設定が入らない | 安全モードで拒否 | show system security mode |

(上の表の中の「\|」は、縦棒「|」1文字のこと。表の書式の都合で\が付いている)

```text
# show ip ssh ; show line vty 0 31 ; show login ; show login failures
# show control-plane host open-ports
# show logging | include SEC_LOGIN|SSH|SYS-4-INSECURE
```

## スライド15: 設計チェックリストと参考資料

**要旨**: 基本設計に入る前に、この表が埋まる状態にする

| 確認項目 | 決める内容 | 記入例・目安 |
| --- | --- | --- |
| 管理経路 | 専用網 / VRF / VLAN | コアは専用網、拠点はVLAN+ACL |
| 接続元 | 踏み台、監視、自動化 | 10.254.0.0/24のみ |
| 認証情報 | 方式、緊急用IDの保管 | type 9、機器ごとに別 |
| 停止する機能 | 標準の停止一覧と例外 | 例外は理由と期限付き |
| 置き換え | SNMP、転送、ログ | v3、SCP、TLS |
| 新しい既定 | 26.1.1以降への備え | 該当設定を一覧化 |
| 点検 | 標準との差分の確認 | 月1回、自動 |

**参考規格・資料**

- **Cisco**: IOS XE Software Hardening Guide
- **Cisco**: Resilient Infrastructure (安全でない設定の警告と制限)
- **CISA等**: 通信基盤の可視化と堅牢化の指針 (2024年12月)
- **NSA**: Cisco機器のパスワード方式の指針
- **CIS**: Cisco IOS XE Benchmark
- **NIST SP 800-53**: AC、AU、CM、SC の各管理策

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること
