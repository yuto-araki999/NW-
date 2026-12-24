#!/usr/bin/env python3
"""add_tshoot_wl.js：障害対応（無線 LAN 編）お題 183〜185。お題 178・180・181 を解答例どおりに仕上げた状態
（run_answers_wl.py が書く out/snap/odaiNNN.json）に、問い合わせ 1 件分の障害を入れたテンプレート。
python3 gen_tshoot_wl.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(D, "out", "snap")


def js(s):
    return json.dumps(s, ensure_ascii=False)


BASES = {179: "無線 LAN の基本", 180: "社員とゲストの SSID", 181: "802.1X と ISE", 182: "拠点の FlexConnect", 183: "電波の設計とローミング"}

SCEN = [
    # ---------------- お題 183 AP の登録とタグ（お題 178）
    dict(id="ts184_1", no="184-1", base=179, title="増設した AP が WLC に出てこない",
         ticket="1F の奥に AP を 1 台増やした（AP-1F-03 にする予定）。ACC-1F の Gi1/0/3 につないで 10 分たつが、WLC1 の show ap summary に出てこない。近くの NOTE3 は MINATO-STAFF につながるが電波が弱くて遅い。作業記録：Gi1/0/3 の設定は、ほかの AP のポートと同じにしたつもり。",
         fault=r"""B.ap("ap3","AP-1F-03",1000,380); B.link("acc","GigabitEthernet1/0/3","ap3","Ethernet0");
  B.conf("acc","interface GigabitEthernet1/0/3\n description AP-1F-03\n switchport mode access\n switchport access vlan 20\n spanning-tree portfast");
  B.wifi("pc3","NOTE3",1020,520); N.dev("pc3").cfg.host="NOTE3"; wifiConnect(N,"pc3","MINATO-STAFF",{key:"Minato#Staff179"});""",
         note=["増設した AP が出てこない", "", "AP のランプ（AP の画面）：アドレスは？", "→ ACC-1F のポートの VLAN", "→ 登録できたら、名前とタグ"]),
    dict(id="ts184_2", no="184-2", base=179, title="1F の Wi-Fi が全部使えない",
         ticket="今朝から 1F の Wi-Fi（MINATO-STAFF）がだれも使えない。SSID も見えない。作業記録：昨夜、セキュリティ強化で AP 用の VLAN 11 から社内へ出られる通信を DHCP と ping だけにした（CORE の ACL）。",
         fault=r"""B.conf("core","ip access-list extended AP-IN\n permit udp any any eq bootps\n permit icmp any any\n deny ip any any\ninterface Vlan11\n ip access-group AP-IN in");""",
         note=["1F の Wi-Fi が全部だめ", "", "WLC1：show ap summary（AP は？）", "AP：show capwap client rcb・ping 10.179.10.5", "→ AP から WLC へ必要な通信（UDP 5246・5247）"]),
    dict(id="ts184_3", no="184-3", base=179, title="AP を交換したらアドレスが取れない",
         ticket="壊れた AP-1F-02 を予備の AP と交換した（同じ ACC-1F の Gi1/0/2 につないだ）。それから AP-1F-02 の近くの NOTE2 は MINATO-STAFF につながるのに、アドレスが 169.254.x.x になる。AP-1F-01 の近くの NOTE1 は大丈夫。",
         fault=r"""N.data.links=N.data.links.filter(function(l){ return l.a.d!=="ap2"&&l.b.d!=="ap2"; }); N.data.devs=N.data.devs.filter(function(d){ return d.id!=="ap2"; });
  B.ap("ap2n","AP-1F-02",580,380); B.link("acc","GigabitEthernet1/0/2","ap2n","Ethernet0");""",
         note=["AP を交換したら IP が取れない", "", "WLC1：show ap summary・show ap tag summary", "→ 新しい AP の MAC とタグ", "→ 名前も"]),
    # ---------------- お題 184 802.1X（お題 180）
    dict(id="ts185_1", no="185-1", base=181, title="MINATO-CORP が見えない",
         ticket="MINATO-CORP（802.1X）が、どの PC の Wi-Fi の一覧にも出てこない。MINATO-STAFF は見える。作業記録：PP-CORP に説明（description）を書き足した。WLAN CORP は show wlan summary で UP になっている。",
         fault=r"""B.conf("wlc","wireless profile policy PP-CORP\n description Corp users (802.1X)\n shutdown");""",
         note=["MINATO-CORP が見えない", "", "show wlan summary は UP", "→ AP に出すのは WLAN とポリシープロファイルの組", "show wireless profile policy summary"]),
    dict(id="ts185_2", no="185-2", base=181, title="朝から MINATO-CORP にだれもつながらない",
         ticket="今朝から MINATO-CORP にだれもつながらない（sales01・dev01 ともパスワードは合っている）。MINATO-STAFF は使える。作業記録：昨夜、RADIUS の共有シークレットを定期変更した（ISE1 は変えた。WLC1 は今夜変える予定）。",
         fault=r"""N.dev("ise").sda.ise.nads.forEach(function(x){ if(x.ip==="10.181.10.5") x.secret="Minato#Rad185"; });""",
         note=["MINATO-CORP にだれもつながらない", "", "ISE1：RADIUS Live Logs の Failure Reason", "→ WLC1 と ISE1 の共有シークレット"]),
    dict(id="ts185_3", no="185-3", base=181, title="開発部の PC が営業の VLAN になる",
         ticket="開発部の DEV1（dev01）が MINATO-CORP につなぐと、アドレスが 10.181.40.x（営業の VLAN）になり、開発のサーバーに入れない。ISE1 の RADIUS Live Logs では dev01 は WL-DEV で通っている。作業記録：PP-CORP を作り直した（設定は控えから入れた）。",
         fault=r"""B.conf("wlc","wireless profile policy PP-CORP\n no aaa-override");""",
         note=["dev01 が VLAN 40 になる", "", "ISE1 は WL-DEV（VLAN DEV）を返している", "→ WLC1 がそれを使う設定か", "show wireless profile policy detailed PP-CORP"]),
    # ---------------- お題 185 拠点と電波（お題 181）
    dict(id="ts186_1", no="186-1", base=182, title="拠点の AP-BR-01 の近くでアドレスが取れない",
         ticket="拠点で、AP-BR-01 の近くの NOTE-BR1 は MINATO-STAFF につながるが、アドレスが 169.254.x.x になる。AP-BR-02 の近くの NOTE-BR2 は大丈夫。作業記録：BR-SW のポートの設定を見直し、使っていない VLAN をトランクから外した。",
         fault=r"""B.conf("bsw","interface FastEthernet0/1\n switchport trunk allowed vlan 110");""",
         note=["AP-BR-01 の近くだけ IP が取れない", "", "FlexConnect のローカルスイッチング", "→ 端末の VLAN 120 は AP のポートから出る", "BR-SW：show interfaces trunk"]),
    dict(id="ts186_2", no="186-2", base=182, title="拠点の Wi-Fi が遅い",
         ticket="拠点の Wi-Fi がとても遅く、ping がときどき落ちる（NOTE-BR1・NOTE-BR2 とも）。電波は強い。作業記録：先週、拠点の AP のチャネルを固定した（どちらも 5 GHz は 36、2.4 GHz は 1）。",
         fault=r"""["bap1","bap2"].forEach(function(id){ const r=N.dev(id).ap.radio; r["5"].ch=36; r["24"].ch=1; });""",
         note=["拠点の Wi-Fi が遅い", "", "WLC1：show ap dot11 5ghz summary", "show ap auto-rf dot11 5ghz（使用率・近くの AP）"]),
    dict(id="ts186_3", no="186-3", base=182, title="倉庫で Wi-Fi が見えない",
         ticket="NOTE-BR2 を拠点の倉庫（BR-SW の右奥）に持って行くと、Wi-Fi の一覧に何も出ない。前は倉庫でも使えた。作業記録：隣の会社から電波が強いと言われたので、AP-BR-02 の出力を下げた（2.4 GHz は止めた）。",
         fault=r"""const r=N.dev("bap2").ap.radio; r["5"].pw=8; r["24"].shut=true; const p=N.dev("pb2"); p.x=870; p.y=730;""",
         note=["倉庫で Wi-Fi が見えない", "", "WLC1：show ap dot11 5ghz summary・24ghz summary", "→ AP-BR-02 の出力と 2.4 GHz"]),
]


def strip(snap):
    for d in snap["devs"]:
        s = d.get("sda") or {}
        if isinstance(s.get("ise"), dict):
            s["ise"]["live"] = []
    snap.pop("notes", None)
    return snap


def main():
    out = ["/* =====================================================================",
           "   Sandbox — 障害対応のお題（無線 LAN 編：184〜186）：お題 179・181・182 を解答例どおりに仕上げた状態に、問い合わせ 1 件分の障害を入れたテンプレート",
           "   generated by gen_tshoot_wl.py — do not edit by hand",
           "   ===================================================================== */"]
    snaps = {}
    for n in sorted(BASES):  # 故障試験でも完成形を使うので 179〜183 を全部
        snaps[str(n)] = strip(json.load(open(os.path.join(SNAP, "odai%d.json" % n))))
    out.append("const WL_SNAP=%s;" % json.dumps(snaps, ensure_ascii=False, separators=(",", ":")))
    out.append(r"""function tsWlBase(B,k){ const S=JSON.parse(JSON.stringify(WL_SNAP[k])), D=B.net.data;
  S.devs.forEach(function(d){ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); });
  Object.keys(S).forEach(function(x){ if(x==="devs"||x==="links") return; if(x==="seq") D.seq=Math.max(D.seq||0,S.seq||0); else D[x]=S[x]; });
  B.net.recompute(); }
