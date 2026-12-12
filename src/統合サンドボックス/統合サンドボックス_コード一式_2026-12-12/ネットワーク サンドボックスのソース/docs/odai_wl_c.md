<!--SEC 184-->
## お題 184 障害対応 88 AP の登録とタグ

お題 179 を解答例どおりに仕上げた本社 1F（WLC1・AP-1F-01・02・MINATO-STAFF）で起きた障害です。無線の問い合わせは、まず端末で「SSID が見えない／見えるがつながらない／つながるがアドレスが取れない」のどれかに分けます。SSID が見えないなら AP（WLC1 の show ap summary、AP の画面の理由）、アドレスが取れないなら端末の VLAN（AP のタグとポリシープロファイル）を見ます。

### 184-1 増設した AP が WLC に出てこない

> 申告（総務）：1F の奥に AP を 1 台増やした（AP-1F-03 にする予定）。ACC-1F の Gi1/0/3 につないで 10 分たつが、WLC1 の show ap summary に出てこない。近くの NOTE3 は MINATO-STAFF につながるが電波が弱くて遅い。作業記録：Gi1/0/3 の設定は、ほかの AP のポートと同じにしたつもり。

- [ ] 新しい AP が WLC1 に登録され、名前は AP-1F-03、ポリシータグは PT-HQ。NOTE3 は AP-1F-03 につながり（Run）、SRV1 に届く

ヒント：AP の画面（またはコンソールの show ip interface brief）でアドレスを見る。169.254 なら DHCP が取れていない。ACC-1F の Gi1/0/3 の VLAN と、上り（CORE へのトランク）で通している VLAN。登録できたあとも、タグを付けないと MINATO-STAFF は VLAN 1 で出る。

### 184-2 1F の Wi-Fi が全部使えない

> 申告（総務）：今朝から 1F の Wi-Fi（MINATO-STAFF）がだれも使えない。SSID も見えない。作業記録：昨夜、セキュリティ強化で AP 用の VLAN 11 から社内へ出られる通信を DHCP と ping だけにした（CORE の ACL）。

- [ ] AP 2 台が WLC1 に登録され（show ap summary で 2 台）、NOTE1・NOTE2 がつながる。ACL の「DHCP と ping だけ」の考え方は残す（ほかの通信は今までどおり止める）

ヒント：AP から WLC1 へ ping は届く（AP のコンソールで ping 10.179.10.5）のに、show capwap client rcb は DOWN。AP と WLC が話すのは UDP 5246（制御）と 5247（データ）。ACL の deny の前に足す。

### 184-3 AP を交換したらアドレスが取れない

> 申告（総務）：壊れた AP-1F-02 を予備の AP と交換した（同じ ACC-1F の Gi1/0/2 につないだ）。それから AP-1F-02 の近くの NOTE2 は MINATO-STAFF につながるのに、アドレスが 169.254.x.x になる。AP-1F-01 の近くの NOTE1 は大丈夫。

- [ ] 交換した AP に PT-HQ を付け、名前を AP-1F-02 にする。NOTE2 が 10.179.20.x を取り SRV1 に届く。古い AP のタグの設定（ap 00a2.ee41.3204）は消す

ヒント：show ap tag summary の Tag Source（Static／Default）。タグは AP の MAC アドレスに付けている。交換した AP は MAC が変わる。default-policy-tag の MINATO-STAFF はどの VLAN に出る？

<!--SEC 185-->
## お題 185 障害対応 89 802.1X

お題 181 を解答例どおりに仕上げた 802.1X の SSID（MINATO-CORP、ISE1 で営業は VLAN 40・開発は VLAN 50）で起きた障害です。802.1X の問い合わせは、SSID が見えるか → ISE1 の RADIUS Live Logs に記録があるか・その Failure Reason → 通ったなら WLC1 が受け取った VLAN（show wireless client mac-address … detail）の順に見ます。

### 185-1 MINATO-CORP が見えない

> 申告（情報システム）：MINATO-CORP（802.1X）が、どの PC の Wi-Fi の一覧にも出てこない。MINATO-STAFF は見える。作業記録：PP-CORP に説明（description）を書き足した。WLAN CORP は show wlan summary で UP になっている。

- [ ] MINATO-CORP が見え、SALES1 は VLAN 40、DEV1 は VLAN 50 でつながる

ヒント：AP が SSID を出すのは「WLAN」と「ポリシープロファイル」の両方が有効なとき。show wireless profile policy summary の Status。

