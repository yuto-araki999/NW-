# 深掘り17 ネットワークAPIとデータモデル

1つのIFの説明文を変える作業を、REST・RESTCONF・NETCONF・gNMIで追い比べる

(パワーポイント資料の本文・表・設定例・図を文字にしたもの。スライド 13枚。図は箱と線、やり取りの順番として書いてある)

## スライド2: 結論と要点

**要旨**: APIは「機械のための窓口」、YANGは「書類の様式」。人が画面を読む代わりに、決まった形でやり取りする

- **画面の文字は、機械には読みにくい**: 版が変わると、表示の形も変わる
- **データモデル = 様式**: どこに何を書くかを、先に決めてある
- **運び方は3つ**: RESTCONF、NETCONF、gNMI。様式は同じYANG
- **命令は5つだけ**: 読む、作る、入れ替える、直す、消す
- **PUTは丸ごと入れ替え**: PATCHは一部だけ。間違えると、設定が消える
- **保存は別**: runningに入るだけ。startupへの保存を忘れない

**※ 用語**: YANG = 設定や状態の、項目の様式 / NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド3: 同じ作業を、CLIとAPIで比べる

**要旨**: 「Gi1 の説明文を TO-OSAKA にする」。人はCLIでよい。100台なら、APIの方が間違えない

```text
【CLI】 人が読む文字
R1# show interfaces Gi1 | inc Desc
  Description: TO-NAGOYA

R1(config)# interface Gi1
R1(config-if)# description TO-OSAKA
```

```text
【API】 決まった形のデータ
{
 "ietf-interfaces:interface": {
   "name": "GigabitEthernet1",
   "description": "TO-OSAKA",
   "enabled": true
 }
}
```

|   | CLIを自動化 | API |
| --- | --- | --- |
| 取り出し方 | 文字を切り取る。1文字違うと失敗 | 名前で指定する。description の値 |
| 成功したか | 画面の文を読んで判断 | **番号で返る** (204 = 成功) |
| 途中で失敗 | 半分だけ入ることがある | 全部入るか、全部入らないか (NETCONF) |
| 使える機器 | ほぼ全部 | 比較的新しい機器 |

**※ 用語**: NETCONF = 設定をまとめて安全に入れる、機械用の窓口

## スライド4: RESTの基本: URLと、5つの命令

**要旨**: Webと同じ仕組み。「どこの (URL) 何を (データ) どうする (命令)」

| 命令 | 意味 | 2回実行すると |
| --- | --- | --- |
| GET | 読む | 同じ結果。安全 |
| POST | 新しく作る | 2回目はエラー (409)、または2つできる |
| PUT | **丸ごと入れ替える**。なければ作る | 同じ結果 |
| PATCH | 書いた所だけ直す | 同じ結果 (ふつう) |
| DELETE | 消す | 2回目は「ない」(404) |

| 返る番号 | 意味 | 次の1手 |
| --- | --- | --- |
| 200 / 201 / 204 | 成功 | 204は、中身なしの成功 |
| 400 | 書き方の間違い | JSONのカンマ、様式 |
| 401 / 403 | 身元が違う / 権限がない | IDとパスワード / 権限 |
| 404 | その場所がない | URLのつづり |
| 409 | ぶつかった | すでにある |
| 500番台 | 相手側の故障 | ログ、再試行 |

> **覚え方**: 400番台は「頼み方が悪い」、500番台は「相手が悪い」。最初の1文字で、直す場所が分かれる

## スライド5: YANG: 書類の様式を、木の形で読む

**要旨**: フォルダと同じ。上から順にたどると、目当ての項目に着く

```text
module: ietf-interfaces
  +--rw interfaces                      ← 入れ物 (container)
     +--rw interface* [name]            ← くり返し (list)。name が見出し
        +--rw name           string     ← 1つの値 (leaf)
        +--rw description?   string     ← ? は、書かなくてもよい
        +--rw enabled?       boolean    ← true か false だけ
        +--ro oper-status    enumeration   ← ro は、読むだけ
```

| 印 | 意味 |
| --- | --- |
| rw | 設定できる |
| ro | 状態。読むだけ |
| * | 複数ある |
| [name] | どれかを選ぶ鍵 |
| ? | 省略できる |

| 様式の種類 | 特徴 | 例 |
| --- | --- | --- |
| 標準 (IETF) | どの会社でも同じ。項目は少なめ | ietf-interfaces |
| OpenConfig | 利用者の団体が作った共通の様式 | openconfig-interfaces |
| メーカー独自 (native) | 全部の機能。CLIに近い | Cisco-IOS-XE-native |

- **様式があると、間違いを先に見つけられる**: enabled に「はい」と書けば、送った時点で断られる
- **版で様式も変わる**: OSを上げたら、試験し直す

**※ 用語**: YANG = 設定や状態の、項目の様式

## スライド6: RESTCONF: YANGの木が、そのままURLになる

