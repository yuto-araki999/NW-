#!/usr/bin/env python3
"""add_tshoot_lb.js：障害対応（BIG-IP と Palo Alto 編）お題 192〜194。お題 188・190・191 を解答例どおりに仕上げた状態
（run_answers_lb.py が書く out/snap/odaiNNN.json）に、問い合わせ 1 件分の障害を入れたテンプレート。
python3 gen_tshoot_lb.py"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
SNAP = os.path.join(D, "out", "snap")


def js(s):
    return json.dumps(s, ensure_ascii=False)


BASES = {187: "BIG-IP の基本", 188: "HTTPS とパーシステンス", 189: "Palo Alto の基本", 190: "Palo Alto で DMZ を公開", 191: "BIG-IP の冗長化と Palo Alto"}
OWN1 = 'N.data.f5own={"bigip1.minato.local|bigip2.minato.local":"bigip1.minato.local"};'
SCEN = [
    # ---------------- お題 192 BIG-IP（お題 188）
    dict(id="ts192_1", no="192-1", base=188, title="www が開けない",
         ticket="朝から https://www.minato.local/ も http://www.minato.local/ も開けない（curl は Connection reset by peer）。WEB1・WEB2 にログインすると、httpd は動いていて、自分で curl http://localhost/ すると表示される。作業記録：昨夜、ヘルスチェックの内容を見直した（mon_web）。",
         fault=r"""lbTmsh(B,"bigip",["modify ltm monitor http mon_web recv \"Welcome\""]);""",
         note=["www が開けない（RST）", "", "BIG-IP：show ltm pool pool_web members", "→ メンバーが落ちている理由（/var/log/ltm の last error）", "→ モニター mon_web の Receive String"]),
    dict(id="ts192_2", no="192-2", base=188, title="いつも WEB1 しか表示されない",
         ticket="www を何度開いても WEB1 しか出ない（Cookie を消しても同じ）。WEB2 は動いていて、WEB2 で curl http://localhost/ は表示される。作業記録：先週、WEB2 をプールに入れ直した。",
         fault=r"""lbTmsh(B,"bigip",["modify ltm pool pool_web members delete { 10.188.20.12:80 }","modify ltm pool pool_web members add { 10.188.20.12:8080 }"]);""",
         note=["WEB1 しか出ない", "", "BIG-IP：show ltm pool pool_web members", "→ WEB2 のメンバーのアドレスとポート"]),
    dict(id="ts192_3", no="192-3", base=188, title="HTTPS だけつながらない",
         ticket="http://www.minato.local/ を開くと https に転送されるが、https のページが表示されない（curl -k https://www.minato.local/ は Connection reset by peer）。プールのメンバーは 2 台とも緑。作業記録：vs_web_https の設定を整理した。",
         fault=r"""lbTmsh(B,"bigip",["modify ltm virtual vs_web_https source-address-translation { type none }"]);""",
         note=["HTTPS だけだめ（メンバーは緑）", "", "BIG-IP：list ltm virtual vs_web_https", "→ サーバーの戻りは BIG-IP を通る？", "（WEB のゲートウェイは CORE）"]),
    # ---------------- お題 193 Palo Alto（お題 190）
    dict(id="ts193_1", no="193-1", base=190, title="公開している Web が見えない",
         ticket="インターネットから http://203.0.113.10/ が見えなくなった（EXT-CL の curl がタイムアウト）。社内からインターネットは見える。作業記録：昨夜、インターネットからの不審な通信を止めるルール（block-untrust）を足した。",
         fault=r"""paCli(B,"pa",["set rulebase security rules block-untrust from untrust to any source any destination any application any service any action deny","move rulebase security rules block-untrust top"]);""",
         note=["公開の Web が見えない", "", "PA1：show log traffic（どのルールで deny？）", "→ ルールは上から順", "test security-policy-match"]),
    dict(id="ts193_2", no="193-2", base=190, title="社内からインターネットが見えない",
         ticket="社内の CL1・PC1 から、インターネットの Web（198.51.100.10）が見えない（タイムアウト）。PA1 のトラフィックログでは allow-out で allow になっている。作業記録：NAT のルールを見直した（アドレスの表記をそろえた）。",
         fault=r"""paCli(B,"pa",["delete rulebase nat rules snat-out source","set rulebase nat rules snat-out source 10.190.100.0/24"]);""",
         note=["社内からインターネットへ出られない", "", "ログは allow-out で allow", "→ show session all（NAT されている？）", "→ show running nat-policy"]),
    dict(id="ts193_3", no="193-3", base=190, title="DMZ-WEB に ssh できない",
         ticket="管理者が CL1 から DMZ-WEB（10.190.20.10）に ssh できない（タイムアウト）。作業記録：昨日、PA1 の画面で allow-admin-ssh のルールを作り直した。画面にはルールが出ている。",
         fault=r"""paCli(B,"pa",["delete rulebase security rules allow-admin-ssh"]); paCli(B,"pa",["set rulebase security rules allow-admin-ssh from trust to dmz source 10.190.10.0/24 destination web-dmz application ssh service application-default action allow","move rulebase security rules allow-admin-ssh after allow-web-in"],false);""",
         note=["DMZ-WEB に ssh できない", "", "画面にはルールがある", "→ 動いているのはコミット済みの設定", "show running security-policy"]),
    # ---------------- お題 194 冗長化と組み合わせ（お題 191）
    dict(id="ts194_1", no="194-1", base=191, title="BIGIP2 が Active になると Web が見えない",
         ticket="フェイルオーバーの試験で BIGIP1 を Standby にした（いまは BIGIP2 が Active）。それからインターネットから http://203.0.113.12/ が見えない（EXT-CL の curl は Connection reset by peer）。BIGIP1 が Active のときは見えていた。作業記録：先月、BIGIP2 のケーブルを差し直した。",
         fault=r"""N.data.f5own={"bigip1.minato.local|bigip2.minato.local":"bigip2.minato.local"}; lbTmsh(B,"bigip2",["modify net vlan internal interfaces replace-all-with { 1.4 { untagged } }"]);""",
         note=["BIGIP2 が Active だと見えない", "", "BIGIP2：show ltm pool pool_web members", "→ BIGIP2 からサーバーに届く？（ping）", "→ VLAN とインターフェース（同期されない設定）"]),
    dict(id="ts194_2", no="194-2", base=191, title="外したはずの WEB1 にアクセスが来る",
         ticket="WEB1 のメンテナンスのため、BIG-IP の画面で WEB1 をプールから外した（無効にした）はずなのに、WEB1 のアクセスログにまだリクエストが来る。作業記録：BIGIP2 の画面で pool_web の 10.191.30.21:80 を無効にした。",
         fault=OWN1 + r""" lbTmsh(B,"bigip2",["modify ltm pool pool_web members modify { 10.191.30.21:80 { session user-disabled } }"]);""",
         note=["外した WEB1 にまだ来る", "", "どちらが Active？（show sys failover）", "→ 変更した機器と同期の状態", "show cm sync-status"]),
    dict(id="ts194_3", no="194-3", base=191, title="公開サイトが見えない（ルールの見直しのあと）",
         ticket="インターネットから http://203.0.113.12/ が見えない（EXT-CL の curl がタイムアウト）。BIG-IP の vs_web は緑。作業記録：PA1 のセキュリティポリシーを見直し、allow-vip-in の宛先を「本当の宛先」の vip-dmz（10.191.20.100）に直した。",
         fault=OWN1 + r""" paCli(B,"pa",["delete rulebase security rules allow-vip-in destination","set rulebase security rules allow-vip-in destination vip-dmz"]);""",
         note=["公開サイトが見えない", "", "PA1：show log traffic に出ない？", "→ 一致するルールがない（interzone-default は記録しない）", "test security-policy-match の宛先は変換前"]),
]


def strip(snap):
    snap.pop("notes", None)
    return snap


def main():
    out = ["/* =====================================================================",
           "   Sandbox — 障害対応のお題（BIG-IP と Palo Alto 編：192〜194）：お題 188・190・191 を解答例どおりに仕上げた状態に、問い合わせ 1 件分の障害を入れたテンプレート",
           "   generated by gen_tshoot_lb.py — do not edit by hand",
           "   ===================================================================== */"]
    snaps = {}
    for n in sorted(BASES):
        snaps[str(n)] = strip(json.load(open(os.path.join(SNAP, "odai%d.json" % n))))
    out.append("const LB_SNAP=%s;" % json.dumps(snaps, ensure_ascii=False, separators=(",", ":")))
    out.append(r"""function tsLbBase(B,k){ const S=JSON.parse(JSON.stringify(LB_SNAP[k])), D=B.net.data;
  S.devs.forEach(function(d){ D.devs.push(d); }); S.links.forEach(function(l){ D.links.push(l); });
  Object.keys(S).forEach(function(x){ if(x==="devs"||x==="links") return; if(x==="seq") D.seq=Math.max(D.seq||0,S.seq||0); else D[x]=S[x]; });
  B.net.recompute(); }