### 185-2 朝から MINATO-CORP にだれもつながらない

> 申告（情報システム）：今朝から MINATO-CORP にだれもつながらない（sales01・dev01 ともパスワードは合っている）。MINATO-STAFF は使える。作業記録：昨夜、RADIUS の共有シークレットを定期変更した（ISE1 は変えた。WLC1 は今夜変える予定）。

- [ ] SALES1・DEV1 が MINATO-CORP につながる（VLAN 40・50）。共有シークレットは新しいもの（Minato#Rad185）にそろえる

ヒント：ISE1 の Operations › RADIUS › Live Logs の Failure Reason（11036）。ISE1 の Network Devices の WLC1 と、WLC1 の radius server ISE1 の key。

### 185-3 開発部の PC が営業の VLAN になる

> 申告（開発部）：開発部の DEV1（dev01）が MINATO-CORP につなぐと、アドレスが 10.181.40.x（営業の VLAN）になり、開発のサーバーに入れない。ISE1 の RADIUS Live Logs では dev01 は WL-DEV で通っている。作業記録：PP-CORP を作り直した（設定は控えから入れた）。

- [ ] DEV1 が VLAN 50（10.181.50.x）、SALES1 は VLAN 40 のまま

ヒント：ISE1 は VLAN DEV を返している。WLC1 がそれを使うかは、ポリシープロファイルの AAA Override（show wireless profile policy detailed PP-CORP）。直したら端末をつなぎ直す（wireless client mac-address … deauthenticate でも）。

<!--SEC 186-->
## お題 186 障害対応 90 拠点と電波

お題 182 を解答例どおりに仕上げた拠点（FlexConnect の AP-BR-01・02、MINATO-STAFF は拠点の VLAN 120 にローカルスイッチング）で起きた障害です。FlexConnect の端末の通信は AP のスイッチのポートから出るので、アドレスが取れないときは WLC1 ではなく拠点のスイッチを見ます。遅い・見えないは、電波（チャネル・出力・使用率）を見ます。

### 186-1 拠点の AP-BR-01 の近くでアドレスが取れない

> 申告（拠点）：拠点で、AP-BR-01 の近くの NOTE-BR1 は MINATO-STAFF につながるが、アドレスが 169.254.x.x になる。AP-BR-02 の近くの NOTE-BR2 は大丈夫。作業記録：BR-SW のポートの設定を見直し、使っていない VLAN をトランクから外した。

- [ ] NOTE-BR1 が 10.182.120.x を取り、BR-PRN に届く。AP-BR-01 は登録されたまま

ヒント：AP 自身はネイティブ VLAN（110）なので登録はできる。端末の VLAN 120 はタグ付きで AP のポートから出る。BR-SW の show interfaces trunk で Fa0/1 と Fa0/2 を比べる。

### 186-2 拠点の Wi-Fi が遅い

> 申告（拠点）：拠点の Wi-Fi がとても遅く、ping がときどき落ちる（NOTE-BR1・NOTE-BR2 とも）。電波は強い。作業記録：先週、拠点の AP のチャネルを固定した（どちらも 5 GHz は 36、2.4 GHz は 1）。

- [ ] 2 台の AP のチャネルが重ならず、チャネル使用率が下がる（Load Profile Passed）。NOTE-BR1 から BR-PRN への ping が落ちない

ヒント：show ap dot11 5ghz summary のチャネル、show ap auto-rf dot11 5ghz の Channel Utilization と Nearby APs（同じチャネルの AP が強く聞こえている）。固定をやめて RRM に任せるか、別のチャネルに固定する。

### 186-3 倉庫で Wi-Fi が見えない

> 申告（拠点）：NOTE-BR2 を拠点の倉庫（BR-SW の右奥）に持って行くと、Wi-Fi の一覧に何も出ない。前は倉庫でも使えた。作業記録：隣の会社から電波が強いと言われたので、AP-BR-02 の出力を下げた（2.4 GHz は止めた）。

- [ ] 倉庫の NOTE-BR2 が MINATO-STAFF につながり（AP-BR-02）、BR-PRN に届く

ヒント：show ap dot11 5ghz summary の Txpwr（8/8 がいちばん弱い）と、24ghz summary の Admin State。出力を自動（txpower auto）に戻し、2.4 GHz を有効にする。キャンバスの電波の円の大きさも変わる。