**要旨**: 一番始めやすい。ブラウザと同じHTTPSなので、道具が多い

【パケットの図: 左から順】
- URL: [https://10.1.0.1 機器] [/restconf/data 決まり文句] [/ietf-interfaces:interfaces 様式と入れ物] [/interface=GigabitEthernet1 どれか] [/description 項目]

```text
! 機器の準備 (IOS XE)
aaa new-model
aaa authentication login default local
aaa authorization exec default local
username api privilege 15 secret <値>
ip http secure-server
restconf
```

```text
import requests
u = "https://10.1.0.1/restconf/data/" \
    "ietf-interfaces:interfaces/" \
    "interface=GigabitEthernet1"
h = {"Accept":"application/yang-data+json",
     "Content-Type":"application/yang-data+json"}
b = {"ietf-interfaces:interface":
     {"name":"GigabitEthernet1",
      "description":"TO-OSAKA"}}
r = requests.patch(u, json=b, headers=h,
       auth=("api", PW), verify="ca.pem")
print(r.status_code)      # 204 なら成功
```

- **口の名前の斜線は書き換える**: 1/0/1 → 1%2F0%2F1。そのままだと404
- **パスワードはプログラムに書かない**: 環境変数や、専用の保管庫から読む

- **証明書の確認を切らない**: verify=False は、検証の間だけ
- **最初はGETだけ**: 読む権限だけの利用者で試す

**※ 用語**: YANG = 設定や状態の、項目の様式 / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド7: 一番危ない間違い: PATCHのつもりで、PUT

**要旨**: 説明文だけ直すつもりが、IPアドレスまで消える

|   | 今の設定 | PATCH (説明文だけ送る) | PUT (説明文だけ送る) |
| --- | --- | --- | --- |
| 説明文 | TO-NAGOYA | TO-OSAKA | TO-OSAKA |
| IPアドレス | 10.0.12.1 | 10.0.12.1 (残る) | **消える** |
| MTU | 1500 | 1500 (残る) | 既定に戻る |
| 結果 | — | ○ | **× 通信が止まる** |

- **PUTは「この内容が全部」という宣言**: 書いていない物は、いらないと受け取られる
- **CLIでは起きない**: CLIは、いつもPATCHと同じ動き (足す、直す)。だから慣れている人ほど間違える

- **守り方**: ①実行の前にGETで控えを取る ②自分がつながっている口は対象から外す ③1台で試す ④変更後にGETで比べる
- **消す命令は、別のプログラムに分ける**: DELETEとPUTは、確認を求める作りに

> **警告**: 上の階層へのPUTは、もっと危険。interfaces 全体にPUTすると、**書かなかった口が全部消える**

**※ 用語**: MTU = 1回に運べるIPパケットの最大の大きさ。普通は1500バイト

## スライド8: NETCONF: 下書きを書いて、まとめて反映する

**要旨**: RESTCONFより手順は多いが、複数の変更を「全部か、ゼロか」で入れられる

【やり取りの図: 登場者 = PC (プログラム)、機器 (SSH 830)】
1. PC (プログラム) → 機器 (SSH 830): hello: 私が使える機能
2. 機器 (SSH 830) → PC (プログラム): hello: 使えるYANGの一覧
3. PC (プログラム) → 機器 (SSH 830): lock: 他の人は触らないで
4. PC (プログラム) → 機器 (SSH 830): edit-config: 下書き (candidate) に書く
5. PC (プログラム) → 機器 (SSH 830): validate: 書き方は正しい?
6. PC (プログラム) → 機器 (SSH 830): commit: 本番に反映
7. PC (プログラム) → 機器 (SSH 830): unlock、close-session

| 保管場所 | 意味 |
| --- | --- |
| candidate | 下書き。まだ効かない |
| running | 今、動いている |
| startup | 次の起動で読む |

```text
! 機器の準備
netconf-yang
netconf-yang feature candidate-datastore

! 時間内に確定しなければ、自動で元に戻す
commit confirmed  (対応する版で)
```

- **向く作業**: VRF、BGP、ACLを同時に入れる。半分だけ入ると困る変更
- **データの形はXML**: 人が読むには長い。Pythonの ncclient を使う
- **下書きの機能は、最初は切れている**: 有効にすると、runningへ直接は書けなくなる

**※ 用語**: VRF = 1台の中で、経路表を部屋ごとに分けること / YANG = 設定や状態の、項目の様式 / NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド9: gNMIとテレメトリ: 聞きに行かず、送ってもらう

**要旨**: SNMPは5分ごとに質問する。テレメトリは、機器が自分から送り続ける

|   | SNMPで聞く | テレメトリで受け取る |
| --- | --- | --- |
| 動き | 監視側が、毎回質問する | 一度申し込むと、機器が送り続ける |
| 間隔 | 5分が一般的 | 10秒や1秒。**変化した時だけ**も選べる |
| 1000台 × 50項目の質問 | 5分ごとに5万回 | 申し込みの1000回だけ |
| 見えるもの | 5分の平均 | 数秒の山も見える (深掘り13の「平均の罠」) |
| 様式 | MIB | YANG |

- **申し込み方は2つ**: 決まった間隔 (使用率)、変化した時 (リンクの断、隣の断)
- **間隔を短くしすぎない**: 10秒 × 1000台 × 50項目 = 1秒に5000個。保存の量も計算する
- **gNMI**: gRPCという速い運び方で、読む・書く・申し込むができる

【流れ図】
1. **機器**: YANGの項目を送る
2. **受け取る役**: Telegraf など
3. **ためる役**: 時系列のデータベース
4. **見る役**: Grafana などのグラフ、警告

**※ 用語**: テレメトリ = 機器の側から、状態を送り続ける監視 / YANG = 設定や状態の、項目の様式

## スライド10: 3つの運び方を選ぶ

**要旨**: どれが新しいかではなく、作業の形で選ぶ

|   | RESTCONF | NETCONF | gNMI |
| --- | --- | --- | --- |
| 運び方 | HTTPS 443 | SSH 830 | gRPC (TLS)。番号は製品による |
| データの形 | JSON か XML | XML | 小さな機械用の形、JSON |
| まとめて反映 | 弱い | **強い** (下書き、確定) | ある (Set) |
| 送り続けてもらう | 向かない | できる | **得意** |
| 始めやすさ | **一番簡単** | 中 | 道具の準備が要る |
| 向く作業 | 1項目の確認と変更 | 複数の設定を同時に | 監視、大規模なDC |

- **管理製品のAPIもある**: Catalyst Center、APIC、Merakiなど。1つの窓口で全体を操作する。1台ずつのAPIより、まずこちら
- **古い機器には**: SSHで入って文字を読む方法 (Netmiko、Ansible) を続ける

- **窓口は狭くする**: 管理用の網からだけ、専用の利用者、記録を残す。使わない窓口は閉じる

**※ 用語**: APIC = ACIの全体を管理する装置 / NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド11: 「なぜ?」に答える

**要旨**: 引っかかりやすい疑問。答えを隠して、自分の言葉で説明してみる

| 疑問 | 答え |
| --- | --- |
| RESTとRESTCONFは、同じか | RESTは考え方。RESTCONFは、その考え方でYANGを扱う、決まった規格 (RFC 8040) |
| APIで変えた設定は、再起動で消えるか | runningに入っただけなら消える。保存の命令 (IOS XEでは cisco-ia:save-config) を最後に送る |
| JSONとXMLの違いは | 中身は同じ。書き方が違うだけ。JSONは { } と : 、XMLは <名前> で囲む |
| CLIの勉強は、もう要らないか | 要る。APIの項目名は、機能を知らないと選べない。困ったときの調査もCLI |
| Ansibleは、APIなのか | 道具の名前。中では、SSHのCLIもAPIも使える |

**※ 用語**: YANG = 設定や状態の、項目の様式 / RESTCONF = Webと同じ方法で使う、機械用の窓口

## スライド12: 自分の目で確かめる: 読むだけから始める

**要旨**: Cisco DevNetの公開の練習環境 (サンドボックス) か、社内の検証機を使う

```text
# 1 窓口が開いているか
curl -k -u api https://10.1.0.1/restconf/data/ \
     ietf-interfaces:interfaces \
     -H "Accept: application/yang-data+json"
# 2 1つだけ読む
     .../interface=GigabitEthernet1/description
# 3 機器の側で確認
show platform software yang-management process
show running-config | include restconf|netconf
```

| やること | 予想する番号 |
| --- | --- |
| パスワードを間違える | 401 |
| 口の名前を間違える | 404 |
| enabled に "yes" と書く | 400 |
| 説明文をPATCHする | 204 |
| 読むだけの権限で書く | 403 |

> **補足**: -k は証明書の確認を省く指定。練習環境だけで使う。Postmanという画面の道具を使うと、文字を打たずに試せる

## スライド13: 5分で説明できるか

**要旨**: 資料を閉じて、紙に図を描きながら声に出して説明する

| お題 | 話に入っていてほしいこと |
| --- | --- |
| YANG、JSON、RESTCONFの関係 | 様式、書き方、運び方 |
| PUTとPATCHの違い | 丸ごとか、一部か。消える物 |
| 404と401と500で、見る所 | URL、身元、相手側 |
| NETCONFの下書きがうれしい場面 | 複数の変更、全部かゼロか |
| SNMPで見えない混雑 | 5分の平均、テレメトリ、間隔 |

> **復習**: 67 ネットワーク自動化、35 SNMP監視 (テレメトリ)、深掘り8 TLSと証明書

**※ 用語**: テレメトリ = 機器の側から、状態を送り続ける監視 / YANG = 設定や状態の、項目の様式 / NETCONF = 設定をまとめて安全に入れる、機械用の窓口 / RESTCONF = Webと同じ方法で使う、機械用の窓口