(function(){ const cur=function(){ const n=App.cur&&App.cur.name; if(!n) return null; return LB_TS.find(function(T){ return T.name===n||(n.length>=20&&T.name.indexOf(n)===0); })||null; };
  GUIDES.unshift({k:"tslb",t:"障害対応（BIG-IP と Palo Alto）",has:function(){ return !!cur(); },
    get h(){ const T=cur(); if(!T) return ""; return '<p><b>お題 '+esc(T.tsNo)+' の申告</b></p><p>'+esc(T.tsTicket)+'</p><ol class="steps"><li>まず再現：利用者の端末から curl・ping（タイムアウトか、RST か、つながるが中身が違うか）</li><li>BIG-IP：仮想サーバーとプールの状態（show ltm virtual・show ltm pool … members）、/var/log/ltm、show sys connection、HA なら show sys failover と show cm sync-status</li><li>Palo Alto：show log traffic（どのルールで allow／deny か）、show session all（NAT されたか）、test security-policy-match・test nat-policy-match、画面の「コミットしていない変更」</li><li>作業記録の変更を疑い、直したら再現した操作でもう一度確かめる</li></ol>'; }}); })();""")
    rows = []
    for s in SCEN:
        desc = "お題集のお題 %s。%s［お題 %d（%s）の完成形に、この申告の原因となる障害を入れてあります］" % (s["no"], s["ticket"], s["base"], BASES[s["base"]])
        note = ["お題 %s %s" % (s["no"], s["title"]), "障害対応：お題集の「お題 %s」" % s["no"], ""] + s["note"]
        rows.append("{id:%s,name:%s,tag:\"障害対応\",desc:%s,saved:true,tsNo:%s,tsTicket:%s,tsLive:[],\n  build:function(B){ const N=B.net; tsLbBase(B,%s);\n  %s\n  N.recompute(); },\n  notes:odaiNote(-330,40,%s)}"
                    % (js(s["id"]), js("お題 %s %s（障害あり）" % (s["no"], s["title"])), js(desc), js(s["no"]), js(s["ticket"]), js(str(s["base"])), s["fault"], js(note)))
    out.append("const LB_TS=[\n" + ",\n".join(rows) + "\n];")
    out.append("TS_TPL.push.apply(TS_TPL,LB_TS); TEMPLATES.push.apply(TEMPLATES,LB_TS);")
    p = os.path.join(D, "add_tshoot_lb.js")
    open(p, "w", encoding="utf-8").write("\n".join(out) + "\n")
    print("wrote add_tshoot_lb.js", len(SCEN), "scenarios", os.path.getsize(p), "bytes")


if __name__ == "__main__":
    main()