(function(){ const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return WL_TS.find(function(T){ return T.name===n||(n.length>=20&&T.name.indexOf(n)===0); })||null; };
  GUIDES.unshift({k:"tswl",t:"障害対応（無線 LAN）",has:function(){ return !!cur(); },
    get h(){ const T=cur(); if(!T) return ""; return '<p><b>お題 '+esc(T.tsNo)+' の申告</b></p><p>'+esc(T.tsTicket)+'</p><ol class="steps"><li>端末の Wi-Fi の画面で、SSID が見えるか・つながるか・アドレスが取れるかを分ける</li><li>見えない：WLC1 の show ap summary（AP は登録されている？）→ show wlan summary・show wireless profile policy summary・AP のタグ</li><li>AP が登録されない：AP の画面（理由）・AP のアドレス・option 43・AP から WLC へ UDP 5246／5247</li><li>つながらない（802.1X）：ISE1 の RADIUS Live Logs の Failure Reason</li><li>アドレスが取れない：端末の VLAN（ポリシープロファイル・AAA Override）と、その VLAN が WLC（ローカル）か AP のスイッチのポート（FlexConnect）を通るか</li><li>遅い：show ap dot11 5ghz summary・show ap auto-rf dot11 5ghz（同じチャネルの近い AP・使用率）</li></ol>'; } }); })();""")
    rows = []
    for s in SCEN:
        desc = "お題集のお題 %s。%s［お題 %d（%s）の完成形に、この申告の原因となる障害を入れてあります］" % (s["no"], s["ticket"], s["base"], BASES[s["base"]])
        note = ["お題 %s %s" % (s["no"], s["title"]), "障害対応：お題集の「お題 %s」" % s["no"], ""] + s["note"]
        rows.append("{id:%s,name:%s,tag:\"障害対応\",desc:%s,saved:true,tsNo:%s,tsTicket:%s,tsLive:[],\n  build:function(B){ const N=B.net; tsWlBase(B,%s);\n  %s\n  N.recompute(); },\n  notes:odaiNote(-330,40,%s)}"
                    % (js(s["id"]), js("お題 %s %s（障害あり）" % (s["no"], s["title"])), js(desc), js(s["no"]), js(s["ticket"]), js(str(s["base"])), s["fault"], js(note)))
    out.append("const WL_TS=[\n" + ",\n".join(rows) + "\n];")
    out.append("TS_TPL.push.apply(TS_TPL,WL_TS); TEMPLATES.push.apply(TEMPLATES,WL_TS);")
    p = os.path.join(D, "add_tshoot_wl.js")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print("wrote add_tshoot_wl.js", len(SCEN), "scenarios", os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
