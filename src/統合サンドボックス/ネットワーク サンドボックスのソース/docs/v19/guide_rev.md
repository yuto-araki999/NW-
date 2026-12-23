## 設定のレビュー（お題 226・227）で使うコマンド

設定を読んで確かめ、安全に直すためのコマンドです。ルーター（IOS 15）・Catalyst 2960 で使います。パスワード・ハッシュ・日時はラボ用の値です。

| コマンド | わかること・すること |
| --- | --- |
| show running-config [\| section 名前] [\| include 文字] | いまの設定。section は line vty・USER-IN などのかたまりだけ、include は文字をふくむ行だけ（password\|secret\|snmp のように \| で並べられる） |
| show access-lists [名前] | ACL の行と番号と matches（一致した回数）。running-config には番号が出ない。remark も番号を 1 つ使う。standard ACL は IOS が直した形（0.0.0.0, wildcard bits 255.255.255.0 など）で出る |
| show interfaces trunk | トランクのポート、Mode（on・desirable・auto）、Encapsulation（n- は DTP で決まった）、Vlans allowed on trunk |
| show interfaces status [err-disabled] | ポートの説明・状態（connected・notconnect・disabled・err-disabled）・VLAN。err-disabled は理由（bpduguard など） |
| show spanning-tree root・show spanning-tree vlan 番号 | ルートの優先度とアドレス、ルートへのポート（Root Port が空なら自分がルート） |
| show ntp associations・show clock | NTP の相手（* が同期している相手）、時刻（JST か） |
| copy running-config flash:名前 | いまの設定をフラッシュに控える。Destination filename はそのまま Enter |
| dir flash:・more flash:名前・delete flash:名前 | フラッシュのファイル一覧・中身・削除 |
| reload in 分 [理由] | 分のあとに再起動を予約する（保険）。Save? は no、Proceed with reload? [confirm] は Enter。Reload scheduled in 15 minutes by admin on vty0 (10.226.100.50) と出る（ユーザー名なしの telnet は by vty0 (…)、コンソールは by console） |
| show reload | 予約の残り時間。予約がなければ No reload is scheduled. |
| reload cancel | 予約を取り消す。*** --- SHUTDOWN ABORTED --- と、ログに %SYS-5-SCHEDULED_RELOAD_CANCELLED |
| show archive config differences [ファイル1 ファイル2] | 2 つの設定のちがい（!Contextual Config Diffs:）。+ はファイル2 だけ、- はファイル1 だけ。字下げした +・- は、その上の行（interface など）の中。ACL の行の順番が変わると、最後に !The following order-dependent line(s) were re-ordered。同じなら !No changes were found。引数なしは保存した設定（nvram:startup-config）といまの設定（system:running-config）。ファイルは flash:名前・nvram:startup-config・system:running-config と、場所まで書く |
| configure replace ファイル [list] [force] | いまの設定をファイルの設定にまるごと置きかえる。list で入れたコマンド（!List of commands:）、force で確認なし。Total number of passes: 1・Rollback Done で終わる。再起動しない |
| write memory | 保存。作業の最後に show archive config differences（引数なし）で !No changes were found を見る |

レビューで見つかりやすい設定と、社内の決まりの形：

| 見るところ | よくないもの | 決まりの形 |
| --- | --- | --- |
| vty | transport input telnet ssh、access-class なし、exec-timeout 0 0、password と login | transport input ssh、access-class VTY-MGMT in、exec-timeout 10 0、login local |
| パスワード | enable password、username … password 0、no service password-encryption | enable secret、username netadmin privilege 15 secret …、service password-encryption |
| SNMP | snmp-server community public RW（RO でも ACL なし） | snmp-server community MINATO-RO RO SNMP-RO（ACL で MON だけ） |
| サービス | ip http server | no ip http server・no ip http secure-server |
| ログと時刻 | なし | logging host 10.226.100.10、logging trap informational、clock timezone JST 9 0、ntp server 10.226.100.10、service timestamps log datetime msec localtime show-timezone |
| トランク | switchport mode dynamic desirable・auto、allowed vlan なし | switchport mode trunk、switchport trunk allowed vlan 10,99、switchport nonegotiate（片側だけにしない。反対側が mode trunk になってから） |
| 空きポート | VLAN 1 で有効 | switchport access vlan 999、description UNUSED、shutdown |
| STP | ルートにしないスイッチに priority 4096 | ルートにするスイッチだけ spanning-tree vlan 1,10,99 priority 4096 |
| PC のポート | portfast だけ | spanning-tree portfast と spanning-tree bpduguard enable（トランクには入れない） |
| ACL | deny が permit ip any any の下、standard ACL にマスク | 止める行を上に。番号を付けて間に入れる。standard は wildcard（0.0.0.255） |

よくあるエラー・表示：

| 表示 | 原因と直し方 |
| --- | --- |
| % Connection refused by remote host（SSH） | access-class で止められた（ACL の範囲を show access-lists で見る）か、transport input に ssh がない（お題 227-2） |
| ACL の行に matches が付かない | 上の行（permit ip any any など）で先に決まっている。番号を付けて上に入れなおす（お題 227-3） |
| Vlans allowed on trunk が 1 つだけ | allowed vlan（add なし）で置きかえた。add・remove を使う（お題 227-1） |
| err-disabled bpduguard | BPDU ガードのポートに BPDU が来た。トランクなら bpduguard を外して shutdown → no shutdown（お題 227-5） |
| 再起動したら変更が消えた | write memory していない。作業の最後に show archive config differences で確かめる（お題 227-4） |
